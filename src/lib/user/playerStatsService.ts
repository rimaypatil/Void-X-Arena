import { prisma } from '@/lib/db/prisma';
import { Prisma, TransactionType, JoiningStatus, MatchStatus, ResultStatus } from '@prisma/client';
import { AdminAuditService } from '@/lib/audit/adminAudit';
import { WalletService } from '@/lib/wallet/walletService';

export interface UserPlayerStatsSummary {
  userId: string;
  username: string;
  email: string;
  gameUid: string | null;
  gameName: string | null;
  avatarUrl: string | null;
  totalMatches: number;
  booyahs: number;
  podiumFinishes: number;
  verifiedKills: number;
  winRate: number;
  totalEarnings: number;
  wallet: {
    balance: number;
    winningBalance: number;
    depositBalance: number;
  };
}

export class PlayerStatsService {
  /**
   * Provisions or fetches the PlayerStats model for a given user.
   */
  static async getOrCreatePlayerStats(
    userId: string,
    tx: Prisma.TransactionClient = prisma
  ) {
    let stats = await tx.playerStats.findUnique({
      where: { userId },
    });

    if (!stats) {
      stats = await tx.playerStats.create({
        data: {
          userId,
          booyahs: 0,
          podiumFinishes: 0,
          verifiedKills: 0,
        },
      });
    }

    return stats;
  }

