import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ status: 'ok', api: 'v1', timestamp: new Date().toISOString() });
}
