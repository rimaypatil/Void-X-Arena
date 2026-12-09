import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma } from '@/lib/db/prisma';
import { checkQrOrderStatus } from '@/lib/payments/qrProvider';
import { creditWalletForPayment } from '@/lib/payments/walletCreditService';
import { WalletService } from '@/lib/wallet/walletService';
import { PaymentStatus } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    const { searchParams } = new URL(request.url);
    const txnId = searchParams.get('txnId')?.trim();

    if (!txnId) {
      return Api.validationError('txnId query parameter is required.');
    }

    const payment = await prisma.payment.findFirst({
      where: {
        OR: [{ orderId: txnId }, { txnId }],
        userId: authUser.userId,
      },
    });

    if (!payment) {
      return Api.notFound('Payment transaction not found.');
    }

    const amount = Number(payment.amount);

    if (payment.status === PaymentStatus.SUCCESS) {
      const wallet = await WalletService.getWallet(authUser.userId);
      return Api.success({
        txnId: payment.txnId || payment.orderId,
        status: 'SUCCESS',
        amount,
        newBalance: wallet.balance,
        expiresAt: payment.expiresAt?.toISOString() || null,
      });
    }

    // Check expiration
    if (payment.status === PaymentStatus.PENDING && payment.expiresAt && payment.expiresAt <= new Date()) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.EXPIRED },
      });
      return Api.success({
        txnId: payment.txnId || payment.orderId,
        status: 'EXPIRED',
        amount,
        expiresAt: payment.expiresAt.toISOString(),
      });
    }

    if (payment.status === PaymentStatus.EXPIRED || payment.status === PaymentStatus.FAILED || payment.status === PaymentStatus.CANCELLED) {
      return Api.success({
        txnId: payment.txnId || payment.orderId,
        status: payment.status === PaymentStatus.EXPIRED ? 'EXPIRED' : 'FAILED',
        amount,
        expiresAt: payment.expiresAt?.toISOString() || null,
      });
    }

    // Still PENDING: query provider status API as backup to webhook
    if (payment.gatewayName !== 'MOCK') {
      const providerCheck = await checkQrOrderStatus({
        txnId: payment.txnId || payment.orderId,
        provider: payment.gatewayName,
        gatewayOrderId: payment.gatewayOrderId,
      }).catch(() => ({ status: 'PENDING' as const }));

      if (providerCheck.status === 'SUCCESS') {
        const credited = await creditWalletForPayment(
          payment.orderId,
          providerCheck.gatewayReferenceId || payment.orderId,
          providerCheck.rawResponse
        );
        if (credited.ok) {
          return Api.success({
            txnId: payment.txnId || payment.orderId,
            status: 'SUCCESS',
            amount,
            newBalance: credited.newBalance,
            expiresAt: payment.expiresAt?.toISOString() || null,
          });
        }
      } else if (providerCheck.status === 'FAILED' || providerCheck.status === 'EXPIRED') {
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: providerCheck.status === 'EXPIRED' ? PaymentStatus.EXPIRED : PaymentStatus.FAILED,
          },
        });
        return Api.success({
          txnId: payment.txnId || payment.orderId,
          status: providerCheck.status,
          amount,
          expiresAt: payment.expiresAt?.toISOString() || null,
        });
      }
    }

    return Api.success({
      txnId: payment.txnId || payment.orderId,
      status: 'PENDING',
      amount,
      expiresAt: payment.expiresAt?.toISOString() || null,
    });
  } catch (error: any) {
    return Api.serverError('Failed to check payment status', error.message);
  }
}

