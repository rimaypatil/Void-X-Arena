import { NextRequest } from 'next/server';

import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { AdminMatchService } from '@/lib/tournament/adminMatchService';
import { isAssignableTournamentCategory, normalizeCategoryId } from '@/lib/tournament/categories';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !user) return errorResponse;

    const match = await AdminMatchService.getMatchDetail(params.id);
    return Api.success(match);
  } catch (error: any) {
    return Api.notFound(error.message);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !user) return errorResponse;

    const body = await request.json().catch(() => null);
    if (!body) return Api.badRequest('Invalid JSON payload.');

    if (body.category !== undefined) {
      const normalized = normalizeCategoryId(body.category);
      if (!isAssignableTournamentCategory(normalized)) {
        return Api.badRequest(
          `Invalid tournament category "${body.category}". Please select one of the 8 specific game mode categories.`
        );
      }
      body.category = normalized;
    }

    const updated = await AdminMatchService.updateMatch(params.id, body, user.userId);
    return Api.success({
      message: 'Match updated successfully.',
      match: updated,
    });
  } catch (error: any) {
    return Api.badRequest(error.message);
  }
}

export const PUT = PATCH;
