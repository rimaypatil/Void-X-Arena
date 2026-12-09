import { NextRequest } from 'next/server';
import { JoiningStatus } from '@prisma/client';
import { Api } from '@/lib/api/response';
import { applyCorsHeaders, handleCorsPreflight } from '@/lib/api/cors';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma, withDbRetry } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const origin = request.headers.get('origin');

  try {
    const matchId = params.id;
    const { user: authUser } = await AuthMiddleware.authenticate(request);

    const match = await withDbRetry(
      () =>
        prisma.match.findUnique({
          where: { id: matchId },
          select: {
            id: true,
            contestId: true,
            title: true,
            category: true,
            teamType: true,
            gameMode: true,
            map: true,
            bannerImage: true,
            status: true,
            matchDate: true,
            matchTime: true,
            prizeAmount: true,
            perKillPrize: true,
            totalSlots: true,
            result: {
              include: {
                players: {
                  orderBy: [{ rank: 'asc' }, { kills: 'desc' }],
                  include: {
                    user: { select: { id: true, username: true } },
                    joining: {
                      select: {
                        id: true,
                        teamName: true,
                        slot: { select: { slotNumber: true } },
                      },
                    },
                  },
                },
              },
            },
            joinings: {
              where: { status: JoiningStatus.CONFIRMED },
              include: {
                user: { select: { id: true, username: true } },
                slot: { select: { slotNumber: true } },
              },
              orderBy: { slot: { slotNumber: 'asc' } },
            },
          },
        }),
      { operationName: 'api.results[id].GET', isIdempotent: true }
    );

    if (!match) {
      const res = Api.notFound('Match not found.');
      applyCorsHeaders(res.headers, origin);
      return res;
    }

    const rankedPlayers = match.result?.players || [];
    const rankedJoiningIds = new Set<string>();
    const rankedUserIds = new Set<string>();

    const standings: Array<{
      id: string;
      rank: number | null;
      inGameName: string;
      teamName: string | null;
      username: string;
      slotNumber: number | null;
      kills: number;
      prizeAmount: number;
      killPrizeAmount: number;
      totalPrizeAmount: number;
      isWinner: boolean;
      isCurrentUser: boolean;
      unranked: boolean;
    }> = [];

    for (const p of rankedPlayers) {
      if (p.joiningId) rankedJoiningIds.add(p.joiningId);
      if (p.userId) rankedUserIds.add(p.userId);

      standings.push({
        id: p.id,
        rank: p.rank,
        inGameName: p.inGameName,
        teamName: p.joining?.teamName || null,
        username: p.user?.username || 'Player',
        slotNumber: p.joining?.slot?.slotNumber ?? null,
        kills: p.kills,
        prizeAmount: Number(p.prizeAmount),
        killPrizeAmount: Number(p.killPrizeAmount),
        totalPrizeAmount: Number(p.totalPrizeAmount),
        isWinner: p.isWinner || p.rank === 1,
        isCurrentUser: Boolean(authUser && p.userId === authUser.userId),
        unranked: false,
      });
    }

    // Include any confirmed participants without a ResultPlayer row at the bottom
    for (const j of match.joinings) {
      if (rankedJoiningIds.has(j.id)) continue;
      if (j.userId && rankedUserIds.has(j.userId)) continue;

      standings.push({
        id: `joining-${j.id}`,
        rank: null,
        inGameName: j.inGameName,
        teamName: j.teamName || null,
        username: j.user?.username || 'Player',
        slotNumber: j.slot?.slotNumber ?? null,
        kills: 0,
        prizeAmount: 0,
        killPrizeAmount: 0,
        totalPrizeAmount: 0,
        isWinner: false,
        isCurrentUser: Boolean(authUser && j.userId === authUser.userId),
        unranked: true,
      });
    }

    const currentUserStanding = standings.find((s) => s.isCurrentUser) || null;

    const response = Api.success({
      match: {
        id: match.id,
        contestId: match.contestId,
        title: match.title,
        category: match.category,
        teamType: match.teamType,
        gameMode: match.gameMode,
        map: match.map,
        bannerImage: match.bannerImage,
        status: match.status,
        matchDate: match.matchDate.toISOString(),
        matchTime: match.matchTime,
        prizeAmount: Number(match.prizeAmount),
        perKillPrize: match.perKillPrize ? Number(match.perKillPrize) : null,
        totalSlots: match.totalSlots,
        publishedAt: match.result?.publishedAt?.toISOString() || null,
      },
      standings,
      currentUserStanding,
    });
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    applyCorsHeaders(response.headers, origin);
    return response;
  } catch (error: any) {
    const res = Api.serverError('Failed to fetch match scoreboard.', error?.message);
    applyCorsHeaders(res.headers, origin);
    return res;
  }
}

