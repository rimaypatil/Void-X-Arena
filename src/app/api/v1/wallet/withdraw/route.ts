import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { applyCorsHeaders, handleCorsPreflight } from '@/lib/api/cors';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma, withDbRetry } from '@/lib/db/prisma';
import { WalletService } from '@/lib/wallet/walletService';

export const dynamic = 'force-dynamic';

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function GET(request: NextRequest) {
  const origin = request.headers.get('origin');
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      if (errorResponse) applyCorsHeaders(errorResponse.headers, origin);
      return errorResponse;
    }

    const [wallet, requests] = await withDbRetry(
      () =>
        Promise.all([
          WalletService.getWallet(authUser.userId),
          prisma.withdrawalRequest.findMany({
            where: { userId: authUser.userId },
            orderBy: { createdAt: 'desc' },
            take: 30,
          }),
        ]),
      { operationName: 'api.wallet.withdraw.GET', isIdempotent: true }
    );

    const response = Api.success({
      wallet,
      requests: requests.map((r) => ({
        id: r.id,
        accountHolderName: r.accountHolderName,
        upiId: r.upiId,
        amount: Number(r.amount),
        status: r.status,
        adminFeedback: r.adminFeedback,
        processedAt: r.processedAt ? r.processedAt.toISOString() : null,
        createdAt: r.createdAt.toISOString(),
      })),
    });
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    applyCorsHeaders(response.headers, origin);
    return response;
  } catch (error: any) {
    const res = Api.serverError('Failed to fetch withdrawal history.', error?.message);
    applyCorsHeaders(res.headers, origin);
    return res;
  }
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      if (errorResponse) applyCorsHeaders(errorResponse.headers, origin);
      return errorResponse;
    }

    const body = await request.json().catch(() => null);
    const accountHolderName =
      typeof body?.accountHolderName === 'string' ? body.accountHolderName : '';
    const upiId = typeof body?.upiId === 'string' ? body.upiId : '';
    const amount = Number(body?.amount);

    const result = await WalletService.requestWithdrawal({
      userId: authUser.userId,
      accountHolderName,
      upiId,
      amount,
    });

    const response = Api.created(result);
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    applyCorsHeaders(response.headers, origin);
    return response;
  } catch (error: any) {
    const res = Api.badRequest(error?.message || 'Withdrawal request failed.');
    applyCorsHeaders(res.headers, origin);
    return res;
  }
}

