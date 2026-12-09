/**
 * Utility function to check if a match belongs to Battle Royale (BR) Solo category.
 * Strictly isolates BR Solo matches from Clash Squad, Duo, Squad, and 1v1 modes.
 */
export function isBRSoloMatch(match: {
  teamType?: string | null;
  gameMode?: string | null;
  matchType?: string | null;
  title?: string | null;
} | null | undefined): boolean {
  if (!match) return false;

  const teamType = (match.teamType || '').toUpperCase();
  const gameMode = (match.gameMode || '').toUpperCase();
  const title = (match.title || '').toUpperCase();

  // 1. Clash Squad, Lone Wolf, 1v1 Duels are strictly NOT BR Solo
  if (
    gameMode.includes('CLASH') ||
    gameMode.includes('CS') ||
    gameMode.includes('LONE') ||
    gameMode.includes('DUEL') ||
    gameMode.includes('1V1') ||
    gameMode.includes('2V2') ||
    title.includes('CLASH SQUAD') ||
    title.includes('LONE WOLF') ||
    title.includes('STRIKE KNOCKOUT')
  ) {
    return false;
  }

  // 2. Duo or Squad team formats are strictly NOT Solo
  if (teamType === 'DUO' || teamType === 'SQUAD') {
    return false;
  }

  // 3. Must be Solo team format OR explicitly Solo/BR Solo game mode/title
  const isSoloFormat =
    teamType === 'SOLO' ||
    gameMode.includes('SOLO') ||
    gameMode.includes('BR_SOLO') ||
    title.includes('BR SOLO') ||
    title.includes('BR — SOLO') ||
    title.includes('SOLO');

  const isBRMode =
    gameMode.includes('BATTLE') ||
    gameMode.includes('ROYALE') ||
    gameMode.includes('BR') ||
    gameMode.includes('FREE_FIRE') ||
    gameMode.includes('CLASSIC') ||
    title.includes('BR') ||
    title.includes('BERMUDA') ||
    title.includes('BATTLE ROYALE');

  return isSoloFormat && isBRMode;
}
