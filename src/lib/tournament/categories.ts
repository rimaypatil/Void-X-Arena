/**
 * Authoritative Tournament Category Definitions
 * Exact 8 categories specification for Void X Arena
 */

export type TournamentCategory =
  | 'ALL_ARENAS'
  | 'BR_SOLO'
  | 'BR_PER_KILL'
  | 'NO_AUTO_AIM'
  | 'CS_1V1'
  | 'CS_2V2'
  | 'CS_4V4'
  | 'LONE_WOLF_1V1'
  | 'LONE_WOLF_2V2';

export interface CategoryDefinition {
  id: TournamentCategory;
  name: string;
  badge: string;
  image: string;
  fallbackImage: string;
  isGlobalOnly?: boolean;
}

export const TOURNAMENT_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'ALL_ARENAS',
    name: 'ALL ARENAS',
    badge: 'ALL',
    image: '/assets/images/categories/all-arenas.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
    isGlobalOnly: true,
  },
  {
    id: 'BR_SOLO',
    name: 'BR - SOLO',
    badge: 'SOLO',
    image: '/assets/images/categories/br-solo.jpg',
    fallbackImage: '/assets/images/freefire/battle-royale.jpg',
  },
  {
    id: 'BR_PER_KILL',
    name: 'BR - PER KILL',
    badge: 'BOUNTY',
    image: '/assets/images/categories/br-perkill.jpg',
    fallbackImage: '/assets/images/freefire/battle-royale.jpg',
  },
  {
    id: 'NO_AUTO_AIM',
    name: 'NO AUTO AIM',
    badge: 'PRECISION',
    image: '/assets/images/categories/no-auto-aim.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
  },
  {
    id: 'CS_1V1',
    name: 'CS - 1V1',
    badge: '1V1',
    image: '/assets/images/categories/cs-1v1.jpg',
    fallbackImage: '/assets/images/freefire/clash-squad.jpg',
  },
  {
    id: 'CS_2V2',
    name: 'CS - 2V2',
    badge: '2V2',
    image: '/assets/images/categories/cs-2v2.jpg',
    fallbackImage: '/assets/images/freefire/clash-squad.jpg',
  },
  {
    id: 'CS_4V4',
    name: 'CS - 4V4',
    badge: '4V4',
    image: '/assets/images/categories/cs-4v4.jpg',
    fallbackImage: '/assets/images/freefire/clash-squad.jpg',
  },
  {
    id: 'LONE_WOLF_1V1',
    name: 'Lone Wolf — 1 V 1',
    badge: '1V1',
    image: '/assets/images/categories/lone-1v1.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
  },
  {
    id: 'LONE_WOLF_2V2',
    name: 'Lone Wolf — 2 V 2',
    badge: '2V2',
    image: '/assets/images/categories/lone-2v2.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
  },
];

export const ASSIGNABLE_TOURNAMENT_CATEGORIES: CategoryDefinition[] = TOURNAMENT_CATEGORIES.filter(
  (c) => !c.isGlobalOnly
);

export const VALID_CATEGORY_IDS: TournamentCategory[] = TOURNAMENT_CATEGORIES.map((c) => c.id);

export function isValidTournamentCategory(category: unknown): category is TournamentCategory {
  return typeof category === 'string' && VALID_CATEGORY_IDS.includes(category as TournamentCategory);
}

export function isAssignableTournamentCategory(category: unknown): category is TournamentCategory {
  return isValidTournamentCategory(category) && category !== 'ALL_ARENAS';
}

/**
 * Normalizes any category string identifier (e.g. 'ALL' -> 'ALL_ARENAS', 'LONE_2V2' -> 'LONE_WOLF_2V2')
 */
export function normalizeCategoryId(category: string | null | undefined): TournamentCategory {
  if (!category) return 'ALL_ARENAS';
  const clean = category.trim().toUpperCase();
  if (clean === 'ALL' || clean === 'ALL_ARENAS') {
    return 'ALL_ARENAS';
  }
  if (clean === 'LONE_1V1' || clean === 'LONE-WOLF-1V1' || clean === 'LONEWOLF1V1') {
    return 'LONE_WOLF_1V1';
  }
  if (clean === 'LONE_2V2' || clean === 'LONE_WOLF' || clean === 'LONEWOLF' || clean === 'LONE-WOLF-2V2') {
    return 'LONE_WOLF_2V2';
  }
  if (clean === 'BR-SOLO') return 'BR_SOLO';
  if (clean === 'BR-PER-KILL' || clean === 'BR_PERKILL') return 'BR_PER_KILL';
  if (clean === 'NO-AUTO-AIM' || clean === 'NOAUTOAIM') return 'NO_AUTO_AIM';
  if (clean === 'CS-1V1' || clean === 'CS1V1') return 'CS_1V1';
  if (clean === 'CS-2V2' || clean === 'CS2V2') return 'CS_2V2';
  if (clean === 'CS-4V4' || clean === 'CS4V4') return 'CS_4V4';
  if (isValidTournamentCategory(clean)) {
    return clean;
  }
  return 'ALL_ARENAS';
}

export interface CategoryDefaults {
  teamType: 'SOLO' | 'DUO' | 'SQUAD';
  totalSlots: number;
  gameMode: string;
}

const CATEGORY_DEFAULTS_MAP: Record<Exclude<TournamentCategory, 'ALL_ARENAS'>, CategoryDefaults> = {
  BR_SOLO: { teamType: 'SOLO', totalSlots: 48, gameMode: 'BATTLE_ROYALE_SOLO' },
  BR_PER_KILL: { teamType: 'SOLO', totalSlots: 48, gameMode: 'BATTLE_ROYALE_SOLO' },
  NO_AUTO_AIM: { teamType: 'SOLO', totalSlots: 48, gameMode: 'BATTLE_ROYALE_SOLO' },
  CS_1V1: { teamType: 'SOLO', totalSlots: 2, gameMode: 'CLASH_SQUAD_1V1' },
  CS_2V2: { teamType: 'DUO', totalSlots: 2, gameMode: 'CLASH_SQUAD_2V2' },
  CS_4V4: { teamType: 'SQUAD', totalSlots: 2, gameMode: 'CLASH_SQUAD_4V4' },
  LONE_WOLF_1V1: { teamType: 'SOLO', totalSlots: 2, gameMode: 'LONE_WOLF_1V1' },
  LONE_WOLF_2V2: { teamType: 'DUO', totalSlots: 2, gameMode: 'LONE_WOLF_2V2' },
};

/**
 * Returns default teamType, totalSlots, and gameMode for a tournament category.
 */
export function getCategoryDefaults(category: TournamentCategory): CategoryDefaults {
  if (category === 'ALL_ARENAS') {
    return CATEGORY_DEFAULTS_MAP.BR_SOLO;
  }
  return CATEGORY_DEFAULTS_MAP[category] ?? CATEGORY_DEFAULTS_MAP.BR_SOLO;
}

