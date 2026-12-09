import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { applyCorsHeaders, handleCorsPreflight } from '@/lib/api/cors';
import { prisma, withDbRetry } from '@/lib/db/prisma';
import { RoomCredentialsPolicy } from '@/lib/security/roomPolicy';
import { normalizeCategoryId } from '@/lib/tournament/categories';
import { syncMatchLifecycles } from '@/lib/matches/matchLifecycle';

export const dynamic = 'force-dynamic';

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function GET(request: NextRequest) {
  const origin = request.headers.get('origin');
  try {
    await syncMatchLifecycles();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const gameMode = searchParams.get('gameMode');
    const category = searchParams.get('category');

    const where: any = {};
    if (status) {
      if (status === 'COMPLETED') {
        where.status = 'RESULTED';
      } else {
        where.status = status;
      }
    }
    if (gameMode) {
      where.gameMode = gameMode;
    }
    if (category) {
      const normalizedCategory = normalizeCategoryId(category);
      // 'ALL_ARENAS' is an aggregate view and includes all tournament categories.
      // Any specific category requires exact matching against the persisted category.
      if (normalizedCategory !== 'ALL_ARENAS') {
        where.category = normalizedCategory;
      }
    }

    const matches = await withDbRetry(
      () =>
        prisma.match.findMany({
          where,
          include: {
            rules: {
              where: { isActive: true },
              orderBy: { displayOrder: 'asc' },
              select: {
                id: true,
                ruleText: true,
                displayOrder: true,
              },
            },
            _count: {
              select: {
                slots: true,
                joinings: { where: { status: 'CONFIRMED' } },
              },
            },
            result: {
              select: {
                id: true,
                status: true,
                publishedAt: true,
                summary: true,
                players: {
                  orderBy: { rank: 'asc' },
                  select: {
                    id: true,
                    rank: true,
                    inGameName: true,
                    kills: true,
                    prizeAmount: true,
                    killPrizeAmount: true,
                    totalPrizeAmount: true,
                    isWinner: true,
                  },
                },
              },
            },
          },
          orderBy: { matchDate: 'desc' },
        }),
      { operationName: 'api.matches.GET', isIdempotent: true }
    );

    // Hard authoritative security policy: Public match listings NEVER contain room credentials
    const sanitizedMatches = matches.map((m) => {
      const sanitized = RoomCredentialsPolicy.sanitizeMatchPublic(m);
      return {
        ...sanitized,
        filledSlots: m._count?.joinings ?? m.filledSlots,
        category: m.category || 'ALL_ARENAS',
        entryFee: Number(m.entryFee),
        prizeAmount: Number(m.prizeAmount),
        perKillPrize: m.perKillPrize ? Number(m.perKillPrize) : null,
      };
    });

    const response = Api.success(sanitizedMatches);
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    applyCorsHeaders(response.headers, origin);
    return response;
  } catch (error: any) {
    const response = Api.serverError('Failed to fetch matches', error.message);
    applyCorsHeaders(response.headers, origin);
    return response;
  }
}
