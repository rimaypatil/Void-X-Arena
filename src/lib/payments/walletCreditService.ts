import { prisma } from '@/lib/db/prisma';
import { PaymentStatus } from '@prisma/client';
import { WalletService } from '@/lib/wallet/walletService';

export interface CreditWalletPaymentResult {
  ok: boolean;
  alreadySettled?: boolean;
  newBalance?: number;
  amount?: number;
  error?: string;
}

/**
 * Idempotently settles a PENDING UPI QR deposit payment and atomically credits the user's wallet.
 * Safe against concurrent webhook deliveries and status-poll race conditions.
 */
export async function creditWalletForPayment(
  txnId: string,
  gatewayRef: string,
  rawPayload?: unknown
): Promise<CreditWalletPaymentResult> {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({
      where: {
        OR: [{ orderId: txnId }, { txnId }],
      },
    });

    if (!payment) {
      return { ok: false, error: `Payment ${txnId} not found.` };
    }

    const amount = Number(payment.amount);

    // Idempotency fast-exit if already settled
    if (payment.status === PaymentStatus.SUCCESS) {
      const wallet = await WalletService.getWallet(payment.userId, tx);
      return {
        ok: true,
        alreadySettled: true,
        newBalance: wallet.balance,
        amount,
      };
    }

    // Atomic conditional update to prevent double-crediting on concurrent requests
    const claim = await tx.payment.updateMany({
      where: {
        id: payment.id,
        status: { not: PaymentStatus.SUCCESS },
      },
      data: {
        status: PaymentStatus.SUCCESS,
        gatewayReferenceId: gatewayRef || payment.gatewayReferenceId || txnId,
        paymentMethod: payment.paymentMethod || 'UPI_QR',
        ...(rawPayload !== undefined ? { rawWebhookPayload: rawPayload as any } : {}),
      },
    });

    if (claim.count === 0) {
      const wallet = await WalletService.getWallet(payment.userId, tx);
      return {
        ok: true,
        alreadySettled: true,
        newBalance: wallet.balance,
        amount,
      };
    }

    const ledgerEntry = await WalletService.creditDeposit({
      tx,
      userId: payment.userId,
      amount,
      referenceType: 'WALLET_TOPUP',
      referenceId: payment.orderId,
      idempotencyKey: `deposit_${payment.orderId}`,
      description: `UPI QR Wallet Deposit (${payment.orderId})`,
    });

    return {
      ok: true,
      alreadySettled: false,
      newBalance: ledgerEntry ? Number(ledgerEntry.balanceAfter) : undefined,
      amount,
    };
  });
}

