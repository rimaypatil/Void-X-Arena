export interface CharacterAvatar {
  id: string;
  name: string;
  category: 'UNLOCKED' | 'LOCKED';
  gender: 'male' | 'female';
  isLocked: boolean;
  badge?: string;
  imageUrl: string;
  description: string;
}

export const AVATARS_CONFIG: CharacterAvatar[] = [
  // 6 UNLOCKED CHARACTERS (3 Male + 3 Female)
  {
    id: 'male_01',
    name: 'Viper',
    category: 'UNLOCKED',
    gender: 'male',
    isLocked: false,
    badge: 'CONTESTANT',
    imageUrl: '/assets/images/avatars/male_01.svg',
    description: 'Tactical Recon Specialist with high-mobility combat gear.',
  },
  {
    id: 'male_02',
    name: 'Apex',
    category: 'UNLOCKED',
    gender: 'male',
    isLocked: false,
    badge: 'APEX',
    imageUrl: '/assets/images/avatars/male_02.svg',
    description: 'Futuristic Visor Operative specializing in precision headshots.',
  },
  {
    id: 'male_03',
    name: 'Ghost',
    category: 'UNLOCKED',
    gender: 'male',
    isLocked: false,
    badge: 'STEALTH',
    imageUrl: '/assets/images/avatars/male_03.svg',
    description: 'Neon Ninja Assassin operating silently in Free Fire custom matches.',
  },
  {
    id: 'female_01',
    name: 'Nova',
    category: 'UNLOCKED',
    gender: 'female',
    isLocked: false,
    badge: 'CYBER',
    imageUrl: '/assets/images/avatars/female_01.svg',
    description: 'Cyber Tactical Commando with advanced shield mechanics.',
  },
  {
    id: 'female_02',
    name: 'Valkyrie',
    category: 'UNLOCKED',
    gender: 'female',
    isLocked: false,
    badge: 'CHAMPION',
    imageUrl: '/assets/images/avatars/female_02.svg',
    description: 'Battle Royale Champion commanding Clash Squad battlefields.',
  },
  {
    id: 'female_03',
    name: 'Shadow',
    category: 'UNLOCKED',
    gender: 'female',
    isLocked: false,
    badge: 'STRIKER',
    imageUrl: '/assets/images/avatars/female_03.svg',
    description: 'Stealth Striker engineered for close-quarters submachine dominance.',
  },

  // 6 LOCKED CHARACTERS (3 Elite Male + 3 Elite Female)
  {
    id: 'elite_male_01',
    name: 'Cyber Lord',
    category: 'LOCKED',
    gender: 'male',
    isLocked: true,
    badge: 'ELITE 🔒',
    imageUrl: '/assets/images/avatars/elite_male_01.svg',
    description: 'Elite Grandmaster Mech Commander. Unlocks in future Ranked Tournaments.',
  },
  {
    id: 'elite_male_02',
    name: 'Phantom',
    category: 'LOCKED',
    gender: 'male',
    isLocked: true,
    badge: 'ELITE 🔒',
    imageUrl: '/assets/images/avatars/elite_male_02.svg',
    description: 'Elite Shadow Sovereign. Unlocks in future Tournament Seasons.',
  },
  {
    id: 'elite_male_03',
    name: 'Overlord',
    category: 'LOCKED',
    gender: 'male',
    isLocked: true,
    badge: 'ELITE 🔒',
    imageUrl: '/assets/images/avatars/elite_male_03.svg',
    description: 'Elite Battle Arena Warlord. Unlocks via Void Pass Tier rewards.',
  },
  {
    id: 'elite_female_01',
    name: 'Cyber Queen',
    category: 'LOCKED',
    gender: 'female',
    isLocked: true,
    badge: 'ELITE 🔒',
    imageUrl: '/assets/images/avatars/elite_female_01.svg',
    description: 'Elite Cybernetic Empress. Unlocks in future Ranked Seasons.',
  },
  {
    id: 'elite_female_02',
    name: 'Valkyrie Prime',
    category: 'LOCKED',
    gender: 'female',
    isLocked: true,
    badge: 'ELITE 🔒',
    imageUrl: '/assets/images/avatars/elite_female_02.svg',
    description: 'Elite High-Rank Esports Commander. Unlocks in future Pro Tournaments.',
  },
  {
    id: 'elite_female_03',
    name: 'Empress',
    category: 'LOCKED',
    gender: 'female',
    isLocked: true,
    badge: 'ELITE 🔒',
    imageUrl: '/assets/images/avatars/elite_female_03.svg',
    description: 'Elite Void Monarch. Unlocks via Pro League Championships.',
  },
];

export const DEFAULT_AVATAR = AVATARS_CONFIG[0]; // male_01 Viper

/**
 * Authoritative central avatar resolver.
 * Resolves avatarId -> CharacterAvatar asset object.
 */
export function getAvatarById(avatarId?: string | null): CharacterAvatar {
  if (!avatarId) return DEFAULT_AVATAR;

  // Direct match by ID
  const match = AVATARS_CONFIG.find((a) => a.id === avatarId);
  if (match) return match;

  // If avatarId is an old legacy URL or custom string, fallback safely to default
  return DEFAULT_AVATAR;
}

/**
 * Checks if a given avatarId is currently locked.
 */
export function isAvatarLocked(avatarId?: string | null): boolean {
  if (!avatarId) return false;
  const avatar = AVATARS_CONFIG.find((a) => a.id === avatarId);
  return avatar ? avatar.isLocked : false;
}
