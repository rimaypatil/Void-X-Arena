import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AdminMatchService } from '@/lib/tournament/adminMatchService';

export async function GET(request: NextRequest) {
  try {
    const featuredMatch = await AdminMatchService.getFeaturedMatch();
    return Api.success(featuredMatch);
  } catch (error: any) {
    return Api.serverError('Failed to fetch featured match', error.message);
  }
}
