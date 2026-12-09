import { AdminAuditService } from '@/lib/audit/adminAudit';

export interface CreateGameInput {
  name: string;
  slug: string;
  image: string;
  gameMode: string;
  playerCount: number;
  badge?: string | null;
  displayOrder?: number;
  status?: string;
  metadata?: any;
}

export interface UpdateGameInput {
  name?: string;
  slug?: string;
  image?: string;
  gameMode?: string;
  playerCount?: number;
  badge?: string | null;
  displayOrder?: number;
  status?: string;
  metadata?: any;
}

/**
 * AdminGameService
 * Deprecated: The separate Esports Game classification has been completely removed
 * in favor of Tournament Category. These stubs preserve backward compatibility
 * without referencing obsolete Prisma models.
 */
export class AdminGameService {
  static async listGames() {
    return [];
  }

  static async getGameById(_gameId: string) {
    return null;
  }

  static async createGame(data: CreateGameInput, _adminUserId: string) {
    return { id: 'deprecated', ...data };
  }

  static async updateGame(gameId: string, data: UpdateGameInput, _adminUserId: string) {
    return { id: gameId, ...data };
  }

  static async deleteGame(gameId: string, _adminUserId: string) {
    return { id: gameId };
  }
}
