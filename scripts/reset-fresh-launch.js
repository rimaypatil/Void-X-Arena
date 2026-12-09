const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

// Load .env if DATABASE_URL is not already present in process.env
if (!process.env.DATABASE_URL) {
  const envPath = path.resolve(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const prisma = new PrismaClient();

// Matches src/lib/auth/password.ts (PasswordService.hash)
function hashPassword(password) {
  const iterations = 100000;
  const keyLen = 64;
  const digest = 'sha512';
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.pbkdf2Sync(password, salt, iterations, keyLen, digest);
  return `pbkdf2$${iterations}$${salt}$${derivedKey.toString('hex')}`;
}

async function getSnapshotCounts() {
  const [
    users,
    playerStats,
    refreshTokens,
    matches,
    matchRules,
    slots,
    joinings,
    payments,
    refunds,
    wallets,
    nonZeroWallets,
    walletTransactions,
    matchResults,
    resultPlayers,
    withdrawalRequests,
    notifications,
    announcements,
    supportTickets,
    auditLogs,
    banners,
    bannerAssets,
    appSettings,
    gamesSetting,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.playerStats.count(),
    prisma.refreshToken.count(),
    prisma.match.count(),
    prisma.matchRule.count(),
    prisma.slot.count(),
    prisma.joining.count(),
    prisma.payment.count(),
    prisma.refund.count(),
    prisma.wallet.count(),
    prisma.wallet.count({
      where: {
        OR: [
          { balance: { not: 0 } },
          { depositBalance: { not: 0 } },
          { winningBalance: { not: 0 } },
          { bonusBalance: { not: 0 } },
        ],
      },
    }),
    prisma.walletTransaction.count(),
    prisma.matchResult.count(),
    prisma.resultPlayer.count(),
    prisma.withdrawalRequest.count(),
    prisma.notification.count(),
    prisma.announcement.count(),
    prisma.supportTicket.count(),
    prisma.auditLog.count(),
    prisma.banner.count(),
    prisma.bannerAsset.count(),
    prisma.appSetting.count(),
    prisma.appSetting.findFirst({
      where: { key: { in: ['esports_games', 'games', 'arena_games'] } },
    }),
  ]);

  const preservedGameCards = Array.isArray(gamesSetting?.value) ? gamesSetting.value.length : 0;

  return {
    users,
    playerStats,
    refreshTokens,
    matches,
    matchRules,
    slots,
    joinings,
    payments,
    refunds,
    wallets,
    nonZeroWallets,
    walletTransactions,
    matchResults,
    resultPlayers,
    withdrawalRequests,
    notifications,
    announcements,
    supportTickets,
    auditLogs,
    banners,
    bannerAssets,
    appSettings,
    preservedGameCards,
  };
}

async function main() {
  console.log('\n=== VOID X ARENA: PRE-LAUNCH CLEAN DATABASE RESET ===\n');

  const before = await getSnapshotCounts();
  console.log('--- Row Counts BEFORE Reset ---');
  console.table(before);

  const adminPasswordHash = hashPassword('Admin@VoidX2026');

  await prisma.$transaction(
    async (tx) => {
      // Child-to-parent deletion order (strictly preserving Banner, BannerAsset, AppSetting)
      await tx.resultPlayer.deleteMany({});
      await tx.matchResult.deleteMany({});
      await tx.refund.deleteMany({});
      await tx.payment.deleteMany({});
      await tx.joining.deleteMany({});
      await tx.slot.deleteMany({});
      await tx.matchRule.deleteMany({});
      await tx.match.deleteMany({});
      await tx.withdrawalRequest.deleteMany({});
      await tx.walletTransaction.deleteMany({});
      await tx.wallet.deleteMany({});
      await tx.supportTicket.deleteMany({});
      await tx.notification.deleteMany({});
      await tx.announcement.deleteMany({});
      await tx.auditLog.deleteMany({});
      await tx.refreshToken.deleteMany({});
      await tx.playerStats.deleteMany({});
      await tx.user.deleteMany({});

      // Seed single fresh Admin account with ₹0.00 wallet
      await tx.user.create({
        data: {
          email: 'admin@voidxarena.gg',
          username: 'VX_SystemAdmin',
          fullName: 'Void X System Admin',
          passwordHash: adminPasswordHash,
          role: 'ADMIN',
          status: 'ACTIVE',
          wallet: {
            create: {
              balance: 0,
              depositBalance: 0,
              winningBalance: 0,
              bonusBalance: 0,
              currency: 'INR',
            },
          },
        },
      });
    },
    { timeout: 30000 }
  );

  const after = await getSnapshotCounts();
  const adminUser = await prisma.user.findUnique({
    where: { email: 'admin@voidxarena.gg' },
    select: { id: true, email: true, username: true, role: true, status: true },
  });

  console.log('\n--- Verification Summary AFTER Reset ---');
  console.table({
    'Users (Admin only)': `${after.users} (${adminUser?.email || 'missing'})`,
    'Matches / Slots / Joinings / Results': `${after.matches} / ${after.slots} / ${after.joinings} / ${after.matchResults + after.resultPlayers}`,
    'Wallets (non-zero) / Transactions / Payments / Withdrawals': `${after.nonZeroWallets} / ${after.walletTransactions} / ${after.payments} / ${after.withdrawalRequests}`,
    'Notifications / Announcements / Support / AuditLogs': `${after.notifications} / ${after.announcements} / ${after.supportTickets} / ${after.auditLogs}`,
    'Preserved Game Cards (AppSetting)': after.preservedGameCards,
    'Preserved Banners & Media (Banner + BannerAsset)': `${after.banners} + ${after.bannerAssets}`,
    'Preserved AppSettings (Total Keys)': after.appSettings,
  });

  console.log('\n✅ Fresh launch reset completed successfully.\n');
}

main()
  .catch((err) => {
    console.error('\n❌ Reset failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

