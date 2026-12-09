import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AdminMatchService } from '@/lib/tournament/adminMatchService';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const featuredMatch = await AdminMatchService.getFeaturedMatch();
    const response = Api.success(featuredMatch);
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return response;
  } catch (error: any) {
    return Api.serverError('Failed to fetch featured match', error.message);
  }
}
