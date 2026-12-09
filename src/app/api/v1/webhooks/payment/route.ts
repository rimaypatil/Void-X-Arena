import { NextRequest, NextResponse } from 'next/server';
import { Api } from '@/lib/api/response';
import { getActiveQrProvider, verifyQrWebhookSignature } from '@/lib/payments/qrProvider';
import { creditWalletForPayment } from '@/lib/payments/walletCreditService';
import { prisma } from '@/lib/db/prisma';
import { PaymentStatus } from '@prisma/client';

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    let payload: any = null;
    try {
      payload = rawBody ? JSON.parse(rawBody) : null;
    } catch {
      return Api.badRequest('Invalid JSON webhook payload.');
    }

    const providerHint =
      request.nextUrl.searchParams.get('provider') ||
      (request.headers.get('x-tranzupi-signature') ? 'TRANZUPI' : getActiveQrProvider());

    const isValidSig = verifyQrWebhookSignature({
      provider: providerHint,
      rawBody,
      headers: request.headers,
    });

    if (!isValidSig) {
      return Api.unauthorized('Invalid webhook signature.');
    }

    // Normalize fields across TransUPI and Mock payloads
    const txnId: string =
      payload?.customer_txn_id ||
      payload?.data?.customer_txn_id ||
      payload?.txnId ||
      payload?.order_id ||
      payload?.data?.order?.order_id ||
      '';

    if (!txnId) {
      return Api.validationError('Missing transaction identifier in webhook payload.');
    }

    const rawStatus = String(
      payload?.data?.payment?.payment_status ||
        payload?.status ||
        payload?.data?.status ||
        payload?.type ||
        ''
    ).toUpperCase();

    const gatewayRef: string =
      payload?.data?.utr ||
      payload?.utr ||
      payload?.gatewayRef ||
      txnId;

    if (
      rawStatus === 'SUCCESS' ||
      rawStatus === 'PAID' ||
      rawStatus === 'COMPLETED' ||
      rawStatus === 'PAYMENT_SUCCESS_WEBHOOK'
    ) {
      const creditResult = await creditWalletForPayment(txnId, String(gatewayRef), payload);
      if (!creditResult.ok) {
        return Api.notFound(creditResult.error || 'Transaction not found.');
      }

      return NextResponse.json({
        success: true,
        txnId,
        alreadySettled: Boolean(creditResult.alreadySettled),
        newBalance: creditResult.newBalance,
      });
    }

    if (rawStatus === 'FAILED' || rawStatus === 'PAYMENT_FAILED_WEBHOOK' || rawStatus === 'EXPIRED') {
      await prisma.payment.updateMany({
        where: {
          OR: [{ orderId: txnId }, { txnId }],
          status: PaymentStatus.PENDING,
        },
        data: {
          status: rawStatus === 'EXPIRED' ? PaymentStatus.EXPIRED : PaymentStatus.FAILED,
          rawWebhookPayload: payload,
        },
      });
    }

    return NextResponse.json({ success: true, txnId, status: rawStatus || 'ACKNOWLEDGED' });
  } catch (error: any) {
    console.error('[Payment Webhook Error]', error);
    return Api.serverError('Webhook processing error', error.message);
  }
}

