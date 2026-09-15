import { prisma } from '@/lib/db/prisma';
import { ResultStatus, JoiningStatus } from '@prisma/client';
import { PlayerStatsService } from '@/lib/user/playerStatsService';

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  inGameName: string;
  matchesPlayed: number;
  wins: number;
  totalKills: number;
  totalEarnings: number;
  winRate: number; // percentage
}

export interface UserStatisticsSummary {
  userId: string;
  username: string;
  gameUid?: string | null;
  gameName?: string | null;
  totalMatches: number;
  totalWins: number;
  totalKills: number;
  totalEarnings: number;
  winRate: number;
  podiums: number; // Top 3 finishes
}

export class LeaderboardService {
  /**
   * Authoritative global tournament leaderboard.
   * Dynamically aggregates strictly from published ResultPlayer records.
   */
  static async getLeaderboard(params: {
    limit?: number;
    offset?: number;
    sortBy?: 'earnings' | 'kills' | 'wins';
  } = {}): Promise<{
    entries: LeaderboardEntry[];
    totalContenders: number;
  }> {
    const { limit = 50, offset = 0, sortBy = 'earnings' } = params;

    // Fetch all published result players
    const resultPlayers = await prisma.resultPlayer.findMany({
      where: {
        matchResult: {
          status: ResultStatus.PUBLISHED,
        },
        userId: { not: null },
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            gameName: true,
          },
        },
      },
    });

    // Group by userId
    const statsByUser = new Map<
      string,
      {
        userId: string;
        username: string;
        inGameName: string;
        matchesPlayed: number;
        wins: number;
        totalKills: number;
        totalEarnings: number;
      }
    >();

    for (const rp of resultPlayers) {
      if (!rp.userId) continue;

      const existing = statsByUser.get(rp.userId) || {
        userId: rp.userId,
        username: rp.user?.username || 'Contender',
        inGameName: rp.inGameName || rp.user?.gameName || 'Contender',
        matchesPlayed: 0,
        wins: 0,
        totalKills: 0,
        totalEarnings: 0,
      };

      existing.matchesPlayed += 1;
      if (rp.isWinner || rp.rank === 1) {
        existing.wins += 1;
      }
      existing.totalKills += rp.kills;
      existing.totalEarnings = Number((existing.totalEarnings + Number(rp.totalPrizeAmount)).toFixed(2));

      statsByUser.set(rp.userId, existing);
    }

    // Convert to sorted array
    let sortedList = Array.from(statsByUser.values()).map((user) => {
      const winRate = user.matchesPlayed > 0
        ? Number(((user.wins / user.matchesPlayed) * 100).toFixed(1))
        : 0;
      return {
        ...user,
        winRate,
      };
    });

    if (sortBy === 'kills') {
      sortedList.sort((a, b) => b.totalKills - a.totalKills || b.totalEarnings - a.totalEarnings);
    } else if (sortBy === 'wins') {
      sortedList.sort((a, b) => b.wins - a.wins || b.totalEarnings - a.totalEarnings);
    } else {
      // Default: earnings
      sortedList.sort((a, b) => b.totalEarnings - a.totalEarnings || b.wins - a.wins || b.totalKills - a.totalKills);
    }

    const totalContenders = sortedList.length;
    const paginated = sortedList.slice(offset, offset + limit);

    const entries: LeaderboardEntry[] = paginated.map((item, idx) => ({
      rank: offset + idx + 1,
      userId: item.userId,
      username: item.username,
      inGameName: item.inGameName,
      matchesPlayed: item.matchesPlayed,
      wins: item.wins,
      totalKills: item.totalKills,
      totalEarnings: item.totalEarnings,
      winRate: item.winRate,
    }));

    return {
      entries,
      totalContenders,
    };
  }

  /**
   * Authoritative user statistics.
   * Delegates to PlayerStatsService for database-backed statistics.
   */
  static async getUserStatistics(userId: string): Promise<UserStatisticsSummary> {
    const summary = await PlayerStatsService.getPlayerStatsSummary(userId);

    return {
      userId: summary.userId,
      username: summary.username,
      gameUid: summary.gameUid,
      gameName: summary.gameName,
      totalMatches: summary.totalMatches,
      totalWins: summary.booyahs,
      totalKills: summary.verifiedKills,
      totalEarnings: summary.totalEarnings,
      winRate: summary.winRate,
      podiums: summary.podiumFinishes,
    };
  }

}
