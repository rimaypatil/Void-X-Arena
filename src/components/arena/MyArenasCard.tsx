'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Swords,
  Clock,
  Trophy,
  RefreshCw,
  AlertCircle,
  Lock,
  Unlock,
  Copy,
  Check,
  ChevronRight,
  Key,
  Crosshair,
  Award,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { apiFetchWithDiagnostics } from '@/lib/api/config';
import { getMatchDetailHref, getMatchEntriesHref, getMatchScoreboardHref } from '@/lib/utils/matchRouting';
import { MobileApiTargetBar } from '@/components/mobile/MobileApiTargetBar';

type ArenaTab = 'UPCOMING' | 'ONGOING' | 'COMPLETED';

interface JoinedArenaItem {
  joiningId: string;
  slotNumber: number;
  teamNumber: number;
  teamName?: string | null;
  inGameName: string;
  inGameId: string;
  match: {
    id: string;
    contestId: string;
    title: string;
    bannerImage?: string;
    category?: string;
    teamType?: string;
    map: string;
    gameMode: string;
    status: 'UPCOMING' | 'ONGOING' | 'RESULTED';
    matchDate: string;
    matchTime: string;
    entryFee: number;
    prizeAmount: number;
    perKillPrize: number | null;
    totalSlots?: number;
    filledSlots?: number;
  };
  roomAccess: {
    isUnlocked: boolean;
    credentials: { roomId: string; roomPassword: string } | null;
    countdownSeconds?: number;
    reason?: string;
  };
  resultSummary?: {
    rank: number;
    kills: number;
    totalPrizeAmount: number;
    isWinner: boolean;
  } | null;
}

