import { prisma } from '@/lib/db/prisma';
import { WalletService } from '@/lib/wallet/walletService';
import {
  MatchStatus,
  JoiningStatus,
  SlotStatus,
  NotificationType,
  Prisma,
} from '@prisma/client';

export interface CancelMatchResult {
  success: boolean;
  matchId: string;
  alreadyCancelled?: boolean;
  totalJoiningsRefunded: number;
  totalRefundAmount: number;
  failures: Array<{ joiningId: string; error: string }>;
}

export class MatchCancellationService {
  /**
   * Authoritative, atomic, idempotent admin match cancellation with wallet refunds.
   * Row-locks the match, refunds strictly confirmed joinings for this matchId,
   * releases slots, resets filledSlots = 0, and sends user notifications.
   */
  static async cancelMatchWithRefunds(params: {
    matchId: string;
    adminUserId: string;
    reason: string;
  }): Promise<CancelMatchResult> {
    const { matchId, reason } = params;

    return prisma.$transaction(async (tx) => {
      const [lockedMatch] = await tx.$queryRaw<
        Array<{
          id: string;
          title: string;
          status: string;
          entryFee: Prisma.Decimal;
        }>
      >`SELECT id, title, status, "entryFee" FROM "Match" WHERE id = ${matchId} FOR UPDATE`;

      if (!lockedMatch) {
        throw new Error(`Match ${matchId} not found.`);
      }

      if (lockedMatch.status === MatchStatus.CANCELLED) {
        return {
          success: true,
          matchId,
          alreadyCancelled: true,
          totalJoiningsRefunded: 0,
          totalRefundAmount: 0,
          failures: [],
        };
      }

      const confirmedJoinings = await tx.joining.findMany({
        where: {
          matchId,
          status: { in: [JoiningStatus.CONFIRMED, JoiningStatus.REFUND_PENDING] },
        },
        include: {
          slot: {
            select: { slotNumber: true },
          },
        },
      });

      let totalRefunded = 0;
      let totalRefundAmount = 0;

      for (const joining of confirmedJoinings) {
        const slotNumber = joining.slot?.slotNumber ?? 1;
        const paid = Number(joining.amountPaid);
        let refundAmount = paid > 0 ? paid : 0;

        if (refundAmount === 0 && Number(lockedMatch.entryFee) > 0) {
          const entryTxn = await tx.walletTransaction.findFirst({
            where: {
              userId: joining.userId,
              referenceId: joining.id,
              type: 'TOURNAMENT_ENTRY',
              status: 'COMPLETED',
            },
          });
          if (entryTxn) {
            refundAmount = Math.abs(Number(entryTxn.amount));
          }
        }

        if (refundAmount > 0) {
          await WalletService.creditRefund({
            tx,
            userId: joining.userId,
            amount: refundAmount,
            referenceType: 'MATCH_CANCELLATION',
            referenceId: matchId,
            idempotencyKey: `REFUND_JOINING_${joining.id}`,
            description: `Refund: ${lockedMatch.title} Cancelled (Slot #${slotNumber})`,
          });

          await tx.joining.update({
            where: { id: joining.id },
            data: { status: JoiningStatus.REFUNDED },
          });

          await tx.notification.create({
            data: {
              userId: joining.userId,
              type: NotificationType.PAYMENT,
              title: `Match Cancelled — ₹${refundAmount} Refunded`,
              message: `${lockedMatch.title} was cancelled by admin (${reason}). ₹${refundAmount} has been credited back to your wallet.`,
              actionUrl: '/arena/wallet',
              isRead: false,
              metadata: {
                matchId,
                joiningId: joining.id,
                slotNumber,
                refundAmount,
              },
            },
          });

          totalRefunded++;
          totalRefundAmount = Number((totalRefundAmount + refundAmount).toFixed(2));
        } else {
          await tx.joining.update({
            where: { id: joining.id },
            data: { status: JoiningStatus.CANCELLED },
          });
        }
      }

      await tx.slot.updateMany({
        where: { matchId },
        data: {
          status: SlotStatus.AVAILABLE,
          reservedByUserId: null,
          reservedAt: null,
          reservationExpiresAt: null,
        },
      });

      await tx.match.update({
        where: { id: matchId },
        data: {
          status: MatchStatus.CANCELLED,
          filledSlots: 0,
        },
      });

      return {
        success: true,
        matchId,
        totalJoiningsRefunded: totalRefunded,
        totalRefundAmount,
        failures: [],
      };
    });
  }
}