  /**
   * Retrieves authoritative user statistics strictly derived from real database records.
   * - Booyahs, Podium Finishes, Verified Kills: from PlayerStats
   * - Matches: count of confirmed tournament joinings (status = CONFIRMED)
   * - Total Earnings: sum of PRIZE_WIN and positive ADJUSTMENT wallet credit transactions
   * - Win Rate: (Booyahs / Matches) * 100
   */
  static async getPlayerStatsSummary(
    userId: string,
    tx: Prisma.TransactionClient = prisma
  ): Promise<UserPlayerStatsSummary> {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        gameUid: true,
        gameName: true,
        avatarUrl: true,
      },
    });

    if (!user) {
      throw new Error(`User with ID ${userId} not found.`);
    }

    // 1. Query published match results for this player (authoritative source)
    const publishedResults = await tx.resultPlayer.findMany({
      where: {
        userId,
        matchResult: {
          status: ResultStatus.PUBLISHED,
          match: {
            status: MatchStatus.RESULTED,
          },
        },
      },
      select: {
        rank: true,
        kills: true,
        isWinner: true,
        matchResult: {
          select: {
            matchId: true,
          },
        },
      },
    });

    // 2. Count confirmed joinings in finalized (RESULTED) matches
    const confirmedResultedJoiningsCount = await tx.joining.count({
      where: {
        userId,
        status: JoiningStatus.CONFIRMED,
        match: {
          status: MatchStatus.RESULTED,
        },
      },
    });

    const distinctResultMatchIds = new Set(publishedResults.map((r) => r.matchResult.matchId));
    const totalMatches = Math.max(confirmedResultedJoiningsCount, distinctResultMatchIds.size);

    const booyahs = publishedResults.filter((r) => r.rank === 1).length;
    const podiumFinishes = publishedResults.filter((r) => r.rank >= 1 && r.rank <= 3).length;
    const verifiedKills = publishedResults.reduce((sum, r) => sum + Number(r.kills || 0), 0);

    // 3. Compute real total earnings from wallet transactions (PRIZE_WIN + positive ADJUSTMENT)
    const walletTxAggregation = await tx.walletTransaction.aggregate({
      where: {
        userId,
        type: {
          in: [TransactionType.PRIZE_WIN, TransactionType.ADJUSTMENT],
        },
        amount: { gt: 0 },
      },
      _sum: {
        amount: true,
      },
    });

    const totalEarnings = Number(walletTxAggregation._sum.amount || 0);

    // 4. Calculate Win Rate
    const winRate = totalMatches > 0 ? Math.round((booyahs / totalMatches) * 100) : 0;

    // 5. Fetch wallet balance summary
    const wallet = await WalletService.getWallet(userId, tx);

    return {
      userId: user.id,
      username: user.username,
      email: user.email,
      gameUid: user.gameUid,
      gameName: user.gameName,
      avatarUrl: user.avatarUrl,
      totalMatches,
      booyahs,
      podiumFinishes,
      verifiedKills,
      winRate,
      totalEarnings,
      wallet: {
        balance: wallet.balance,
        winningBalance: wallet.winningBalance,
        depositBalance: wallet.depositBalance,
      },
    };
  }

  /**
   * Atomically increments player Booyah count (+1) with mandatory audit trail.
   * Concurrency-safe: uses Prisma atomic increment { booyahs: { increment: 1 } }.
   */
  static async incrementBooyahs(params: {
    userId: string;
    adminUserId: string;
    reason?: string;
  }): Promise<UserPlayerStatsSummary> {
    const { userId, adminUserId, reason } = params;

    await prisma.$transaction(async (tx) => {
      const currentStats = await this.getOrCreatePlayerStats(userId, tx);
      const previousValue = currentStats.booyahs;

      const updated = await tx.playerStats.update({
        where: { userId },
        data: {
          booyahs: { increment: 1 },
        },
      });

      await AdminAuditService.record({
        action: 'PLAYER_STAT_UPDATED',
        actorId: adminUserId,
        entityType: 'PLAYER_STATS',
        entityId: userId,
        details: {
          stat: 'booyahs',
          previousValue,
          increment: 1,
          newValue: updated.booyahs,
          reason: reason || 'Admin recorded tournament victory (Booyah)',
        },
      });
    });

    return await this.getPlayerStatsSummary(userId);
  }

  /**
   * Atomically increments player Podium Finish count (+1 Top-3 finish) with mandatory audit trail.
   * Concurrency-safe: uses Prisma atomic increment { podiumFinishes: { increment: 1 } }.
   */
  static async incrementPodiumFinishes(params: {
    userId: string;
    adminUserId: string;
    reason?: string;
  }): Promise<UserPlayerStatsSummary> {
    const { userId, adminUserId, reason } = params;

    await prisma.$transaction(async (tx) => {
      const currentStats = await this.getOrCreatePlayerStats(userId, tx);
      const previousValue = currentStats.podiumFinishes;

      const updated = await tx.playerStats.update({
        where: { userId },
        data: {
          podiumFinishes: { increment: 1 },
        },
      });

      await AdminAuditService.record({
        action: 'PLAYER_STAT_UPDATED',
        actorId: adminUserId,
        entityType: 'PLAYER_STATS',
        entityId: userId,
        details: {
          stat: 'podiumFinishes',
          previousValue,
          increment: 1,
          newValue: updated.podiumFinishes,
          reason: reason || 'Admin recorded Top-3 finish (Podium)',
        },
      });
    });

    return await this.getPlayerStatsSummary(userId);
  }

  /**
   * Atomically increments player Verified Kills count (+N) with mandatory audit trail.
   * Concurrency-safe: uses Prisma atomic increment { verifiedKills: { increment: killsToAdd } }.
   */
  static async addVerifiedKills(params: {
    userId: string;
    killsToAdd: number;
    adminUserId: string;
    reason?: string;
  }): Promise<UserPlayerStatsSummary> {
    const { userId, killsToAdd, adminUserId, reason } = params;

    if (!Number.isInteger(killsToAdd) || killsToAdd < 0) {
      throw new Error('Kills to add must be a valid non-negative integer.');
    }

    if (killsToAdd === 0) {
      return await this.getPlayerStatsSummary(userId);
    }

    await prisma.$transaction(async (tx) => {
      const currentStats = await this.getOrCreatePlayerStats(userId, tx);
      const previousValue = currentStats.verifiedKills;

      const updated = await tx.playerStats.update({
        where: { userId },
        data: {
          verifiedKills: { increment: killsToAdd },
        },
      });

      await AdminAuditService.record({
        action: 'PLAYER_STAT_UPDATED',
        actorId: adminUserId,
        entityType: 'PLAYER_STATS',
        entityId: userId,
        details: {
          stat: 'verifiedKills',
          previousValue,
          increment: killsToAdd,
          newValue: updated.verifiedKills,
          reason: reason || `Admin added ${killsToAdd} verified kills`,
        },
      });
    });

    return await this.getPlayerStatsSummary(userId);
  }
}
