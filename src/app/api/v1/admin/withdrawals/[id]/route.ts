import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { WalletService } from '@/lib/wallet/walletService';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user: adminUser, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !adminUser) {
      return errorResponse;
    }

    const body = await request.json().catch(() => null);
    const action = body?.action;
    const feedback = typeof body?.feedback === 'string' ? body.feedback : undefined;

    if (action !== 'APPROVE' && action !== 'REJECT') {
      return Api.badRequest('Action must be APPROVE or REJECT.');
    }

    const result = await WalletService.processWithdrawalDecision({
      requestId: params.id,
      adminId: adminUser.userId,
      action,
      feedback,
    });

    const response = Api.success(result);
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return response;
  } catch (error: any) {
    return Api.badRequest(error?.message || 'Failed to process withdrawal decision.');
  }
}

