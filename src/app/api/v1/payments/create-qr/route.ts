import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma, withDbRetry } from '@/lib/db/prisma';
import { createQrOrder, getActiveQrProvider } from '@/lib/payments/qrProvider';
import { PaymentReferenceType, PaymentStatus } from '@prisma/client';

const MIN_DEPOSIT_INR = 10;
const MAX_DEPOSIT_INR = 10000;
const QR_TTL_MS = 3 * 60 * 1000; // 3 minutes
const REUSE_MIN_REMAINING_MS = 45 * 1000; // > 45 seconds remaining

export async function POST(request: NextRequest) {
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    const dbUser = await withDbRetry(
      () =>
        prisma.user.findUnique({
          where: { id: authUser.userId },
          select: {
            id: true,
            username: true,
            fullName: true,
            email: true,
            phone: true,
            status: true,
          },
        }),
      { operationName: 'api.payments.create-qr.user', isIdempotent: true }
    );

    if (!dbUser) {
      return Api.unauthorized('User account not found.');
    }

    if (dbUser.status !== 'ACTIVE') {
      return Api.forbidden(
        `Your account is currently ${dbUser.status}. Deposits are disabled for non-active accounts.`
      );
    }

    const body = await request.json().catch(() => null);
    const rawAmount = Number(body?.amount);

    if (!Number.isFinite(rawAmount) || rawAmount < MIN_DEPOSIT_INR || rawAmount > MAX_DEPOSIT_INR) {
      return Api.validationError(
        `Deposit amount must be between ₹${MIN_DEPOSIT_INR} and ₹${MAX_DEPOSIT_INR.toLocaleString('en-IN')}.`
      );
    }

    // Normalize to 2 decimal places
    const amount = Math.round(rawAmount * 100) / 100;
    if (Math.abs(rawAmount - amount) > 0.0001) {
      return Api.validationError('Amount can have at most 2 decimal places.');
    }

    const now = new Date();
    const minReuseExpiry = new Date(now.getTime() + REUSE_MIN_REMAINING_MS);

    // 1. Active Unpaid QR Reuse (protects gateway order quota)
    const activeExisting = await prisma.payment.findFirst({
      where: {
        userId: dbUser.id,
        referenceType: PaymentReferenceType.WALLET_TOPUP,
        status: PaymentStatus.PENDING,
        amount,
        expiresAt: { gt: minReuseExpiry },
        qrData: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (activeExisting && activeExisting.qrData && activeExisting.expiresAt) {
      return Api.success({
        txnId: activeExisting.txnId || activeExisting.orderId,
        amount: Number(activeExisting.amount),
        qrImage: activeExisting.qrData,
        upiIntentUrl: activeExisting.upiIntentUrl || '',
        expiresAt: activeExisting.expiresAt.toISOString(),
        provider: activeExisting.gatewayName,
        reused: true,
      });
    }

    // 2. Per-User Unpaid QR Rate Limiting
    const tenMinsAgo = new Date(now.getTime() - 10 * 60 * 1000);
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const [recentUnpaid10m, recentUnpaid24h] = await Promise.all([
      prisma.payment.count({
        where: {
          userId: dbUser.id,
          referenceType: PaymentReferenceType.WALLET_TOPUP,
          status: { in: [PaymentStatus.PENDING, PaymentStatus.EXPIRED] },
          createdAt: { gte: tenMinsAgo },
        },
      }),
      prisma.payment.count({
        where: {
          userId: dbUser.id,
          referenceType: PaymentReferenceType.WALLET_TOPUP,
          status: { in: [PaymentStatus.PENDING, PaymentStatus.EXPIRED] },
          createdAt: { gte: twentyFourHoursAgo },
        },
      }),
    ]);

    if (recentUnpaid10m >= 3) {
      return Api.error(
        'RATE_LIMIT_EXCEEDED' as any,
        'You have too many unpaid QR orders in the last 10 minutes. Please complete an existing payment or wait a few minutes before generating a new QR.',
        { retryAfterSeconds: 300 },
        429
      );
    }

    if (recentUnpaid24h >= 10) {
      return Api.error(
        'RATE_LIMIT_EXCEEDED' as any,
        'Daily unpaid QR generation limit reached (10 unpaid orders per 24 hours). Please try again tomorrow or contact support.',
        { retryAfterSeconds: 3600 },
        429
      );
    }

    // 3. Create new QR order via configured provider
    const txnId = `TXN${Date.now()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(now.getTime() + QR_TTL_MS);
    const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL || 'https://voidxarena.gg';
    const redirectUrl = `${siteOrigin.replace(/\/+$/, '')}/arena/wallet`;

    const qrResult = await createQrOrder({
      txnId,
      amount,
      userId: dbUser.id,
      customerName: dbUser.fullName || dbUser.username,
      customerEmail: dbUser.email,
      customerPhone: dbUser.phone || '9999999999',
      redirectUrl,
    });

    await prisma.payment.create({
      data: {
        orderId: txnId,
        txnId,
        userId: dbUser.id,
        referenceType: PaymentReferenceType.WALLET_TOPUP,
        referenceId: 'WALLET_DEPOSIT',
        amount,
        currency: 'INR',
        paymentMethod: 'UPI_QR',
        status: PaymentStatus.PENDING,
        gatewayName: qrResult.provider || getActiveQrProvider(),
        gatewayOrderId: qrResult.gatewayOrderId,
        qrData: qrResult.qrImage,
        upiIntentUrl: qrResult.upiIntentUrl,
        expiresAt,
        idempotencyKey: `qr_${txnId}`,
      },
    });

    return Api.success({
      txnId,
      amount,
      qrImage: qrResult.qrImage,
      upiIntentUrl: qrResult.upiIntentUrl,
      expiresAt: expiresAt.toISOString(),
      provider: qrResult.provider,
      reused: false,
    });
  } catch (error: any) {
    console.error('[Create QR Error]', error);
    return Api.serverError('Failed to generate UPI payment QR', error.message);
  }
}

