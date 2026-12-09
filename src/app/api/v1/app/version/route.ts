import { NextRequest, NextResponse } from 'next/server';
import { applyCorsHeaders, handleCorsPreflight } from '@/lib/api/cors';
import { getAppReleaseConfig } from '@/lib/app/appReleaseConfig';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function GET(request: NextRequest) {
  const origin = request.headers.get('origin');
  const config = await getAppReleaseConfig();

  const res = NextResponse.json(config, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
    },
  });
  applyCorsHeaders(res.headers, origin);
  return res;
}

