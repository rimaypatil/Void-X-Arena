import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { PlayerStatsService } from '@/lib/user/playerStatsService';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !user) return errorResponse;

    const userId = params.id;
    if (!userId) {
      return Api.validationError('User ID is required.');
    }

    const body = await request.json().catch(() => null);
    if (!body || !body.action) {
      return Api.validationError('Valid action parameter is required.');
    }

    const { action, killsToAdd, reason } = body;

    let updatedStats;

    switch (action) {
      case 'ADD_BOOYAH':
      case 'RECORD_WIN':
        updatedStats = await PlayerStatsService.incrementBooyahs({
          userId,
          adminUserId: user.userId,
          reason,
        });
        break;

      case 'ADD_PODIUM':
      case 'RECORD_PODIUM':
        updatedStats = await PlayerStatsService.incrementPodiumFinishes({
          userId,
          adminUserId: user.userId,
          reason,
        });
        break;

      case 'ADD_KILLS':
      case 'RECORD_KILLS':
        const killsNum = Number(killsToAdd);
        if (isNaN(killsNum) || killsNum < 0 || !Number.isInteger(killsNum)) {
          return Api.validationError('killsToAdd must be a valid non-negative integer.');
        }
        updatedStats = await PlayerStatsService.addVerifiedKills({
          userId,
          killsToAdd: killsNum,
          adminUserId: user.userId,
          reason,
        });
        break;

      default:
        return Api.validationError(
          `Invalid action '${action}'. Supported actions: ADD_BOOYAH, ADD_PODIUM, ADD_KILLS.`
        );
    }

    return Api.success(updatedStats, { message: 'Player statistics updated successfully.' });
  } catch (error: any) {
    return Api.serverError('Failed to update player statistics', error.message);
  }
}
