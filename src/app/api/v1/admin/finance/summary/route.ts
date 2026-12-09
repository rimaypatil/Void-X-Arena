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

    const [walletsAgg, allCompletedTxns, recentLedger] = await withDbRetry(
      () =>
        Promise.all([
          prisma.wallet.aggregate({
            _sum: {
              balance: true,
              depositBalance: true,
              winningBalance: true,
              bonusBalance: true,
            },
            _count: {
              id: true,
            },
          }),
          prisma.walletTransaction.findMany({
            where: { status: 'COMPLETED' },
            select: {
              type: true,
              amount: true,
            },
          }),
          prisma.walletTransaction.findMany({
            orderBy: { createdAt: 'desc' },
            take: 100,
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  email: true,
                },
              },
            },
          }),
        ]),
      { operationName: 'api.admin.finance.summary.GET', isIdempotent: true }
    );

    let totalDeposits = 0;
    let totalEntryFeesCollected = 0;
    let totalRefunds = 0;
    let totalPrizesSettled = 0;
    let totalWithdrawals = 0;
    let totalAdjustmentsNet = 0;

    for (const txn of allCompletedTxns) {
      const rawAmt = Number(txn.amount);
      const absAmt = Math.abs(rawAmt);
      if (txn.type === 'DEPOSIT') {
        totalDeposits += absAmt;
      } else if (txn.type === 'TOURNAMENT_ENTRY') {
        totalEntryFeesCollected += absAmt;
      } else if (txn.type === 'REFUND') {
        totalRefunds += absAmt;
      } else if (txn.type === 'PRIZE_WIN') {
        totalPrizesSettled += absAmt;
      } else if (txn.type === 'WITHDRAWAL') {
        totalWithdrawals += absAmt;
      } else if (txn.type === 'ADJUSTMENT') {
        totalAdjustmentsNet += rawAmt;
      }
    }

    totalDeposits = Number(totalDeposits.toFixed(2));
    totalEntryFeesCollected = Number(totalEntryFeesCollected.toFixed(2));
    totalRefunds = Number(totalRefunds.toFixed(2));
    totalPrizesSettled = Number(totalPrizesSettled.toFixed(2));
    totalWithdrawals = Number(totalWithdrawals.toFixed(2));
    totalAdjustmentsNet = Number(totalAdjustmentsNet.toFixed(2));

    const totalUserWalletLiability = Number(Number(walletsAgg._sum.balance || 0).toFixed(2));
    const totalDepositBalance = Number(Number(walletsAgg._sum.depositBalance || 0).toFixed(2));
    const totalWinningBalance = Number(Number(walletsAgg._sum.winningBalance || 0).toFixed(2));
    const totalBonusBalance = Number(Number(walletsAgg._sum.bonusBalance || 0).toFixed(2));

    const netPlatformMargin = Number(
      (totalEntryFeesCollected - totalRefunds - totalPrizesSettled).toFixed(2)
    );
    const totalMoneyOut = Number(
      (totalRefunds + totalPrizesSettled + totalWithdrawals).toFixed(2)
    );

    // Reconciliation check:
    // Deposits + Adjustments - Withdrawals - NetPlatformMargin === Total User Wallet Liability
    const expectedLiability = Number(
      (totalDeposits + totalAdjustmentsNet - totalWithdrawals - netPlatformMargin).toFixed(2)
    );
    const reconciliationDelta = Number((expectedLiability - totalUserWalletLiability).toFixed(2));
    const isReconciled = Math.abs(reconciliationDelta) < 0.01;

    const response = Api.success({
      inflow: {
        totalDeposits,
        totalEntryFeesCollected,
      },
      outflow: {
        totalRefunds,
        totalPrizesSettled,
        totalWithdrawals,
        totalMoneyOut,
      },
      leftover: {
        totalUserWalletLiability,
        totalDepositBalance,
        totalWinningBalance,
        totalBonusBalance,
        walletCount: walletsAgg._count.id,
        netPlatformMargin,
        expectedLiability,
        reconciliationDelta,
        isReconciled,
      },
      masterLedger: recentLedger.map((t) => ({
        id: t.id,
        userId: t.userId,
        username: t.user?.username || 'User',
        email: t.user?.email || '',
        type: t.type,
        amount: Number(t.amount),
        balanceBefore: Number(t.balanceBefore),
        balanceAfter: Number(t.balanceAfter),
        referenceType: t.referenceType,
        referenceId: t.referenceId,
        status: t.status,
        description: t.description,
        createdAt: t.createdAt.toISOString(),
      })),
    });
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return response;
  } catch (error: any) {
    return Api.serverError('Failed to load platform financial summary', error.message);
  }
}

