/**
 * Centralized Match Routing & ID Resolution Utilities
 * 
 * Provides stable, static client-side routes for Next.js App Router in Capacitor Android.
 * In static exports (`output: 'export'`), dynamic path segments ([id]) cannot be pre-rendered
 * for matches created at runtime in the database.
 * 
 * By using pre-rendered routes with query parameters:
 *   - `/arena/matches/detail?id={UUID}`
 *   - `/arena/matches/slots?id={UUID}`
 *   - `/arena/matches/participants?id={UUID}`
 * Next.js statically exports fixed HTML and RSC chunks (`detail.html`, `slots.html`, etc.),
 * ensuring 100% asset hit rate on Android without requiring APK rebuilds for new matches.
 */

export function getMatchDetailHref(matchId: string): string {
  if (!matchId) return '/arena';
  return `/arena/matches/detail?id=${encodeURIComponent(matchId)}`;
}

export function getMatchSlotsHref(matchId: string): string {
  if (!matchId) return '/arena';
  return `/arena/matches/slots?id=${encodeURIComponent(matchId)}`;
}

export function getMatchParticipantsHref(matchId: string): string {
  if (!matchId) return '/arena';
  return `/arena/matches/participants?id=${encodeURIComponent(matchId)}`;
}

export function getMatchEntriesHref(matchId: string): string {
  if (!matchId) return '/arena';
  return `/arena/matches/entries?id=${encodeURIComponent(matchId)}`;
}

export function getMatchScoreboardHref(matchId: string): string {
  if (!matchId) return '/arena/results';
  return `/arena/results/scoreboard?id=${encodeURIComponent(matchId)}`;
}

/**
 * Robustly resolves the active match ID from URL query parameters,
 * path segments, or component props.
 */
export function resolveMatchId(paramsId?: string): string {
  if (typeof window !== 'undefined') {
    // 1. Primary: Search query params (?id=... or ?matchId=...)
    const sp = new URLSearchParams(window.location.search);
    const q = sp.get('id') || sp.get('matchId') || sp.get('match_id');
    if (q && q.trim()) {
      return q.trim();
    }

    // 2. Fallback: Path segments (e.g. /arena/matches/8b98ffb1-...)
    const parts = window.location.pathname.split('/').filter(Boolean);
    const idx = parts.indexOf('matches');
    if (idx !== -1 && parts[idx + 1]) {
      const candidate = parts[idx + 1];
      if (!['1', 'detail', 'slots', 'participants', 'entries'].includes(candidate)) {
        return candidate;
      }
    }
  }

  // 3. Fallback: Component params prop if not placeholder '1'
  if (paramsId && paramsId !== '1') {
    return paramsId;
  }

  return '';
}

