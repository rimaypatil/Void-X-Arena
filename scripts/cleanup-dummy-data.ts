import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DUMMY_CONTEST_PREFIXES = ['VXA-ADV1-', 'VXA-CNC-ADV-', 'VXA-SETTLE-', 'CONTEST_'];
const DUMMY_CONTEST_EXACT = ['VXA-FF-001', 'VXA-FF-002', 'VXA-FF-003', 'VXA-FF-348119'];
const DUMMY_USER_EMAILS = ['player1@vxa.gg', 'player2@vxa.gg'];

async function cleanupDummyData() {
  console.log('=== VOID X ARENA: DUMMY & SEEDED DATA CLEANUP ===\n');

  const dummyMatches = await prisma.match.findMany({
    where: {
      OR: [
        { contestId: { in: DUMMY_CONTEST_EXACT } },
        ...DUMMY_CONTEST_PREFIXES.map((prefix) => ({
          contestId: { startsWith: prefix },
        })),
      ],
    },
    select: { id: true, contestId: true, title: true, status: true },
  });

  const dummyMatchIds = dummyMatches.map((m) => m.id);
  console.log(`Found ${dummyMatchIds.length} seeded/test matches to remove.`);

  const dummyUsers = await prisma.user.findMany({
    where: {
      email: { in: DUMMY_USER_EMAILS },
      role: 'USER',
    },
    select: { id: true, email: true, username: true },
  });
  const dummyUserIds = dummyUsers.map((u) => u.id);
  console.log(`Found ${dummyUserIds.length} seeded dummy user(s) to remove.`);

  await prisma.$transaction(async (tx) => {
    if (dummyMatchIds.length > 0) {
      const joiningsForDummyMatches = await tx.joining.findMany({
        where: { matchId: { in: dummyMatchIds } },
        select: { id: true },
      });
      const joiningIds = joiningsForDummyMatches.map((j) => j.id);

      if (joiningIds.length > 0) {
        const paymentsForDummyJoinings = await tx.payment.findMany({
          where: { joiningId: { in: joiningIds } },
          select: { id: true },
        });
        const paymentIds = paymentsForDummyJoinings.map((p) => p.id);
        if (paymentIds.length > 0) {
          await tx.refund.deleteMany({ where: { paymentId: { in: paymentIds } } });
          await tx.payment.deleteMany({ where: { id: { in: paymentIds } } });
        }
        await tx.resultPlayer.deleteMany({ where: { joiningId: { in: joiningIds } } });
        await tx.joining.deleteMany({ where: { id: { in: joiningIds } } });
      }

      await tx.matchResult.deleteMany({ where: { matchId: { in: dummyMatchIds } } });
      await tx.slot.deleteMany({ where: { matchId: { in: dummyMatchIds } } });
      await tx.matchRule.deleteMany({ where: { matchId: { in: dummyMatchIds } } });
      await tx.match.deleteMany({ where: { id: { in: dummyMatchIds } } });
    }

    if (dummyUserIds.length > 0) {
      await tx.notification.deleteMany({ where: { userId: { in: dummyUserIds } } });
      await tx.refreshToken.deleteMany({ where: { userId: { in: dummyUserIds } } });
      await tx.walletTransaction.deleteMany({ where: { userId: { in: dummyUserIds } } });
      await tx.wallet.deleteMany({ where: { userId: { in: dummyUserIds } } });
      await tx.playerStats.deleteMany({ where: { userId: { in: dummyUserIds } } });
      await tx.user.deleteMany({ where: { id: { in: dummyUserIds } } });
    }
  });

  const remainingMatches = await prisma.match.findMany({
    select: { contestId: true, title: true, status: true },
    orderBy: { createdAt: 'asc' },
  });
  const remainingUsers = await prisma.user.findMany({
    select: { email: true, username: true, role: true },
  });

  console.log(`\nRemaining real matches (${remainingMatches.length}):`);
  for (const m of remainingMatches) {
    console.log(`  - [${m.status}] ${m.contestId} | ${m.title}`);
  }
  console.log(`\nRemaining users (${remainingUsers.length}):`);
  for (const u of remainingUsers) {
    console.log(`  - [${u.role}] ${u.email} (${u.username})`);
  }
  console.log('\n✓ Cleanup completed safely.');
}

cleanupDummyData()
  .catch((err) => {
    console.error('Cleanup failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

