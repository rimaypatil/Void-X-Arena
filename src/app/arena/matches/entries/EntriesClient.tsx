'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Users,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Search,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { getApiUrl } from '@/lib/api/config';
import { resolveMatchId, getMatchDetailHref, getMatchSlotsHref } from '@/lib/utils/matchRouting';

interface RosterEntry {
  joiningId: string;
  slotNumber: number;
  teamNumber: number;
  position: number;
  teamName?: string | null;
  teamRoster?: Array<{ ign: string; uid?: string }>;
  inGameName: string;
  username: string;
  isCurrentUser: boolean;
  joinedAt: string;
}

interface EntriesResponseData {
  match: {
    id: string;
    contestId: string;
    title: string;
    category?: string;
    teamType: 'SOLO' | 'DUO' | 'SQUAD';
    status: string;
    matchDate: string;
    matchTime: string;
    map: string;
    totalSlots: number;
    filledSlots: number;
  };
  entries: RosterEntry[];
  confirmedCount: number;
  remainingSlots: number;
  currentUserEntry: RosterEntry | null;
}

export default function EntriesClient({ params }: { params?: { id?: string } }) {
  const router = useRouter();
  const { isLoading, authFetch } = useAuth();

  const [matchId, setMatchId] = useState<string>(() => resolveMatchId(params?.id));
  useEffect(() => {
    const resolved = resolveMatchId(params?.id);
    if (resolved) setMatchId(resolved);
  }, [params?.id]);

  const [data, setData] = useState<EntriesResponseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchEntries = useCallback(async () => {
    if (isLoading) return;
    if (!matchId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await authFetch<{ success: boolean; data?: EntriesResponseData; error?: { message?: string } }>(
        `/api/v1/matches/${matchId}/entries`,
        { method: 'GET' },
        10000
      );
      if (res.ok && res.data?.success && res.data.data) {
        setData(res.data.data);
      } else {
        setError(res.error || res.data?.error?.message || 'Unable to load match roster.');
      }
    } catch {
      setError('Network error while loading match roster.');
    } finally {
      setLoading(false);
    }
  }, [matchId, isLoading, authFetch]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  useEffect(() => {
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchEntries();
      }
    };
    window.addEventListener('focus', fetchEntries);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', fetchEntries);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [fetchEntries]);

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else if (matchId) {
      router.push(getMatchDetailHref(matchId));
    } else {
      router.push('/arena');
    }
  };

  if (loading && !data) {
    return (
      <div className="p-16 text-center text-xs text-void-400 max-w-2xl mx-auto">
        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-bright" />
        <span>Loading confirmed contenders roster...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-void-850 border border-status-danger/40 text-center my-8 max-w-lg mx-auto">
        <AlertCircle className="w-8 h-8 text-status-danger mx-auto mb-2" />
        <p className="text-xs text-void-200 mb-4">{error || 'Match roster not found.'}</p>
        <Button variant="outline" size="sm" onClick={handleBack}>
          Back
        </Button>
      </div>
    );
  }

  const { match, entries, confirmedCount, remainingSlots, currentUserEntry } = data;
  const isTeamMode = match.teamType === 'DUO' || match.teamType === 'SQUAD';

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredEntries = normalizedQuery
    ? entries.filter(
        (e) =>
          e.inGameName.toLowerCase().includes(normalizedQuery) ||
          e.username.toLowerCase().includes(normalizedQuery) ||
          String(e.slotNumber).includes(normalizedQuery)
      )
    : entries;

  return (
    <div className="space-y-4 pb-24 w-full max-w-3xl mx-auto px-3.5 sm:px-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 bg-void-900/90 p-2.5 rounded-xl border border-void-750 backdrop-blur-md sticky top-0 z-40">
        <button
          onClick={handleBack}
          className="flex items-center gap-1.5 text-xs font-display font-extrabold text-void-300 hover:text-white transition-colors px-2.5 py-1.5 rounded-lg bg-void-800 border border-void-700 active:scale-95 cursor-pointer shrink-0"
          aria-label="Back"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-purple-bright" />
          <span>Back</span>
        </button>

        <div className="min-w-0 flex-1 text-center px-1">
          <h1 className="font-display font-black text-xs sm:text-sm text-white uppercase truncate">
            {match.title}
          </h1>
          <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono text-void-400">
            <span>#{match.contestId}</span>
            <span>•</span>
            <span className="text-purple-bright font-bold">
              {confirmedCount} / {match.totalSlots} JOINED • {remainingSlots} LEFT
            </span>
          </div>
        </div>

        <button
          onClick={fetchEntries}
          className="p-2 rounded-lg bg-void-800 border border-void-700 text-void-300 hover:text-white cursor-pointer shrink-0"
          aria-label="Refresh roster"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Highlighted Your Confirmed Seat Card */}
      {currentUserEntry && (
        <div className="p-4 rounded-2xl bg-gradient-to-br from-status-success/15 via-void-850 to-purple-brand/15 border border-status-success/50 shadow-purple-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-status-success shrink-0" />
              <div>
                <span className="text-[10px] font-display font-extrabold uppercase tracking-wider text-status-success block">
                  Your Confirmed Seat
                </span>
                <h2 className="font-display font-black text-sm sm:text-base text-white uppercase">
                  {isTeamMode
                    ? `YOUR SEAT: TEAM SLOT #${currentUserEntry.slotNumber}${
                        currentUserEntry.teamName ? ` — ${currentUserEntry.teamName}` : ''
                      }`
                    : `YOUR SEAT: SLOT #${currentUserEntry.slotNumber}`}
                </h2>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-full bg-status-success/20 border border-status-success/40 text-status-success text-[10px] font-display font-black uppercase">
              YOU
            </span>
          </div>

          <div className="flex items-center justify-between text-xs bg-void-950/60 border border-void-800 rounded-xl px-3 py-2">
            <span className="text-void-400 font-display uppercase text-[10px] font-bold">
              Registered IGN
            </span>
            <span className="font-display font-bold text-white">{currentUserEntry.inGameName}</span>
          </div>
        </div>
      )}

      {/* Roster Section */}
      <div className="rounded-2xl p-3.5 sm:p-5 bg-void-850 border border-void-750 shadow-card-dark space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-void-800 pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-bright" />
            <h3 className="font-display font-extrabold text-xs sm:text-sm uppercase tracking-wide text-void-100">
              CONFIRMED CONTENDERS ({confirmedCount})
            </h3>
          </div>

          <div className="w-full sm:w-60">
            <label className="block text-[9px] font-display font-bold uppercase text-void-400 mb-1">
              Filter by IGN, Username or Slot #
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-void-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-void-900 border border-void-700 rounded-lg py-1.5 pl-8 pr-3 text-xs text-void-100 focus:outline-none focus:border-purple-brand"
              />
            </div>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="p-8 text-center space-y-2.5">
            <ShieldCheck className="w-8 h-8 text-void-500 mx-auto" />
            <p className="text-xs text-void-300 font-display font-bold uppercase">
              {entries.length === 0
                ? 'No contenders have joined this match yet.'
                : 'No matching contenders found.'}
            </p>
            {entries.length === 0 && match.status === 'UPCOMING' && (
              <Link href={getMatchSlotsHref(match.id)} className="inline-block">
                <Button variant="primary" size="sm" className="text-xs font-black uppercase">
                  Select First Slot
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y divide-void-800/80 rounded-xl border border-void-800 overflow-hidden">
            {filteredEntries.map((entry) => (
              <div
                key={entry.joiningId}
                className={`p-3 flex items-center justify-between gap-2.5 ${
                  entry.isCurrentUser
                    ? 'bg-status-success/10 border-l-2 border-l-status-success'
                    : 'bg-void-900/60'
                }`}
              >
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2 py-1 rounded-lg bg-purple-brand/20 border border-purple-brand/40 text-purple-bright font-mono text-[11px] font-black">
                    {isTeamMode ? `TEAM SLOT #${entry.slotNumber}` : `SLOT #${entry.slotNumber}`}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-display font-bold text-xs sm:text-sm text-white truncate">
                    {isTeamMode && entry.teamName ? `${entry.teamName} • ` : ''}
                    {entry.inGameName}
                  </p>
                  <p className="text-[10px] font-mono text-void-400 truncate">
                    @{entry.username}
                    {isTeamMode && entry.teamRoster && entry.teamRoster.length > 0
                      ? ` • Roster: ${entry.teamRoster.map((p) => p.ign).join(', ')}`
                      : ''}
                  </p>
                </div>

                <div className="shrink-0">
                  {entry.isCurrentUser ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-status-success/20 border border-status-success/40 text-status-success text-[10px] font-display font-black uppercase">
                      YOU
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-void-800 border border-void-700 text-void-300 text-[9px] font-display font-bold uppercase">
                      CONFIRMED
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

