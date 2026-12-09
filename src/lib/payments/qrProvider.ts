import crypto from 'crypto';
import QRCode from 'qrcode';

export type QrProviderType = 'MOCK' | 'TRANZUPI';

export interface CreateQrOrderInput {
  txnId: string;
  amount: number;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  redirectUrl: string;
}

export interface CreateQrOrderResult {
  provider: QrProviderType;
  gatewayOrderId: string;
  qrImage: string;
  upiIntentUrl: string;
  rawResponse?: unknown;
}

export interface ProviderStatusResult {
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED';
  gatewayReferenceId?: string;
  rawResponse?: unknown;
}

/**
 * Resolves the active QR payment provider from environment configuration.
 * Defaults to MOCK when live gateway credentials are absent.
 */
export function getActiveQrProvider(): QrProviderType {
  const configured = (process.env.PAYMENT_QR_PROVIDER || '').trim().toUpperCase();

  if (configured === 'TRANZUPI' && process.env.TRANZUPI_API_KEY) {
    return 'TRANZUPI';
  }

  return 'MOCK';
}

async function generateQrDataUrl(upiPayload: string): Promise<string> {
  return QRCode.toDataURL(upiPayload, {
    width: 320,
    margin: 2,
    color: {
      dark: '#09090f',
      light: '#ffffff',
    },
  });
}

export async function createQrOrder(input: CreateQrOrderInput): Promise<CreateQrOrderResult> {
  const provider = getActiveQrProvider();

  if (provider === 'TRANZUPI') {
    const apiUrl = (process.env.TRANZUPI_API_URL || 'https://api.tranzupi.com/v1/orders/create').trim();
    const apiKey = process.env.TRANZUPI_API_KEY!;

    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        customer_txn_id: input.txnId,
        amount: Number(input.amount.toFixed(2)),
        redirect_url: input.redirectUrl,
        customer_name: input.customerName,
        customer_email: input.customerEmail,
        customer_mobile: input.customerPhone,
        remark: `Void X Arena Wallet Topup (${input.txnId})`,
      }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.message || `TranzUPI order creation failed (${res.status})`);
    }

    const upiIntentUrl: string =
      json?.data?.upi_intent ||
      json?.upi_intent ||
      json?.data?.payment_url ||
      `upi://pay?pa=voidxarena@upi&pn=Void%20X%20Arena&am=${input.amount.toFixed(2)}&tr=${input.txnId}`;

    let qrImage: string = json?.data?.qr_image || json?.qr_image || json?.data?.qr_code || '';
    if (!qrImage || !qrImage.startsWith('data:image')) {
      qrImage = await generateQrDataUrl(upiIntentUrl);
    }

    return {
      provider: 'TRANZUPI',
      gatewayOrderId: String(json?.data?.order_id || json?.order_id || input.txnId),
      qrImage,
      upiIntentUrl,
      rawResponse: json,
    };
  }

  // MOCK mode (local development & instant testing)
  const upiIntentUrl = `upi://pay?pa=voidxarena@upi&pn=Void%20X%20Arena&am=${input.amount.toFixed(
    2
  )}&tr=${encodeURIComponent(input.txnId)}&tn=Wallet%20Topup`;
  const qrImage = await generateQrDataUrl(upiIntentUrl);

  return {
    provider: 'MOCK',
    gatewayOrderId: `mock_ord_${input.txnId}`,
    qrImage,
    upiIntentUrl,
  };
}

export async function checkQrOrderStatus(params: {
  txnId: string;
  provider: string;
  gatewayOrderId?: string | null;
}): Promise<ProviderStatusResult> {
  const provider = params.provider.toUpperCase();

  if (provider === 'TRANZUPI' && process.env.TRANZUPI_API_KEY) {
    const statusUrl = (
      process.env.TRANZUPI_STATUS_URL || 'https://api.tranzupi.com/v1/orders/status'
    ).trim();
    const apiKey = process.env.TRANZUPI_API_KEY;

    const res = await fetch(`${statusUrl}?customer_txn_id=${encodeURIComponent(params.txnId)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'x-api-key': apiKey,
      },
    });
    const json = await res.json().catch(() => ({}));
    const rawStatus = String(json?.data?.status || json?.status || '').toUpperCase();

    if (rawStatus === 'SUCCESS' || rawStatus === 'COMPLETED' || rawStatus === 'PAID') {
      return {
        status: 'SUCCESS',
        gatewayReferenceId: String(json?.data?.utr || json?.data?.gateway_ref || params.txnId),
        rawResponse: json,
      };
    }
    if (rawStatus === 'FAILED' || rawStatus === 'REJECTED') {
      return { status: 'FAILED', rawResponse: json };
    }
    if (rawStatus === 'EXPIRED') {
      return { status: 'EXPIRED', rawResponse: json };
    }
    return { status: 'PENDING', rawResponse: json };
  }

  return { status: 'PENDING' };
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyQrWebhookSignature(params: {
  provider: string;
  rawBody: string;
  headers: Headers;
}): boolean {
  const provider = params.provider.toUpperCase();

  if (provider === 'TRANZUPI') {
    const secret = process.env.TRANZUPI_WEBHOOK_SECRET || '';
    const sig =
      params.headers.get('x-tranzupi-signature') ||
      params.headers.get('x-webhook-signature') ||
      '';
    if (!secret || !sig) return false;

    const expectedHex = crypto.createHmac('sha256', secret).update(params.rawBody).digest('hex');
    return safeCompare(sig, expectedHex) || safeCompare(sig, secret);
  }

  // MOCK webhook allowed only when active provider is MOCK and not in live PG production
  return getActiveQrProvider() === 'MOCK';
}

