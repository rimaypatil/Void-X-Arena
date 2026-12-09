import { NextRequest } from 'next/server';

import { Api } from '@/lib/api/response';
import { ErrorCodes } from '@/lib/api/errors';
import { prisma, withDbRetry } from '@/lib/db/prisma';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { RoomCredentialsPolicy } from '@/lib/security/roomPolicy';
import { syncMatchLifecycles } from '@/lib/matches/matchLifecycle';
import { parseIstScheduleToDate } from '@/lib/time/ist';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await syncMatchLifecycles();
    const matchId = params.id;

    const match = await withDbRetry(
      () =>
        prisma.match.findUnique({
          where: { id: matchId },
          include: {
            rules: {
              where: { isActive: true },
              orderBy: { displayOrder: 'asc' },
            },
            _count: {
              select: {
                slots: true,
                joinings: { where: { status: 'CONFIRMED' } },
              },
            },
          },
        }),
      { operationName: 'api.matches[id].GET', isIdempotent: true }
    );

    if (!match) {
      return Api.notFound('Match fixture not found.', ErrorCodes.MATCH_NOT_FOUND);
    }

    // Default sanitized response: credentials hidden
    let userHasConfirmedJoining = false;
    let userStatus: 'ACTIVE' | 'SUSPENDED' | 'BANNED' = 'ACTIVE';
    let roomCredentials: { roomId: string; roomPassword: string } | null = null;
    let roomEligibilityResult: ReturnType<typeof RoomCredentialsPolicy.checkEligibility> = {
      isEligible: false,
      code: 'PUBLIC_OR_UNAUTHENTICATED',
      reason: 'Please sign in with a confirmed slot to view room credentials.',
      countdownSeconds: undefined,
    };

    // Check authenticated user
    const { user: authUser } = await AuthMiddleware.authenticate(request);
    if (authUser) {
      const userRecord = await prisma.user.findUnique({
        where: { id: authUser.userId },
        include: {
          joinings: {
            where: {
              matchId: match.id,
              status: 'CONFIRMED',
            },
          },
        },
      });

      if (userRecord) {
        userStatus = userRecord.status;
        userHasConfirmedJoining = userRecord.joinings.length > 0;

        roomEligibilityResult = RoomCredentialsPolicy.checkEligibility({
          joiningStatus: userHasConfirmedJoining ? 'CONFIRMED' : null,
          userStatus,
          matchStartTime: parseIstScheduleToDate(match.matchDate, match.matchTime),
          matchStatus: match.status,
        });

        // ONLY disclose credentials if hard backend policy passes
        if (roomEligibilityResult.isEligible && match.roomId && match.roomPassword) {
          roomCredentials = {
            roomId: match.roomId,
            roomPassword: match.roomPassword,
          };
        }
      }
    }

    const sanitizedMatch = RoomCredentialsPolicy.sanitizeMatchPublic(match);

    const userConfirmedJoining = authUser
      ? (await prisma.joining.findFirst({
          where: { matchId: match.id, status: 'CONFIRMED', userId: authUser.userId },
          include: { slot: { select: { slotNumber: true } } },
        }))
      : null;

    const response = Api.success({
      match: {
        ...sanitizedMatch,
        filledSlots: match._count?.joinings ?? match.filledSlots,
        category: match.category || 'ALL_ARENAS',
        entryFee: Number(match.entryFee),
        prizeAmount: Number(match.prizeAmount),
        perKillPrize: match.perKillPrize ? Number(match.perKillPrize) : null,
      },
      roomAccess: {
        isUnlocked: Boolean(roomCredentials),
        credentials: roomCredentials,
        eligibility: roomEligibilityResult,
        userHasConfirmedJoining: Boolean(userConfirmedJoining),
        userJoining: userConfirmedJoining
          ? {
              id: userConfirmedJoining.id,
              slotNumber: userConfirmedJoining.slot?.slotNumber,
              inGameName: userConfirmedJoining.inGameName,
              inGameId: userConfirmedJoining.inGameId,
            }
          : null,
      },
    });
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return response;
  } catch (error: any) {
    return Api.serverError('Failed to fetch match details', error.message);
  }
}
