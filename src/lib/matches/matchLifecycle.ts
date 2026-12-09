import { MatchStatus } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { getAuthoritativeMatchStartMs } from '@/lib/time/ist';

/**
 * Automatically transitions any UPCOMING match whose authoritative IST start timestamp
 * has been reached or passed into ONGOING status.
 */
export async function syncMatchLifecycles(): Promise<number> {
  const nowMs = Date.now();
  const upcomingMatches = await prisma.match.findMany({
    where: { status: MatchStatus.UPCOMING },
    select: {
      id: true,
      matchDate: true,
      matchTime: true,
    },
  });

  const dueIds = upcomingMatches
    .filter((m) => getAuthoritativeMatchStartMs(m) <= nowMs)
    .map((m) => m.id);

  if (dueIds.length === 0) {
    return 0;
  }

  const res = await prisma.match.updateMany({
    where: {
      id: { in: dueIds },
      status: MatchStatus.UPCOMING,
    },
    data: {
      status: MatchStatus.ONGOING,
    },
  });

  return res.count;
}

