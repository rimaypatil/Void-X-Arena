export const SITE_CONFIG = {
  name: 'Void X Arena',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'Void.arenax@gmail.com', // <-- Replace with your real support email
  telegramUrl: process.env.NEXT_PUBLIC_TELEGRAM_URL || 't.me/Voidxarena', // <-- Replace with your real Telegram link
  discordUrl: process.env.NEXT_PUBLIC_DISCORD_URL || 'https://discord.com/invite/5W4r9ZTSm', // <-- Replace with your real Discord invite link
} as const;

export const TELEGRAM_URL = SITE_CONFIG.telegramUrl;

export const siteConfig = {
  name: 'VOID X ARENA',
  shortName: 'VOID X',
  tagline: 'ENTER THE ARENA. COMPETE. DOMINATE. EARN.',
  description: 'The premier competitive esports tournament platform for Free Fire solo, duo, and squad champions. Join verified daily custom rooms, clash squads, and high-stakes battle royale fixtures with instant automated room credentials.',
  url: 'https://voidxarena.gg',
  ogImage: '/assets/images/gaming-retro-bg.jpg',
  navItems: [
    { label: 'Home', href: '#hero' },
    { label: 'Free Fire', href: '#free-fire' },
    { label: 'Game Modes', href: '#game-modes' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Why Void X', href: '#why-us' },
    { label: 'Get App', href: '#get-app' },
    { label: 'FAQ', href: '#faq' },
    { label: 'Contact', href: '#contact' },
  ],
  downloadUrls: {
    android: '/api/v1/app/download',
    ios: '#',
    webArena: '#free-fire',
  },
  socialLinks: {
    telegram: SITE_CONFIG.telegramUrl,
    discord: SITE_CONFIG.discordUrl,
  },
  support: {
    email: SITE_CONFIG.supportEmail,
    responseTime: '< 15 mins during active matches',
  },
  stats: {
    activePlayers: 54200,
    tournamentsHosted: 14850,
    prizeDistributed: 2850000, // INR
    onTimeRate: 99.8, // percentage
  },
} as const;
