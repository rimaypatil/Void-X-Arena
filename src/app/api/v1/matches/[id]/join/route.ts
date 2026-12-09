import { NextRequest, NextResponse } from 'next/server';
import { JoiningStatus, MatchStatus, NotificationType, SlotStatus } from '@prisma/client';
import { Api } from '@/lib/api/response';
import { applyCorsHeaders, handleCorsPreflight } from '@/lib/api/cors';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma } from '@/lib/db/prisma';
import { WalletService } from '@/lib/wallet/walletService';

export const dynamic = 'force-dynamic';

class JoinFlowError extends Error {
  status: number;
  code: string;
  meta?: Record<string, any>;

  constructor(status: number, code: string, message: string, meta?: Record<string, any>) {
    super(message);
    this.status = status;
    this.code = code;
    this.meta = meta;
  }
}

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const origin = request.headers.get('origin');

  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      if (errorResponse) applyCorsHeaders(errorResponse.headers, origin);
      return errorResponse;
    }

    const matchId = params.id;
    const body = await request.json().catch(() => null);
    const slotNumber = Number(body?.slotNumber);
    const inGameName = typeof body?.inGameName === 'string' ? body.inGameName.trim() : '';
    const inGameId = typeof body?.inGameId === 'string' ? body.inGameId.trim() : '';
    const teamName = typeof body?.teamName === 'string' ? body.teamName.trim() : '';
    const rawRoster = Array.isArray(body?.teamRoster) ? body.teamRoster : [];
    const teamRoster = rawRoster
      .filter((p: any) => p && typeof p.ign === 'string' && p.ign.trim().length > 0)
      .map((p: any) => ({
        ign: p.ign.trim(),
        uid: typeof p.uid === 'string' ? p.uid.trim() : '',
      }));

    if (!Number.isInteger(slotNumber) || slotNumber <= 0) {
      const res = Api.badRequest('A valid slot number is required.');
      applyCorsHeaders(res.headers, origin);
      return res;
    }

    if (!inGameName || !inGameId) {
      const res = Api.badRequest('Free Fire IGN and Game UID are required.');
      applyCorsHeaders(res.headers, origin);
      return res;
    }

    const result = await prisma.$transaction(async (tx) => {
      const match = await tx.match.findUnique({
        where: { id: matchId },
        select: {
          id: true,
          title: true,
          status: true,
          teamType: true,
          entryFee: true,
          totalSlots: true,
          filledSlots: true,
        },
      });

      if (!match) {
        throw new JoinFlowError(404, 'MATCH_NOT_FOUND', 'Match fixture not found.');
      }

      if ((match.teamType === 'DUO' || match.teamType === 'SQUAD') && !teamName) {
        throw new JoinFlowError(
          400,
          'TEAM_NAME_REQUIRED',
          'Team Name is required for Duo and Squad tournaments.'
        );
      }

      if (match.status !== MatchStatus.UPCOMING) {
        throw new JoinFlowError(
          400,
          'MATCH_NOT_OPEN',
          `Registration is closed because this match is ${match.status}.`
        );
      }

      const existingJoining = await tx.joining.findFirst({
        where: {
          matchId,
          userId: authUser.userId,
          status: JoiningStatus.CONFIRMED,
        },
        select: { id: true, slotId: true },
      });

      if (existingJoining) {
        throw new JoinFlowError(
          409,
          'ALREADY_JOINED',
          'You have already joined this tournament match.'
        );
      }

      const [lockedSlot] = await tx.$queryRaw<
        Array<{
          id: string;
          status: string;
          slotNumber: number;
          teamNumber: number;
        }>
      >`SELECT id, status, "slotNumber", "teamNumber" FROM "Slot" WHERE "matchId" = ${matchId} AND "slotNumber" = ${slotNumber} FOR UPDATE`;

      if (!lockedSlot) {
        throw new JoinFlowError(404, 'SLOT_NOT_FOUND', `Slot #${slotNumber} does not exist.`);
      }

      if (lockedSlot.status !== SlotStatus.AVAILABLE) {
        throw new JoinFlowError(
          409,
          'SLOT_UNAVAILABLE',
          `Slot #${slotNumber} is no longer available. Please select another slot.`
        );
      }

      const entryFee = Number(match.entryFee);
      const idempotencyKey = `join_${matchId}_${authUser.userId}_${lockedSlot.id}_${Date.now()}`;

      const joining = await tx.joining.create({
        data: {
          matchId,
          userId: authUser.userId,
          slotId: lockedSlot.id,
          teamNumber: lockedSlot.teamNumber,
          teamName: teamName || null,
          teamRoster: teamRoster.length > 0 ? teamRoster : undefined,
          inGameName,
          inGameId,
          status: JoiningStatus.CONFIRMED,
          amountPaid: entryFee,
        },
      });

      let walletBalanceAfter: number | null = null;
      if (entryFee > 0) {
        const debit = await WalletService.debitTournamentEntry({
          tx,
          userId: authUser.userId,
          amount: entryFee,
          referenceId: joining.id,
          idempotencyKey,
          description: `Joined ${match.title} (Slot #${lockedSlot.slotNumber})`,
        });

        if (!debit.ok) {
          throw new JoinFlowError(402, 'INSUFFICIENT_BALANCE', 'Insufficient wallet balance.', {
            requiredAmount: entryFee,
            currentBalance: debit.currentBalance,
            shortfall: debit.shortfall,
          });
        }
        walletBalanceAfter = debit.balanceAfter;
      } else {
        const wallet = await WalletService.getWallet(authUser.userId, tx);
        walletBalanceAfter = wallet.balance;
      }

      await tx.slot.update({
        where: { id: lockedSlot.id },
        data: {
          status: SlotStatus.OCCUPIED,
          reservedByUserId: authUser.userId,
          reservationExpiresAt: null,
        },
      });

      await tx.match.update({
        where: { id: matchId },
        data: {
          filledSlots: { increment: 1 },
        },
      });

      await tx.notification.create({
        data: {
          userId: authUser.userId,
          type: NotificationType.MATCH_ALERT,
          title: 'Match Joined Successfully!',
          message:
            entryFee > 0
              ? `You have joined ${match.title} — Slot #${lockedSlot.slotNumber} (Team #${lockedSlot.teamNumber}). ₹${entryFee} deducted from wallet.`
              : `You have joined ${match.title} — Slot #${lockedSlot.slotNumber} (Team #${lockedSlot.teamNumber}). Free entry confirmed.`,
          actionUrl: '/arena?view=my-arenas',
          isRead: false,
          metadata: {
            matchId,
            slotNumber: lockedSlot.slotNumber,
            teamNumber: lockedSlot.teamNumber,
            entryFee,
          },
        },
      });

      return {
        joining: {
          id: joining.id,
          matchId: joining.matchId,
          slotNumber: lockedSlot.slotNumber,
          teamNumber: lockedSlot.teamNumber,
          inGameName: joining.inGameName,
          inGameId: joining.inGameId,
          status: joining.status,
          amountPaid: Number(joining.amountPaid),
        },
        match: {
          id: match.id,
          title: match.title,
          entryFee,
        },
        walletBalanceAfter,
      };
    });

    const response = Api.success(result);
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    applyCorsHeaders(response.headers, origin);
    return response;
  } catch (error: any) {
    if (error instanceof JoinFlowError) {
      const response = NextResponse.json(
        {
          success: false,
          ok: false,
          code: error.code,
          ...(error.meta || {}),
          error: {
            code: error.code,
            message: error.message,
            ...(error.meta || {}),
          },
        },
        { status: error.status }
      );
      applyCorsHeaders(response.headers, origin);
      return response;
    }

    const response = Api.serverError('Failed to join match.', error?.message);
    applyCorsHeaders(response.headers, origin);
    return response;
  }
}

