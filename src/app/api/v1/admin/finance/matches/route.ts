import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma, withDbRetry } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { user: adminUser, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !adminUser) {
      return errorResponse;
    }

    const [matches, transactions] = await withDbRetry(
      () =>
        Promise.all([
          prisma.match.findMany({
            orderBy: { matchDate: 'desc' },
            include: {
              result: {
                select: {
                  id: true,
                  players: {
                    select: {
                      joiningId: true,
                      userId: true,
                      totalPrizeAmount: true,
                    },
                  },
                },
              },
              joinings: {
                orderBy: { createdAt: 'desc' },
                include: {
                  user: { select: { id: true, username: true } },
                  slot: { select: { slotNumber: true, teamNumber: true } },
                },
              },
            },
          }),
          prisma.walletTransaction.findMany({
            where: {
              status: 'COMPLETED',
              type: { in: ['TOURNAMENT_ENTRY', 'REFUND', 'PRIZE_WIN'] },
            },
            orderBy: { createdAt: 'desc' },
          }),
        ]),
      { operationName: 'api.admin.finance.matches.GET', isIdempotent: true }
    );

    // Index transactions by referenceId and by (userId, referenceId)
    const entryTxnsByJoiningId = new Map<string, number>();
    const refundTxnsByMatchUser = new Map<string, number>();
    const prizeTxnsByResultId = new Map<string, number>();

    for (const t of transactions) {
      const amt = Math.abs(Number(t.amount));
      if (t.type === 'TOURNAMENT_ENTRY' && t.referenceId) {
        entryTxnsByJoiningId.set(
          t.referenceId,
          Number(((entryTxnsByJoiningId.get(t.referenceId) || 0) + amt).toFixed(2))
        );
      } else if (t.type === 'REFUND' && t.referenceId) {
        const key = `${t.referenceId}:${t.userId}`;
        refundTxnsByMatchUser.set(
          key,
          Number(((refundTxnsByMatchUser.get(key) || 0) + amt).toFixed(2))
        );
      } else if (t.type === 'PRIZE_WIN' && t.referenceId) {
        prizeTxnsByResultId.set(
          t.referenceId,
          Number(((prizeTxnsByResultId.get(t.referenceId) || 0) + amt).toFixed(2))
        );
      }
    }

    const formattedMatches = matches.map((m) => {
      let grossCollected = 0;
      let refundedOut = 0;

      const prizeByUser = new Map<string, number>();
      if (m.result?.players) {
        for (const p of m.result.players) {
          if (p.userId) {
            prizeByUser.set(
              p.userId,
              Number(((prizeByUser.get(p.userId) || 0) + Number(p.totalPrizeAmount)).toFixed(2))
            );
          }
        }
      }

      const contenderRows = m.joinings.map((j) => {
        const ledgerPaid = entryTxnsByJoiningId.get(j.id) ?? 0;
        const amountPaid = ledgerPaid > 0 ? ledgerPaid : Number(j.amountPaid);

        const matchUserRefund = refundTxnsByMatchUser.get(`${m.id}:${j.userId}`) ?? 0;
        const refundedAmount =
          j.status === 'REFUNDED'
            ? matchUserRefund > 0
              ? matchUserRefund
              : amountPaid
            : 0;

        const prizeWon = prizeByUser.get(j.userId) ?? 0;

        grossCollected = Number((grossCollected + amountPaid).toFixed(2));
        refundedOut = Number((refundedOut + refundedAmount).toFixed(2));

        return {
          joiningId: j.id,
          userId: j.userId,
          username: j.user?.username || 'Player',
          inGameName: j.inGameName,
          slotNumber: j.slot?.slotNumber ?? 1,
          amountPaid,
          refundedAmount,
          prizeWon,
          status: j.status,
          timestamp: j.createdAt.toISOString(),
        };
      });

      const prizesFromLedger = m.result?.id ? prizeTxnsByResultId.get(m.result.id) ?? 0 : 0;
      const prizesFromPlayers = m.result?.players
        ? m.result.players.reduce((acc, p) => acc + Number(p.totalPrizeAmount), 0)
        : 0;
      const prizesDistributed = Number(
        (prizesFromLedger > 0 ? prizesFromLedger : prizesFromPlayers).toFixed(2)
      );

      const netMatchRevenue = Number(
        (grossCollected - refundedOut - prizesDistributed).toFixed(2)
      );

      const confirmedEntries = m.joinings.filter((j) => j.status === 'CONFIRMED').length;

      return {
        id: m.id,
        contestId: m.contestId,
        title: m.title,
        category: m.category,
        status: m.status,
        matchDate: m.matchDate.toISOString(),
        matchTime: m.matchTime,
        entryFee: Number(m.entryFee),
        totalSlots: m.totalSlots,
        confirmedEntries,
        totalJoinings: m.joinings.length,
        grossCollected,
        refundedOut,
        prizesDistributed,
        netMatchRevenue,
        transactions: contenderRows,
      };
    });

    const totals = formattedMatches.reduce(
      (acc, m) => ({
        grossCollected: Number((acc.grossCollected + m.grossCollected).toFixed(2)),
        refundedOut: Number((acc.refundedOut + m.refundedOut).toFixed(2)),
        prizesDistributed: Number((acc.prizesDistributed + m.prizesDistributed).toFixed(2)),
        netMatchRevenue: Number((acc.netMatchRevenue + m.netMatchRevenue).toFixed(2)),
      }),
      { grossCollected: 0, refundedOut: 0, prizesDistributed: 0, netMatchRevenue: 0 }
    );

    const response = Api.success({
      matches: formattedMatches,
      totals,
    });
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return response;
  } catch (error: any) {
    return Api.serverError('Failed to load match financial ledger', error.message);
  }
}

