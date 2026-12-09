import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';

export async function GET(request: NextRequest) {
  // Legacy Esports Game classification removed in favor of Tournament Categories
  return Api.success([]);
}