export function MyArenasCard() {
  const router = useRouter();
  const { user, accessToken, isLoading, authFetch, refreshSession } = useAuth();

  const [activeTab, setActiveTab] = useState<ArenaTab>('UPCOMING');
  const [upcoming, setUpcoming] = useState<JoinedArenaItem[]>([]);
  const [ongoing, setOngoing] = useState<JoinedArenaItem[]>([]);
  const [completed, setCompleted] = useState<JoinedArenaItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedRoomId, setExpandedRoomId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const fetchMyArenas = useCallback(async () => {
    if (isLoading) return;
    if (!accessToken) {
      setUpcoming([]);
      setOngoing([]);
      setCompleted([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await authFetch<{
        success: boolean;
        data?: {
          upcoming?: JoinedArenaItem[];
          ongoing?: JoinedArenaItem[];
          resulted?: JoinedArenaItem[];
        };
        error?: { message?: string };
      }>(
        '/api/v1/my-matches',
        { method: 'GET' },
        10000
      );

      if (res.ok && res.data?.success && res.data.data) {
        const up = Array.isArray(res.data.data.upcoming) ? res.data.data.upcoming : [];
        const on = Array.isArray(res.data.data.ongoing) ? res.data.data.ongoing : [];
        const comp = Array.isArray(res.data.data.resulted) ? res.data.data.resulted : [];
        setUpcoming(up);
        setOngoing(on);
        setCompleted(comp);
      } else {
        setError(res.error || res.data?.error?.message || 'Unable to load your joined arenas.');
      }
    } catch (err: any) {
      setError(err?.message || 'Network connection error.');
    } finally {
      setLoading(false);
    }
  }, [isLoading, accessToken, authFetch]);

  const handleRetry = useCallback(async () => {
    await refreshSession();
    await fetchMyArenas();
  }, [refreshSession, fetchMyArenas]);

  useEffect(() => {
    if (!isLoading && user && accessToken) {
      fetchMyArenas();
    }
  }, [isLoading, user, accessToken, fetchMyArenas]);

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const tabCounts: Record<ArenaTab, number> = {
    UPCOMING: upcoming.length,
    ONGOING: ongoing.length,
    COMPLETED: completed.length,
  };

  const activeList =
    activeTab === 'UPCOMING' ? upcoming : activeTab === 'ONGOING' ? ongoing : completed;

  return (
    <section
      aria-label="My Arenas"
      className="rounded-2xl bg-void-900/95 border border-purple-brand/45 shadow-purple-sm overflow-hidden"
    >
      {/* Card Header */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-void-900 via-void-850 to-void-900 border-b border-void-750/80 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Swords className="w-4 h-4 text-purple-bright" />
            <h2 className="font-display font-black text-sm sm:text-base uppercase tracking-wider text-white">
              MY ARENAS
            </h2>
          </div>
          <p className="text-[11px] sm:text-xs text-void-300 mt-0.5">
            Your Joined Tournament Lobbies
          </p>
        </div>

        {/* Live Count Summary Badges + Refresh */}
        <div className="flex items-center gap-2 flex-wrap">
          {user && (
            <>
              <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-display font-bold">
                <span className="px-2 py-0.5 rounded-full bg-purple-brand/15 text-purple-bright border border-purple-brand/35">
                  {upcoming.length} Upcoming
                </span>
                <span className="px-2 py-0.5 rounded-full bg-status-success/15 text-status-success border border-status-success/35">
                  {ongoing.length} Ongoing
                </span>
                <span className="px-2 py-0.5 rounded-full bg-void-800 text-void-300 border border-void-700">
                  {completed.length} Completed
                </span>
              </div>

              <button
                type="button"
                onClick={fetchMyArenas}
                disabled={loading}
                className="p-1.5 rounded-lg bg-void-800 hover:bg-void-750 text-void-300 hover:text-white border border-void-700 transition-colors"
                aria-label="Refresh My Arenas"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-bright' : ''}`} />
              </button>

              <Link
                href="/arena/my-matches"
                className="text-[10px] font-display font-extrabold uppercase tracking-wider text-purple-bright hover:text-purple-highlight px-2.5 py-1 rounded-lg bg-purple-brand/15 border border-purple-brand/35 flex items-center gap-1"
              >
                <span>All</span>
                <ChevronRight className="w-3 h-3" />
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-5 space-y-4">
        {/* Guest State */}
        {!user && (
          <div className="p-6 rounded-xl bg-void-850/90 border border-void-750 text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-purple-brand/15 border border-purple-brand/40 flex items-center justify-center mx-auto text-purple-bright">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-black text-sm text-void-100 uppercase">
                Track Your Joined Matches
              </h3>
              <p className="text-xs text-void-300 mt-1 max-w-sm mx-auto leading-relaxed">
                Sign in to view your upcoming lobbies, unlock live custom Room IDs &amp; Passwords, and check completed match payouts.
              </p>
            </div>
            <Button
              asAnchor
              href="/arena/auth/login"
              variant="primary"
              size="md"
              className="w-full sm:w-auto px-6 text-xs font-black shadow-purple-sm"
            >
              Sign In to View Your Arenas
            </Button>
          </div>
        )}

        {/* Authenticated State */}
        {user && (
          <>
            {/* Interactive Status Tabs: UPCOMING | ONGOING | COMPLETED */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-void-950 rounded-xl border border-void-750 text-xs font-display font-bold">
              {(
                [
                  { id: 'UPCOMING', label: 'Upcoming' },
                  { id: 'ONGOING', label: 'Ongoing' },
                  { id: 'COMPLETED', label: 'Completed' },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                const count = tabCounts[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2 px-2 rounded-lg uppercase tracking-wider text-[10px] sm:text-xs transition-all flex items-center justify-center gap-1.5 ${
                      isActive
                        ? 'bg-purple-brand text-white shadow-purple-sm'
                        : 'text-void-400 hover:text-void-200'
                    }`}
                  >
                    {tab.id === 'ONGOING' && count > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse shrink-0" />
                    )}
                    <span>{tab.label}</span>
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded-full font-mono ${
                        isActive ? 'bg-void-950/40 text-white' : 'bg-void-800 text-void-300'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Loading Skeleton */}
            {loading && activeList.length === 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="p-4 rounded-xl bg-void-850 border border-void-750 animate-pulse space-y-2.5"
                  >
                    <div className="h-4 bg-void-700 rounded w-2/3" />
                    <div className="h-3 bg-void-800 rounded w-1/2" />
                    <div className="h-8 bg-void-800 rounded w-full" />
                  </div>
                ))}
              </div>
            )}

            {/* Error State */}
            {!loading && error && (
              <div className="p-5 rounded-xl bg-void-850 border border-status-danger/40 text-center flex flex-col items-center space-y-2.5">
                <AlertCircle className="w-7 h-7 text-status-danger" />
                <p className="text-xs text-void-200 break-all">{error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRetry}
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                >
                  Retry
                </Button>
                <MobileApiTargetBar onRetry={handleRetry} />
              </div>
            )}

            {/* Empty Tab State */}
            {!loading && !error && activeList.length === 0 && (
              <div className="p-6 rounded-xl bg-void-850/70 border border-void-750 text-center space-y-2">
                <Trophy className="w-8 h-8 text-void-500 mx-auto opacity-60" />
                <p className="font-display font-bold text-xs uppercase text-void-200">
                  {activeTab === 'UPCOMING'
                    ? 'No upcoming arenas joined yet'
                    : activeTab === 'ONGOING'
                    ? 'No live arenas running right now'
                    : 'No completed arenas yet'}
                </p>
                <span className="text-[11px] text-void-400 block">
                  {activeTab === 'UPCOMING'
                    ? 'Join a featured tournament below to lock your slot.'
                    : activeTab === 'ONGOING'
                    ? 'Live room credentials appear here 15 minutes before match start.'
                    : 'Your finalized match placements, kills, and prize payouts will appear here.'}
                </span>
              </div>
            )}

            {/* Joined Match Cards Grid */}
            {!loading && !error && activeList.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {activeList.map((item) => {
                  const isRoomExpanded = expandedRoomId === item.joiningId;
                  const detailHref = getMatchDetailHref(item.match.id);
                  const entriesHref = getMatchEntriesHref(item.match.id);
                  const dateLabel = item.match.matchDate
                    ? new Date(item.match.matchDate).toLocaleDateString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        day: '2-digit',
                        month: 'short',
                      })
                    : '';
                  const bannerSrc =
                    item.match.bannerImage || '/assets/images/freefire/battle-royale.jpg';

                  return (
                    <div
                      key={item.joiningId}
                      role="button"
                      tabIndex={0}
                      onClick={() => router.push(detailHref)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          router.push(detailHref);
                        }
                      }}
                      className={`rounded-2xl overflow-hidden bg-void-850 border flex flex-col justify-between transition-all cursor-pointer shadow-card-dark ${
                        activeTab === 'ONGOING'
                          ? 'border-status-success/50 hover:border-status-success'
                          : 'border-void-700/80 hover:border-purple-500/60'
                      }`}
                    >
                      {/* Top Hero Banner Header */}
                      <div className="relative h-36 sm:h-40 w-full overflow-hidden bg-void-950">
                        <img
                          src={bannerSrc}
                          alt={item.match.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A12] via-[#0B0A12]/50 to-transparent" />

                        {/* Top Left Mode Pill */}
                        <div className="absolute top-2.5 left-2.5 z-10">
                          <span className="text-[9px] font-display font-extrabold uppercase px-2 py-0.5 rounded-full bg-void-950/85 text-purple-bright border border-purple-brand/40 backdrop-blur-sm">
                            {item.match.gameMode.replace(/_/g, ' ')}
                          </span>
                        </div>

                        {/* Top Right Synchronized Status Pill */}
                        <div className="absolute top-2.5 right-2.5 z-10">
                          {activeTab === 'UPCOMING' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-display font-extrabold uppercase bg-purple-brand/90 text-white border border-purple-bright/50 backdrop-blur-sm">
                              <Clock className="w-2.5 h-2.5" />
                              <span>UPCOMING</span>
                            </span>
                          )}
                          {activeTab === 'ONGOING' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-display font-extrabold uppercase bg-status-success/90 text-void-950 backdrop-blur-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-void-950 animate-pulse" />
                              <span>• LIVE NOW</span>
                            </span>
                          )}
                          {activeTab === 'COMPLETED' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-display font-extrabold uppercase bg-void-800/90 text-void-200 border border-void-600 backdrop-blur-sm">
                              <Trophy className="w-2.5 h-2.5 text-amber-300" />
                              <span>COMPLETED</span>
                            </span>
                          )}
                        </div>

                        {/* Bottom Left Title + Map + Slot Badge */}
                        <div className="absolute inset-x-0 bottom-0 p-3 z-10">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="text-[9px] font-display font-bold uppercase px-1.5 py-0.5 rounded bg-void-950/80 text-void-200 border border-void-700">
                              {item.match.map}
                            </span>
                            <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-status-success/20 text-status-success border border-status-success/40">
                              {item.match.teamType && item.match.teamType !== 'SOLO'
                                ? `Team Slot #${item.slotNumber}`
                                : `Slot #${item.slotNumber}`}
                              {item.teamName ? ` • ${item.teamName}` : ''}
                            </span>
                          </div>
                          <h3 className="font-display font-black text-sm sm:text-base text-white uppercase leading-tight truncate drop-shadow">
                            {item.match.title}
                          </h3>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-3.5 sm:p-4 flex flex-col gap-3 flex-1 justify-between">
                        {/* Middle Stats Row */}
                        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-void-900/80 border border-void-800 text-[10px]">
                          <div>
                            <span className="text-void-400 uppercase font-display font-bold block text-[9px]">
                              Prize Pool
                            </span>
                            <span className="font-mono font-black text-status-success">
                              ₹{item.match.prizeAmount.toLocaleString('en-IN')}
                            </span>
                            {Number(item.match.perKillPrize) > 0 ? (
                              <span className="text-[8px] text-purple-bright block font-mono">
                                +₹{item.match.perKillPrize}/kill
                              </span>
                            ) : null}
                          </div>
                          <div>
                            <span className="text-void-400 uppercase font-display font-bold block text-[9px]">
                              Entry Fee
                            </span>
                            <span className="font-mono font-black text-void-100">
                              {item.match.entryFee === 0 ? 'FREE' : `₹${item.match.entryFee}`}
                            </span>
                          </div>
                          <div>
                            <span className="text-void-400 uppercase font-display font-bold block text-[9px]">
                              Schedule IST
                            </span>
                            <span className="font-mono font-bold text-void-200 truncate block">
                              {dateLabel ? `${dateLabel} • ` : ''}
                              {item.match.matchTime}
                            </span>
                          </div>
                        </div>

                        {/* Completed Result Summary (if available) */}
                        {activeTab === 'COMPLETED' && (
                          <div className="p-2.5 rounded-lg bg-void-900/90 border border-amber-500/25 flex items-center justify-between text-[11px]">
                            {item.resultSummary ? (
                              <>
                                <div className="flex items-center gap-3">
                                  <span className="inline-flex items-center gap-1 font-display font-black text-amber-300">
                                    <Award className="w-3.5 h-3.5" />
                                    <span>Rank #{item.resultSummary.rank}</span>
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-mono text-void-200">
                                    <Crosshair className="w-3 h-3 text-purple-bright" />
                                    <span>{item.resultSummary.kills} Kills</span>
                                  </span>
                                </div>
                                <span className="font-mono font-black text-status-success">
                                  +₹{item.resultSummary.totalPrizeAmount.toFixed(2)}
                                </span>
                              </>
                            ) : (
                              <span className="text-void-400 text-[10px]">
                                Final standings published — tap View Results for full leaderboard.
                              </span>
                            )}
                          </div>
                        )}

                        {/* Expanded Ongoing Room Credentials */}
                        {activeTab === 'ONGOING' && isRoomExpanded && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="p-2.5 rounded-lg bg-void-900 border border-status-success/40 space-y-2"
                          >
                            {item.roomAccess.isUnlocked && item.roomAccess.credentials ? (
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    copyText(item.roomAccess.credentials!.roomId, `${item.joiningId}-id`);
                                  }}
                                  className="p-2 rounded bg-void-950 border border-void-750 flex items-center justify-between text-left cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <span className="text-[8px] text-void-400 uppercase block">Room ID</span>
                                    <span className="font-mono font-bold text-white truncate block">
                                      {item.roomAccess.credentials.roomId}
                                    </span>
                                  </div>
                                  {copiedKey === `${item.joiningId}-id` ? (
                                    <Check className="w-3.5 h-3.5 text-status-success shrink-0" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5 text-void-400 shrink-0" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    copyText(item.roomAccess.credentials!.roomPassword, `${item.joiningId}-pw`);
                                  }}
                                  className="p-2 rounded bg-void-950 border border-void-750 flex items-center justify-between text-left cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <span className="text-[8px] text-void-400 uppercase block">Password</span>
                                    <span className="font-mono font-bold text-white truncate block">
                                      {item.roomAccess.credentials.roomPassword}
                                    </span>
                                  </div>
                                  {copiedKey === `${item.joiningId}-pw` ? (
                                    <Check className="w-3.5 h-3.5 text-status-success shrink-0" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5 text-void-400 shrink-0" />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 text-[10px] text-void-300">
                                <Unlock className="w-3.5 h-3.5 text-status-warning shrink-0" />
                                <span>{item.roomAccess.reason || 'Room credentials will be posted shortly by admin.'}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Action Footer */}
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-void-800/80">
                          <span className="text-[10px] font-mono text-void-400 truncate">
                            IGN: {item.inGameName}
                          </span>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {activeTab !== 'COMPLETED' && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(entriesHref);
                                }}
                                className="text-[10px] font-display font-black uppercase px-2.5 py-1"
                              >
                                Entries
                              </Button>
                            )}

                            {activeTab === 'ONGOING' && (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                icon={<Key className="w-3 h-3" />}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedRoomId(isRoomExpanded ? null : item.joiningId);
                                }}
                                className="text-[10px] font-display font-black uppercase px-2.5 py-1 shadow-purple-sm"
                              >
                                {isRoomExpanded ? 'Hide Room' : 'Show Room'}
                              </Button>
                            )}

                            {activeTab === 'COMPLETED' && (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(getMatchScoreboardHref(item.match.id));
                                }}
                                className="text-[10px] font-display font-black uppercase px-2.5 py-1 shadow-purple-sm"
                              >
                                View Results →
                              </Button>
                            )}

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                router.push(detailHref);
                              }}
                              className="text-[10px] font-display font-black uppercase text-purple-bright px-2 py-1"
                            >
                              Details →
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

