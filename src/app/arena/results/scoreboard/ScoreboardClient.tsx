'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Trophy,
  Medal,
  Award,
  Skull,
  RefreshCw,
  AlertCircle,
  Loader2,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { resolveMatchId } from '@/lib/utils/matchRouting';

interface StandingEntry {
  id: string;
  rank: number | null;
  inGameName: string;
  teamName: string | null;
  username: string;
  slotNumber: number | null;
  kills: number;
  prizeAmount: number;
  killPrizeAmount: number;
  totalPrizeAmount: number;
  isWinner: boolean;
  isCurrentUser: boolean;
  unranked: boolean;
}

interface ScoreboardData {
  match: {
    id: string;
    contestId: string;
    title: string;
    category?: string;
    teamType: 'SOLO' | 'DUO' | 'SQUAD';
    gameMode: string;
    map: string;
    bannerImage?: string;
    status: string;
    matchDate: string;
    matchTime: string;
    prizeAmount: number;
    perKillPrize: number | null;
    totalSlots: number;
    publishedAt?: string | null;
  };
  standings: StandingEntry[];
  currentUserStanding: StandingEntry | null;
}

export default function ScoreboardClient() {
  const { isLoading, authFetch } = useAuth();
  const [matchId, setMatchId] = useState<string>(() => resolveMatchId());

  useEffect(() => {
    const resolved = resolveMatchId();
    if (resolved) setMatchId(resolved);
  }, []);

  const [data, setData] = useState<ScoreboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchScoreboard = useCallback(async () => {
    if (isLoading) return;
    if (!matchId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await authFetch<{
        success: boolean;
        data?: ScoreboardData;
        error?: { message?: string };
      }>(`/api/v1/results/${matchId}`, { method: 'GET' }, 10000);

      if (res.ok && res.data?.success && res.data.data) {
        setData(res.data.data);
      } else {
        setError(res.error || res.data?.error?.message || 'Unable to load match scoreboard.');
      }
    } catch {
      setError('Network error loading scoreboard.');
    } finally {
      setLoading(false);
    }
  }, [matchId, isLoading, authFetch]);

  useEffect(() => {
    fetchScoreboard();
  }, [fetchScoreboard]);

  if (loading && !data) {
    return (
      <div className="p-16 text-center text-xs text-void-400 max-w-3xl mx-auto">
        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-bright" />
        <span>Loading official match standings...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-void-850 border border-status-danger/40 text-center my-8 max-w-lg mx-auto">
        <AlertCircle className="w-8 h-8 text-status-danger mx-auto mb-2" />
        <p className="text-xs text-void-200 mb-4">{error || 'Scoreboard not found.'}</p>
        <Link href="/arena/results">
          <Button variant="outline" size="sm">
            Back to Results
          </Button>
        </Link>
      </div>
    );
  }

  const { match, standings } = data;
  const top3 = standings.filter((s) => !s.unranked && s.rank !== null && s.rank <= 3);
  const bannerSrc = match.bannerImage || '/assets/images/freefire/battle-royale.jpg';

  const podiumStyles: Record<number, { label: string; border: string; badge: string; text: string }> = {
    1: {
      label: '#1 CHAMPION / BOOYAH',
      border: 'border-amber-400/60 bg-gradient-to-br from-amber-500/15 via-void-850 to-void-900',
      badge: 'bg-amber-400/20 text-amber-300 border-amber-400/50',
      text: 'text-amber-300',
    },
    2: {
      label: '#2 RUNNER-UP',
      border: 'border-slate-300/40 bg-gradient-to-br from-slate-400/10 via-void-850 to-void-900',
      badge: 'bg-slate-300/15 text-slate-200 border-slate-300/40',
      text: 'text-slate-200',
    },
    3: {
      label: '#3 2ND RUNNER-UP',
      border: 'border-orange-500/40 bg-gradient-to-br from-orange-500/10 via-void-850 to-void-900',
      badge: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
      text: 'text-orange-300',
    },
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 pb-20 px-3.5 sm:px-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 bg-void-900/90 p-2.5 rounded-xl border border-void-750 backdrop-blur-md sticky top-0 z-40">
        <Link
          href="/arena/results"
          className="inline-flex items-center gap-1.5 text-xs font-display font-extrabold text-void-300 hover:text-white px-2.5 py-1.5 rounded-lg bg-void-800 border border-void-700 shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-purple-bright" />
          <span>Back to Results</span>
        </Link>

        <div className="min-w-0 flex-1 text-center px-1">
          <h1 className="font-display font-black text-xs sm:text-sm text-white uppercase truncate">
            {match.title}
          </h1>
          <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono text-void-400">
            <span>#{match.contestId}</span>
            <span>•</span>
            <span className="text-purple-bright font-bold">
              {match.gameMode.replace(/_/g, ' ')} • {match.map}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchScoreboard}
          className="p-2 rounded-lg bg-void-800 border border-void-700 text-void-300 hover:text-white cursor-pointer shrink-0"
          aria-label="Refresh scoreboard"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Compact Hero Banner Strip */}
      <div className="relative h-36 sm:h-44 rounded-2xl overflow-hidden bg-void-950 border border-void-750 shadow-card-dark">
        <img src={bannerSrc} alt={match.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-void-950 via-void-950/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 flex items-end justify-between gap-3">
          <div>
            <span className="text-[10px] font-display font-bold uppercase text-purple-bright tracking-wider block">
              Official Final Standings
            </span>
            <h2 className="font-display font-black text-lg sm:text-2xl text-white uppercase leading-tight">
              {match.title}
            </h2>
          </div>
          <div className="text-right shrink-0 bg-void-950/85 px-3 py-1.5 rounded-xl border border-status-success/40 backdrop-blur-sm">
            <span className="text-[9px] font-display font-bold uppercase text-void-400 block">
              Prize Pool
            </span>
            <span className="font-mono font-black text-sm sm:text-base text-status-success">
              ₹{match.prizeAmount.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      {top3.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {top3.map((finisher) => {
            const rankNum = finisher.rank ?? 1;
            const style = podiumStyles[rankNum] || podiumStyles[3];
            return (
              <div
                key={finisher.id}
                className={`p-4 rounded-2xl border space-y-2 shadow-card-dark ${style.border}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-display font-black uppercase ${style.badge}`}
                  >
                    {rankNum === 1 ? <Trophy className="w-3 h-3" /> : <Medal className="w-3 h-3" />}
                    <span>{style.label}</span>
                  </span>
                  {finisher.isCurrentUser && (
                    <span className="px-2 py-0.5 rounded-full bg-status-success/20 border border-status-success/40 text-status-success text-[9px] font-display font-black uppercase">
                      YOU
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-display font-black text-sm sm:text-base text-white truncate">
                    {finisher.teamName ? `${finisher.teamName} • ` : ''}
                    {finisher.inGameName}
                  </h3>
                  <span className="text-[10px] font-mono text-void-400 block">
                    @{finisher.username}
                    {finisher.slotNumber ? ` • Slot #${finisher.slotNumber}` : ''}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-void-800/80 text-xs">
                  <span className="inline-flex items-center gap-1 font-mono text-void-200">
                    <Skull className="w-3.5 h-3.5 text-status-danger" />
                    <span>{finisher.kills} Kills</span>
                  </span>
                  <span className={`font-mono font-black ${style.text}`}>
                    +₹{finisher.totalPrizeAmount.toFixed(2)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Complete Match Standings List */}
      <div className="rounded-2xl p-3.5 sm:p-5 bg-void-850 border border-void-750 shadow-card-dark space-y-3">
        <div className="flex items-center justify-between border-b border-void-800 pb-2.5">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-bright" />
            <h3 className="font-display font-extrabold text-xs sm:text-sm uppercase tracking-wide text-void-100">
              Complete Match Standings ({standings.length})
            </h3>
          </div>
        </div>

        {standings.length === 0 ? (
          <p className="text-xs text-void-400 text-center py-6">
            No participant standings recorded for this match yet.
          </p>
        ) : (
          <div className="divide-y divide-void-800/80 rounded-xl border border-void-800 overflow-hidden">
            {standings.map((entry) => {
              const isTop3 = !entry.unranked && entry.rank !== null && entry.rank <= 3;
              return (
                <div
                  key={entry.id}
                  className={`p-3 flex items-center justify-between gap-2.5 ${
                    entry.isCurrentUser
                      ? 'bg-purple-brand/15 border-l-2 border-l-purple-bright'
                      : 'bg-void-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`w-10 text-center py-1 rounded-lg font-mono text-xs font-black border ${
                        entry.rank === 1
                          ? 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                          : isTop3
                          ? 'bg-purple-brand/20 text-purple-bright border-purple-brand/40'
                          : 'bg-void-800 text-void-300 border-void-700'
                      }`}
                    >
                      {entry.rank !== null ? `#${entry.rank}` : '—'}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="font-display font-bold text-xs sm:text-sm text-white truncate">
                        {entry.teamName ? `${entry.teamName} • ` : ''}
                        {entry.inGameName}
                      </p>
                      {entry.isCurrentUser && (
                        <span className="px-2 py-0.5 rounded-full bg-status-success/20 border border-status-success/40 text-status-success text-[9px] font-display font-black uppercase shrink-0">
                          YOU
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] font-mono text-void-400 truncate">
                      @{entry.username}
                      {entry.slotNumber ? ` • Slot #${entry.slotNumber}` : ''}
                    </p>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <span className="text-[11px] font-mono text-void-200 block">
                      {entry.kills} Kills
                    </span>
                    <span
                      className={`text-xs font-mono font-black block ${
                        entry.totalPrizeAmount > 0 ? 'text-status-success' : 'text-void-400'
                      }`}
                    >
                      {entry.totalPrizeAmount > 0
                        ? `+₹${entry.totalPrizeAmount.toFixed(2)}`
                        : '₹0'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

