import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { AdminMatchService } from '@/lib/tournament/adminMatchService';
import { isAssignableTournamentCategory, normalizeCategoryId } from '@/lib/tournament/categories';
import { syncMatchLifecycles } from '@/lib/matches/matchLifecycle';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await syncMatchLifecycles();
    const { user, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !user) return errorResponse;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || undefined;
    const category = searchParams.get('category') || undefined;
    const search = searchParams.get('search') || undefined;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);

    const result = await AdminMatchService.listMatches({
      status,
      category,
      search,
      page,
      limit,
    });

    return Api.success(result);
  } catch (error: any) {
    return Api.serverError('Failed to fetch matches', error.message);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !user) return errorResponse;

    const body = await request.json().catch(() => null);
    if (!body) {
      return Api.badRequest('Invalid request body. Expected JSON.');
    }

    // Required fields check
    const required = [
      'contestId',
      'title',
      'category',
      'bannerImage',
      'gameMode',
      'map',
      'matchDate',
      'matchTime',
      'registrationStart',
      'registrationEnd',
      'entryFee',
      'prizeAmount',
      'totalSlots',
    ];

    for (const field of required) {
      if (body[field] === undefined || body[field] === null || body[field] === '') {
        return Api.badRequest(`Missing required field: ${field}`);
      }
    }

    // Validate category strictly without silent defaulting or ALL_ARENAS assignment
    const category = normalizeCategoryId(body.category);
    if (!isAssignableTournamentCategory(category)) {
      return Api.badRequest(
        `Invalid tournament category "${body.category}". Please select one of the 8 specific game mode categories.`
      );
    }

    const match = await AdminMatchService.createMatch({ ...body, category }, user.userId);
    return Api.created({
      message: 'Tournament match created and all slot records initialized.',
      match,
    });
  } catch (error: any) {
    return Api.badRequest(error.message);
  }
}
