import { NextRequest, NextResponse } from 'next/server';

const STATIC_ALLOWED_ORIGINS = new Set([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:8000',
  'http://127.0.0.1:8000',
  'http://127.0.0.1',
  'capacitor://localhost',
  'http://localhost',
  'https://localhost',
  'https://voidxarena.gg',
  'https://www.voidxarena.gg',
  'null',
  ...(process.env.CORS_ALLOWED_ORIGINS
    ? process.env.CORS_ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
    : []),
]);

export function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return true;
  if (STATIC_ALLOWED_ORIGINS.has(origin)) return true;

  // Allow Capacitor / local loopback origins with arbitrary ports during development or WebView bridges
  if (/^(https?|capacitor):\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return true;
  }

  return false;
}

export function applyCorsHeaders(headers: Headers, origin: string | null): Headers {
  headers.set('Vary', 'Origin');
  headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, x-webhook-signature, x-webhook-timestamp, x-cf-signature, x-cf-timestamp, x-app-version, x-platform, x-device-id'
  );
  headers.set('Access-Control-Max-Age', '86400');

  if (origin && isAllowedOrigin(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Credentials', 'true');
  }

  return headers;
}

export function handleCorsPreflight(request: NextRequest): NextResponse {
  const origin = request.headers.get('origin');
  const headers = applyCorsHeaders(new Headers(), origin);
  return new NextResponse(null, { status: 204, headers });
}

