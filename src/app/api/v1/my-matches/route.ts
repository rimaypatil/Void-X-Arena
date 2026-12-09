import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { prisma } from '@/lib/db/prisma';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { RoomCredentialsPolicy } from '@/lib/security/roomPolicy';
import { syncMatchLifecycles } from '@/lib/matches/matchLifecycle';
import { parseIstScheduleToDate } from '@/lib/time/ist';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    await syncMatchLifecycles();
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    const { searchParams } = new URL(request.url);
    const filterStatus = searchParams.get('status'); // Optional: 'UPCOMING' | 'ONGOING' | 'RESULTED'

    // Fetch user's confirmed joinings
    const joinings = await prisma.joining.findMany({
      where: {
        userId: authUser.userId,
        status: 'CONFIRMED',
      },
      include: {
        slot: {
          select: {
            slotNumber: true,
            teamNumber: true,
            position: true,
          },
        },
        match: true,
        resultPlayers: {
          select: {
            rank: true,
            kills: true,
            totalPrizeAmount: true,
            isWinner: true,
          },
          take: 1,
        },
      },
      orderBy: {
        match: { matchDate: 'asc' },
      },
    });

    const userRecord = await prisma.user.findUnique({
      where: { id: authUser.userId },
      select: { status: true },
    });
    const userStanding = userRecord?.status || 'ACTIVE';

    // Map matches and dynamically check room credentials per match based on authoritative policy
    const matchesMapped = joinings.map((j) => {
      const match = j.match;
      const roomCheck = RoomCredentialsPolicy.checkEligibility({
        joiningStatus: 'CONFIRMED',
        userStatus: userStanding,
        matchStatus: match.status,
        matchStartTime: parseIstScheduleToDate(match.matchDate, match.matchTime),
      });

      const sanitizedMatch = RoomCredentialsPolicy.sanitizeMatchPublic(match);

      return {
        joiningId: j.id,
        joiningStatus: j.status,
        teamNumber: j.slot?.teamNumber ?? 1,
        slotNumber: j.slot?.slotNumber ?? 1,
        position: j.slot?.position ?? 1,
        teamName: j.teamName || null,
        inGameName: j.inGameName,
        inGameId: j.inGameId,
        match: {
          ...sanitizedMatch,
          bannerImage: match.bannerImage,
          category: match.category,
          teamType: match.teamType,
          totalSlots: match.totalSlots,
          filledSlots: match.filledSlots,
          status: match.status,
          entryFee: Number(match.entryFee),
          prizeAmount: Number(match.prizeAmount),
          perKillPrize: match.perKillPrize ? Number(match.perKillPrize) : null,
        },
        roomAccess: {
          isUnlocked: roomCheck.isEligible && Boolean(match.roomId && match.roomPassword),
          credentials:
            roomCheck.isEligible && match.roomId && match.roomPassword
              ? { roomId: match.roomId, roomPassword: match.roomPassword }
              : null,
          countdownSeconds: roomCheck.countdownSeconds,
          reason: roomCheck.reason,
        },
        resultSummary: j.resultPlayers?.[0]
          ? {
              rank: j.resultPlayers[0].rank,
              kills: j.resultPlayers[0].kills,
              totalPrizeAmount: Number(j.resultPlayers[0].totalPrizeAmount),
              isWinner: j.resultPlayers[0].isWinner,
            }
          : null,
      };
    });

    // Categorize by dynamic match status
    const upcoming = matchesMapped.filter((m) => (m.match as any).status === 'UPCOMING');
    const ongoing = matchesMapped.filter((m) => (m.match as any).status === 'ONGOING');
    const resulted = matchesMapped.filter((m) => (m.match as any).status === 'RESULTED');

    const payload =
      filterStatus === 'UPCOMING'
        ? { matches: upcoming, count: upcoming.length }
        : filterStatus === 'ONGOING'
        ? { matches: ongoing, count: ongoing.length }
        : filterStatus === 'RESULTED'
        ? { matches: resulted, count: resulted.length }
        : {
            totalConfirmed: matchesMapped.length,
            upcoming,
            ongoing,
            resulted,
          };

    const response = Api.success(payload);
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return response;
  } catch (error: any) {
    return Api.serverError('Failed to fetch My Matches', error.message);
  }
}
