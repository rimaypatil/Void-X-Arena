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
            status: true,
            matchDate: true,
            matchTime: true,
            map: true,
            totalSlots: true,
            filledSlots: true,
          },
        }),
      { operationName: 'api.matches[id].entries.match', isIdempotent: true }
    );

    if (!match) {
      const res = Api.notFound('Match fixture not found.');
      applyCorsHeaders(res.headers, origin);
      return res;
    }

    const joinings = await withDbRetry(
      () =>
        prisma.joining.findMany({
          where: {
            matchId,
            status: JoiningStatus.CONFIRMED,
          },
          select: {
            id: true,
            userId: true,
            teamNumber: true,
            teamName: true,
            teamRoster: true,
            inGameName: true,
            createdAt: true,
            slot: {
              select: {
                slotNumber: true,
                teamNumber: true,
                position: true,
              },
            },
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
          orderBy: {
            slot: {
              slotNumber: 'asc',
            },
          },
        }),
      { operationName: 'api.matches[id].entries.list', isIdempotent: true }
    );

    const entries = joinings.map((j) => ({
      joiningId: j.id,
      slotNumber: j.slot?.slotNumber ?? 1,
      teamNumber: j.slot?.teamNumber ?? j.teamNumber ?? 1,
      position: j.slot?.position ?? 1,
      teamName: j.teamName || null,
      teamRoster: Array.isArray(j.teamRoster) ? j.teamRoster : [],
      inGameName: j.inGameName,
      username: j.user?.username || 'Player',
      isCurrentUser: authUser ? j.userId === authUser.userId : false,
      joinedAt: j.createdAt.toISOString(),
    }));

    const confirmedCount = entries.length;
    const remainingSlots = Math.max(0, match.totalSlots - confirmedCount);
    const currentUserEntry = entries.find((e) => e.isCurrentUser) || null;

    const response = Api.success({
      match: {
        ...match,
        filledSlots: confirmedCount,
        matchDate: match.matchDate.toISOString(),
      },
      entries,
      confirmedCount,
      remainingSlots,
      currentUserEntry,
    });
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    applyCorsHeaders(response.headers, origin);
    return response;
  } catch (error: any) {
    const response = Api.serverError('Failed to fetch match entries roster.', error?.message);
    applyCorsHeaders(response.headers, origin);
    return response;
  }
}

