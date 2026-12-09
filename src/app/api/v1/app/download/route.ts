import { NextRequest, NextResponse } from 'next/server';
import { getAppReleaseConfig, isValidHttpsUrl } from '@/lib/app/appReleaseConfig';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const config = await getAppReleaseConfig();
  const targetUrl = config.apkDownloadUrl?.trim() || '';

  if (targetUrl && isValidHttpsUrl(targetUrl)) {
    return NextResponse.redirect(targetUrl, {
      status: 302,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  }

  const fallbackUrl = new URL('/arena?download=coming-soon', request.url);
  return NextResponse.redirect(fallbackUrl, {
    status: 302,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}

