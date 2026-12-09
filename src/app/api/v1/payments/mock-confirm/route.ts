import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma } from '@/lib/db/prisma';
import { getActiveQrProvider } from '@/lib/payments/qrProvider';
import { creditWalletForPayment } from '@/lib/payments/walletCreditService';
import { PaymentStatus } from '@prisma/client';

export async function POST(request: NextRequest) {
  try {
    // Disabled in production unless explicitly running in MOCK mode
    if (process.env.NODE_ENV === 'production' && getActiveQrProvider() !== 'MOCK') {
      return Api.forbidden('Mock payment confirmation is disabled in live production mode.');
    }

    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    const body = await request.json().catch(() => null);
    const txnId = typeof body?.txnId === 'string' ? body.txnId.trim() : '';

    if (!txnId) {
      return Api.validationError('txnId is required.');
    }

    const payment = await prisma.payment.findFirst({
      where: {
        OR: [{ orderId: txnId }, { txnId }],
        userId: authUser.userId,
      },
    });

    if (!payment) {
      return Api.notFound('Pending QR payment not found.');
    }

    if (payment.status === PaymentStatus.EXPIRED) {
      return Api.badRequest('QR code has expired. Please generate a fresh QR.');
    }

    const result = await creditWalletForPayment(
      payment.orderId,
      `mock_utr_${Date.now()}`,
      { source: 'mock-confirm', simulatedAt: new Date().toISOString() }
    );

    if (!result.ok) {
      return Api.serverError(result.error || 'Failed to credit wallet.');
    }

    return Api.success({
      txnId: payment.txnId || payment.orderId,
      status: 'SUCCESS',
      amount: result.amount,
      newBalance: result.newBalance,
      alreadySettled: Boolean(result.alreadySettled),
    });
  } catch (error: any) {
    return Api.serverError('Mock confirmation failed', error.message);
  }
}

