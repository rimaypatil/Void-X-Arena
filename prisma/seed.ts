import { PrismaClient, Role, TeamType, MatchStatus, SlotStatus, JoiningStatus } from '@prisma/client';
import { PasswordService } from '../src/lib/auth/password';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding VOID X ARENA PostgreSQL database...');

  // 1. System Settings
  await prisma.appSetting.upsert({
    where: { key: 'system_status' },
    update: {},
    create: {
      key: 'system_status',
      value: {
        maintenanceMode: false,
        maintenanceTitle: 'Void X Arena Maintenance',
        maintenanceMessage: 'The arena is currently undergoing scheduled infrastructure upgrades. Matches will resume shortly.',
        minAppVersion: '1.0.0',
        latestAppVersion: '1.0.0',
        forceUpdate: false,
        apkDownloadUrl: 'https://voidxarena.gg/downloads/voidxarena-v1.0.apk',
      },
      description: 'Global mobile client versioning and maintenance control',
    },
  });

  // 2. Admin & User Accounts
  const adminPasswordHash = await PasswordService.hash('Admin@VoidX2026');
  const userPasswordHash = await PasswordService.hash('Player@VoidX2026');

  const admin = await prisma.user.upsert({
    where: { email: 'admin@voidxarena.gg' },
    update: {},
    create: {
      email: 'admin@voidxarena.gg',
      username: 'VX_SystemAdmin',
      fullName: 'Void X Lead Marshal',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      gameUid: '990011223',
      gameName: 'VX_ADMIN_OFFICIAL',
      wallet: {
        create: {
          balance: 50000.0,
          depositBalance: 50000.0,
        },
      },
    },
  });

  if (process.env.SEED_DEMO_DATA !== 'true') {
    console.log('Demo match/player seeding is disabled (set SEED_DEMO_DATA=true to enable).');
    return;
  }

  const player1 = await prisma.user.upsert({
    where: { email: 'player1@vxa.gg' },
    update: {},
    create: {
      email: 'player1@vxa.gg',
      username: 'VX_ViperStrike',
      fullName: 'Aarav Sharma',
      passwordHash: userPasswordHash,
      role: Role.USER,
      gameUid: '749201844',
      gameName: 'VIPER_44',
      wallet: {
        create: {
          balance: 1450.0,
          winningBalance: 1200.0,
          depositBalance: 250.0,
        },
      },
    },
  });

  const player2 = await prisma.user.upsert({
    where: { email: 'player2@vxa.gg' },
    update: {},
    create: {
      email: 'player2@vxa.gg',
      username: 'KronoX_99',
      fullName: 'Rohan Verma',
      passwordHash: userPasswordHash,
      role: Role.USER,
      gameUid: '839102844',
      gameName: 'KronoX_God',
      wallet: {
        create: {
          balance: 850.0,
          winningBalance: 600.0,
          depositBalance: 250.0,
        },
      },
    },
  });

  // 3. Matches
  const now = new Date();
  const today1930 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 19, 30, 0);
  const today2030 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20, 30, 0);
  const today2130 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21, 30, 0);

  // Match 1: Upcoming Battle Royale
  const match1 = await prisma.match.upsert({
    where: { contestId: 'VXA-FF-001' },
    update: {},
    create: {
      contestId: 'VXA-FF-001',
      title: 'Free Fire Bermuda Squad Bloodbath',
      category: 'BR_PER_KILL',
      bannerImage: '/assets/images/freefire/battle-royale.jpg',
      gameMode: 'BATTLE_ROYALE_SQUAD',
      teamType: TeamType.SQUAD,
      map: 'Bermuda',
      status: MatchStatus.UPCOMING,
      matchDate: today1930,
      matchTime: '07:30 PM IST',
      registrationStart: new Date(Date.now() - 3600 * 1000 * 4),
      registrationEnd: today1930,
      entryFee: 30.0,
      prizeAmount: 2500.0,
      perKillPrize: 25.0,
      totalSlots: 48,
      filledSlots: 1,
      version: 'Mobile Only',
      roomId: '984210',
      roomPassword: '7788',
      roomCredentialsPublishedAt: new Date(today1930.getTime() - 15 * 60 * 1000),
      prizeDistribution: [
        { rank: '1st Place (Booyah)', amount: '₹1,000' },
        { rank: '2nd Place', amount: '₹500' },
        { rank: '3rd Place', amount: '₹250' },
        { rank: 'Per Kill Bounty', amount: '₹25 per kill' },
      ],
      rules: {
        create: [
          { ruleText: 'Mobile devices strictly only. Emulators will be instantly disqualified.', displayOrder: 1 },
          { ruleText: 'Room credentials unlock automatically inside the Void X Arena app 15 mins before drop.', displayOrder: 2 },
          { ruleText: 'All squad members must use verified in-game IDs submitted during registration.', displayOrder: 3 },
          { ruleText: 'Strict zero-tolerance anti-cheat policy with referee match logging.', displayOrder: 4 },
        ],
      },
    },
  });

  // Create slots for Match 1
  for (let s = 1; s <= 48; s++) {
    const teamNum = Math.ceil(s / 4);
    const pos = ((s - 1) % 4) + 1;
    await prisma.slot.upsert({
      where: {
        matchId_slotNumber: {
          matchId: match1.id,
          slotNumber: s,
        },
      },
      update: {},
      create: {
        matchId: match1.id,
        slotNumber: s,
        teamNumber: teamNum,
        position: pos,
        status: s === 1 ? SlotStatus.OCCUPIED : SlotStatus.AVAILABLE,
        reservedByUserId: s === 1 ? player1.id : null,
      },
    });
  }

  // Confirm slot 1 joining for player 1
  const slot1 = await prisma.slot.findUnique({
    where: {
      matchId_slotNumber: {
        matchId: match1.id,
        slotNumber: 1,
      },
    },
  });

  if (slot1) {
    await prisma.joining.upsert({
      where: { id: `joining-seed-001` },
      update: {},
      create: {
        id: `joining-seed-001`,
        matchId: match1.id,
        userId: player1.id,
        slotId: slot1.id,
        teamNumber: 1,
        inGameName: player1.gameName || 'VIPER_44',
        inGameId: player1.gameUid || '749201844',
        status: JoiningStatus.CONFIRMED,
        amountPaid: 30.0,
      },
    });
  }

  // Match 2: Clash Squad 4v4
  const match2 = await prisma.match.upsert({
    where: { contestId: 'VXA-FF-002' },
    update: {},
    create: {
      contestId: 'VXA-FF-002',
      title: 'Clash Squad 4v4 Strike Knockout',
      category: 'CS_4V4',
      bannerImage: '/assets/images/freefire/clash-squad.jpg',
      gameMode: 'CLASH_SQUAD_4V4',
      teamType: TeamType.SQUAD,
      map: 'Clock Tower / Factory',
      status: MatchStatus.UPCOMING,
      matchDate: today2030,
      matchTime: '08:30 PM IST',
      registrationStart: new Date(Date.now() - 3600 * 1000 * 4),
      registrationEnd: today2030,
      entryFee: 50.0,
      prizeAmount: 1200.0,
      totalSlots: 16,
      filledSlots: 0,
      version: 'Mobile Only',
      prizeDistribution: [
        { rank: 'Winner Team', amount: '₹900' },
        { rank: 'Runner-up Team', amount: '₹300' },
      ],
      rules: {
        create: [
          { ruleText: 'Default Gun Attributes OFF, Character Skills Allowed.', displayOrder: 1 },
          { ruleText: 'Limited Ammo: YES, Fall Damage: YES, Gun Properties: OFF.', displayOrder: 2 },
          { ruleText: 'Screenshots of the final MVP & score screen must be submitted post-match.', displayOrder: 3 },
        ],
      },
    },
  });

  for (let s = 1; s <= 16; s++) {
    const teamNum = Math.ceil(s / 4);
    const pos = ((s - 1) % 4) + 1;
    await prisma.slot.upsert({
      where: {
        matchId_slotNumber: {
          matchId: match2.id,
          slotNumber: s,
        },
      },
      update: {},
      create: {
        matchId: match2.id,
        slotNumber: s,
        teamNumber: teamNum,
        position: pos,
        status: SlotStatus.AVAILABLE,
      },
    });
  }

  // Match 3: BR Solo Tournament (VXA-FF-348119)
  const today2200 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 22, 0, 0);
  const match3 = await prisma.match.upsert({
    where: { contestId: 'VXA-FF-348119' },
    update: {},
    create: {
      contestId: 'VXA-FF-348119',
      title: 'Free Fire Bermuda BR Solo Arena #348119',
      category: 'BR_SOLO',
      bannerImage: '/assets/images/freefire/battle-royale.jpg',
      gameMode: 'BATTLE_ROYALE_SOLO',
      teamType: TeamType.SOLO,
      map: 'Bermuda',
      status: MatchStatus.UPCOMING,
      matchDate: today2200,
      matchTime: '10:00 PM IST',
      registrationStart: new Date(Date.now() - 3600 * 1000 * 4),
      registrationEnd: today2200,
      entryFee: 20.0,
      prizeAmount: 1000.0,
      perKillPrize: 10.0,
      totalSlots: 48,
      filledSlots: 0,
      version: 'Mobile Only',
      roomId: '984119',
      roomPassword: 'VX88',
      roomCredentialsPublishedAt: new Date(today2200.getTime() - 15 * 60 * 1000),
      prizeDistribution: [
        { rank: '1st Place (Booyah)', amount: '₹500' },
        { rank: '2nd Place', amount: '₹250' },
        { rank: '3rd Place', amount: '₹150' },
        { rank: '4th - 5th Place', amount: '₹50' },
        { rank: 'Per Kill Bounty', amount: '₹10 per kill' },
      ],
      rules: {
        create: [
          { ruleText: 'Mobile devices strictly only. Emulators will be instantly disqualified.', displayOrder: 1 },
          { ruleText: 'Room credentials unlock automatically inside the Void X Arena app 15 mins before match start.', displayOrder: 2 },
          { ruleText: 'Single player solo format. Teaming up with opponents is strictly prohibited.', displayOrder: 3 },
          { ruleText: 'Fair Play anti-cheat system enforced with mandatory referee match logging.', displayOrder: 4 },
        ],
      },
    },
  });

  for (let s = 1; s <= 48; s++) {
    await prisma.slot.upsert({
      where: {
        matchId_slotNumber: {
          matchId: match3.id,
          slotNumber: s,
        },
      },
      update: {},
      create: {
        matchId: match3.id,
        slotNumber: s,
        teamNumber: s,
        position: 1,
        status: SlotStatus.AVAILABLE,
      },
    });
  }

  // 5. Banners (5 Admin-Controlled Banners)
  const defaultBanners = [
    {
      id: 'banner-001',
      title: 'Free Fire Daily Cups',
      subtitle: 'Automated custom rooms, instant slot locking, and verified payouts.',
      badge: 'SEASON 1 REGISTRATION',
      ctaText: 'Enter Arena',
      imageUrl: '/assets/images/freefire/esports.jpg',
      linkUrl: '/arena',
      displayOrder: 1,
      isActive: true,
    },
    {
      id: 'banner-002',
      title: 'Weekend Clash Squad 4v4 Tournament',
      subtitle: 'Fast-paced elimination rounds with instant prize pool distribution.',
      badge: 'HIGH STAKES LOBBY',
      ctaText: 'View Matches',
      imageUrl: '/assets/images/freefire/clash-squad.jpg',
      linkUrl: '/arena',
      displayOrder: 2,
      isActive: true,
    },
    {
      id: 'banner-003',
      title: 'Battle Royale Bermuda Showdown',
      subtitle: '50-contender survival arena. Secure high placement & per-kill rewards.',
      badge: 'SOLO & SQUAD',
      ctaText: 'Join Tournament',
      imageUrl: '/assets/images/freefire/battle-royale.jpg',
      linkUrl: '/arena',
      displayOrder: 3,
      isActive: true,
    },
    {
      id: 'banner-004',
      title: 'Verified Automated Wallet Payouts',
      subtitle: 'Transparent skill rewards deposited directly to your wallet balance after match settlement.',
      badge: 'VERIFIED LEDGER',
      ctaText: 'Check Wallet',
      imageUrl: '/assets/images/arena/hero-arena-banner.jpg',
      linkUrl: '/arena/wallet',
      displayOrder: 4,
      isActive: true,
    },
    {
      id: 'banner-005',
      title: 'Live Tournament Results & Leaderboards',
      subtitle: 'Real-time match scoring, kill logs, and official standings.',
      badge: 'LEADERBOARD LIVE',
      ctaText: 'View Standings',
      imageUrl: '/assets/images/gaming-retro-bg.jpg',
      linkUrl: '/arena/results',
      displayOrder: 5,
      isActive: true,
    },
  ];

  for (const b of defaultBanners) {
    await prisma.banner.upsert({
      where: { id: b.id },
      update: {
        title: b.title,
        subtitle: b.subtitle,
        badge: b.badge,
        ctaText: b.ctaText,
        imageUrl: b.imageUrl,
        linkUrl: b.linkUrl,
        displayOrder: b.displayOrder,
        isActive: b.isActive,
      },
      create: b,
    });
  }

  // 6. Welcome Notification
  await prisma.notification.create({
    data: {
      userId: player1.id,
      title: 'Welcome to VOID X ARENA',
      message: 'Your contender account is verified. Register for daily Free Fire custom rooms and compete for rewards.',
      type: 'ANNOUNCEMENT',
    },
  });

  console.log('PostgreSQL database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
