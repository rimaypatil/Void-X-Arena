import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { AdminMatchService } from '@/lib/tournament/adminMatchService';

export async function GET(request: NextRequest) {
  try {
    const { user, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !user) return errorResponse;

    const featuredMatch = await AdminMatchService.getFeaturedMatch();
    return Api.success(featuredMatch);
  } catch (error: any) {
    return Api.serverError('Failed to fetch admin featured match', error.message);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { user, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !user) return errorResponse;

    const body = await request.json().catch(() => null);
    if (body === null || body === undefined) {
      return Api.badRequest('Invalid request body. Expected JSON.');
    }

    const matchId = body.matchId !== undefined ? (body.matchId ? String(body.matchId) : null) : null;

    const result = await AdminMatchService.setFeaturedMatch(matchId, user.userId);
    return Api.success(result);
  } catch (error: any) {
    return Api.badRequest(error.message);
  }
}
