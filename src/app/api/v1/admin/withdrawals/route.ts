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

    const requests = await withDbRetry(
      () =>
        prisma.withdrawalRequest.findMany({
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                username: true,
                email: true,
                phone: true,
                wallet: {
                  select: {
                    balance: true,
                    winningBalance: true,
                  },
                },
              },
            },
          },
        }),
      { operationName: 'api.admin.withdrawals.GET', isIdempotent: true }
    );

    const summary = {
      pendingCount: 0,
      pendingAmount: 0,
      approvedCount: 0,
      approvedAmount: 0,
      rejectedCount: 0,
      rejectedAmount: 0,
    };

    const formatted = requests.map((r) => {
      const amt = Number(r.amount);
      if (r.status === 'PENDING') {
        summary.pendingCount++;
        summary.pendingAmount = Number((summary.pendingAmount + amt).toFixed(2));
      } else if (r.status === 'APPROVED') {
        summary.approvedCount++;
        summary.approvedAmount = Number((summary.approvedAmount + amt).toFixed(2));
      } else if (r.status === 'REJECTED') {
        summary.rejectedCount++;
        summary.rejectedAmount = Number((summary.rejectedAmount + amt).toFixed(2));
      }

      return {
        id: r.id,
        accountHolderName: r.accountHolderName,
        upiId: r.upiId,
        amount: amt,
        status: r.status,
        adminFeedback: r.adminFeedback,
        processedAt: r.processedAt ? r.processedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
        user: {
          id: r.user.id,
          username: r.user.username,
          email: r.user.email,
          phone: r.user.phone,
          walletBalance: Number(r.user.wallet?.balance ?? 0),
          winningBalance: Number(r.user.wallet?.winningBalance ?? 0),
        },
      };
    });

    const response = Api.success({
      requests: formatted,
      summary,
    });
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return response;
  } catch (error: any) {
    return Api.serverError('Failed to fetch withdrawal requests.', error?.message);
  }
}

