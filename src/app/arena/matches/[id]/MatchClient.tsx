'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Trophy,
  ShieldCheck,
  Clock,
  Users,
  Lock,
  Unlock,
  Copy,
  Check,
  AlertCircle,
  RefreshCw,
  Flame,
  Swords,
  ChevronRight,
  ExternalLink,
  Sparkles,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { getApiUrl } from '@/lib/api/config';
import { isBRSoloMatch } from '@/lib/utils/matchUtils';
import { resolveMatchId, getMatchDetailHref, getMatchSlotsHref, getMatchEntriesHref, getMatchScoreboardHref } from '@/lib/utils/matchRouting';
import { getAuthoritativeMatchStartMs } from '@/lib/time/ist';

interface MatchDetailsData {
  match: {
    id: string;
    contestId: string;
    category?: string;
    bannerImage: string;
    title: string;
    gameMode: string;
    teamType: string;
    matchType?: string;
    map: string;
    status: string;
    matchDate: string;
    matchTime: string;
    registrationStart?: string;
    registrationEnd?: string;
    entryFee: number;
    prizeAmount: number;
    perKillPrize: number | null;
    totalSlots: number;
    filledSlots: number;
    version: string;
    prizeDistribution: any[];
    rules: Array<{ id: string; ruleText: string; displayOrder: number }>;
    game?: {
      name: string;
      image?: string;
    };
  };
  roomAccess: {
    isUnlocked: boolean;
    credentials: { roomId: string; roomPassword: string } | null;
    eligibility: {
      isEligible: boolean;
      reason?: string;
      countdownSeconds?: number;
    };
    userHasConfirmedJoining: boolean;
    userJoining?: {
      id: string;
      slotNumber?: number;
      inGameName?: string;
      inGameId?: string;
    } | null;
  };
}

export default function MatchClient({ params }: { params?: { id?: string } }) {
  const router = useRouter();
  const { accessToken, user } = useAuth();

  // Dynamically resolve actual match ID from URL query params, path, or params prop
  const [matchId, setMatchId] = useState<string>(() => resolveMatchId(params?.id));

  useEffect(() => {
    const resolved = resolveMatchId(params?.id);
    if (resolved) {
      setMatchId(resolved);
    }
  }, [params?.id]);

  const [data, setData] = useState<MatchDetailsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showAllRules, setShowAllRules] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Live Countdown State
  const [timeLeft, setTimeLeft] = useState<{
    hours: number;
    minutes: number;
    seconds: number;
    isPast: boolean;
  }>({ hours: 0, minutes: 0, seconds: 0, isPast: false });

  const fetchDetails = async () => {
    const idToFetch = matchId || params?.id;
    if (!idToFetch) return;

    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {};
      if (accessToken) {
        headers['Authorization'] = `Bearer ${accessToken}`;
      }
      const res = await fetch(getApiUrl(`/api/v1/matches/${idToFetch}`), {
        headers,
        cache: 'no-store',
      });
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      } else {
        setError(json.error?.message || 'Match details not found.');
      }
    } catch {
      setError('Network connection error. Unable to fetch match details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [matchId, accessToken]);

  useEffect(() => {
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchDetails();
      }
    };
    window.addEventListener('focus', fetchDetails);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', fetchDetails);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [matchId, accessToken]);

  // Live countdown timer calculation (strictly IST Asia/Kolkata)
  useEffect(() => {
    if (!data?.match?.matchDate) return;

    const targetDate = getAuthoritativeMatchStartMs({
      matchDate: data.match.matchDate,
      matchTime: data.match.matchTime,
    });
    let syncedOnZero = false;

    const updateTimer = () => {
      const now = Date.now();
      const diff = targetDate - now;

      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0, isPast: true });
        if (!syncedOnZero && data.match.status === 'UPCOMING') {
          syncedOnZero = true;
          fetchDetails();
        }
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft({ hours, minutes, seconds, isPast: false });
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [data?.match?.matchDate, data?.match?.matchTime, data?.match?.status]);

  const copyToClipboard = (text: string, field: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/arena?category=BR_SOLO');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse py-4 max-w-lg mx-auto">
        <div className="h-8 bg-void-850 rounded-xl w-1/2" />
        <div className="h-44 bg-void-850 rounded-2xl" />
        <div className="h-32 bg-void-850 rounded-2xl" />
        <div className="h-40 bg-void-850 rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-void-850 border border-status-danger/40 text-center my-8 max-w-lg mx-auto shadow-2xl">
        <AlertCircle className="w-10 h-10 text-status-danger mx-auto mb-3" />
        <h3 className="font-display font-black text-sm text-void-100 uppercase tracking-wide">
          Match Load Error
        </h3>
        <p className="text-xs text-void-300 mt-1 mb-4">{error || 'Unable to retrieve match details.'}</p>
        <Button variant="outline" size="sm" onClick={handleBack}>
          Back to Matches
        </Button>
      </div>
    );
  }

  const { match, roomAccess } = data;
  const fillPct = Math.round((match.filledSlots / match.totalSlots) * 100);
  const isFull = match.filledSlots >= match.totalSlots;
  const isCompleted = match.status === 'RESULTED' || match.status === 'COMPLETED';
  const isConcluded = isCompleted;
  const isCancelled = match.status === 'CANCELLED';
  const isOngoing =
    match.status === 'ONGOING' ||
    (match.status === 'UPCOMING' && timeLeft.isPast);
  const bannerSrc =
    !imageError && match.bannerImage
      ? match.bannerImage
      : match.game?.image || '/assets/images/freefire/battle-royale.jpg';

  const visibleRules = showAllRules ? match.rules : match.rules.slice(0, 4);

  // Format date nicely in IST
  const matchDateTime = new Date(
    getAuthoritativeMatchStartMs({ matchDate: match.matchDate, matchTime: match.matchTime })
  );
  const formattedDate = matchDateTime.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const categoryLabels: Record<string, string> = {
    BR_SOLO: 'BR SOLO',
    BR_PER_KILL: 'BR PER KILL',
    NO_AUTO_AIM: 'NO AUTO AIM',
    CS_1V1: 'CS 1V1',
    CS_2V2: 'CS 2V2',
    CS_4V4: 'CS 4V4',
    LONE_WOLF_1V1: 'LONE WOLF 1V1',
    LONE_WOLF_2V2: 'LONE WOLF 2V2',
  };
  const modeLabel =
    (match.category && categoryLabels[match.category]) ||
    match.gameMode.replace(/_/g, ' ').replace(/\b(SOLO|DUO|SQUAD)\b/i, '').trim() ||
    'BATTLE ROYALE';
  const bannerModeBadge =
    modeLabel === `BR ${match.teamType}`
      ? `BATTLE ROYALE • ${match.teamType}`
      : `${modeLabel} • ${match.teamType}`;

  const renderStickyMobileBar = () => {
    if (isConcluded) {
      return (
        <Link href={getMatchScoreboardHref(match.id)} className="block w-full">
          <Button
            variant="primary"
            size="lg"
            className="w-full shadow-purple-md text-xs font-black uppercase tracking-wider"
          >
            VIEW FINAL RESULTS →
          </Button>
        </Link>
      );
    }

    if (isCancelled) {
      return (
        <Button
          variant="outline"
          size="md"
          disabled
          className="w-full text-xs font-black uppercase text-status-danger border-status-danger/40 opacity-70"
        >
          {roomAccess.userHasConfirmedJoining ? 'MATCH CANCELLED • ENTRY REFUNDED' : 'MATCH CANCELLED'}
        </Button>
      );
    }

    if (!user) {
      return (
        <Link href={`/arena/auth/login?redirect=${encodeURIComponent(getMatchDetailHref(match.id))}`} className="block w-full">
          <Button
            variant="primary"
            size="lg"
            className="w-full shadow-purple-md text-xs font-black uppercase tracking-wider"
          >
            SIGN IN TO JOIN MATCH
          </Button>
        </Link>
      );
    }

    if (roomAccess.userHasConfirmedJoining) {
      return (
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-status-success/15 border border-status-success/40 text-status-success text-[10px] font-display font-black uppercase tracking-wider">
              <Check className="w-3 h-3 shrink-0" />
              <span>SLOT #{roomAccess.userJoining?.slotNumber || 'CONFIRMED'} CONFIRMED</span>
            </span>
          </div>
          <Link href={getMatchEntriesHref(match.id)} className="shrink-0">
            <Button
              variant="outline"
              size="md"
              className="text-xs font-black uppercase text-status-success border-status-success/50 px-3.5"
            >
              VIEW MY SLOT
            </Button>
          </Link>
        </div>
      );
    }

    if (isOngoing) {
      return (
        <Button
          variant="primary"
          size="md"
          disabled
          className="w-full text-xs font-black uppercase bg-status-warning text-void-950 shadow-none"
        >
          REGISTRATION CLOSED — MATCH LIVE
        </Button>
      );
    }

    if (isFull) {
      return (
        <Button
          variant="outline"
          size="md"
          disabled
          className="w-full text-xs font-black uppercase text-status-danger border-status-danger/40 opacity-70"
        >
          LOBBY FULL
        </Button>
      );
    }

    return (
      <div className="flex items-center justify-between gap-3">
        <div className="shrink-0">
          <span className="text-[10px] font-display font-bold uppercase text-void-400 block leading-none">
            Entry Fee
          </span>
          <span className="font-display font-black text-sm text-white">
            {match.entryFee === 0 ? 'FREE Entry' : `₹${match.entryFee} Entry`}
          </span>
        </div>
        <Link href={getMatchSlotsHref(match.id)} className="flex-1">
          <button
            type="button"
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-brand to-purple-bright text-white font-display font-black text-xs uppercase tracking-wider shadow-purple-md active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>JOIN MATCH — SELECT SLOT →</span>
          </button>
        </Link>
      </div>
    );
  };

  const renderActionButtons = () => {
    if (isConcluded) {
      return (
        <Link href={getMatchScoreboardHref(match.id)} className="block w-full">
          <Button
            variant="primary"
            size="lg"
            className="w-full shadow-purple-md text-xs font-black uppercase tracking-wider"
          >
            VIEW FINAL RESULTS →
          </Button>
        </Link>
      );
    }

    if (isCancelled) {
      return (
        <Button
          variant="outline"
          size="lg"
          disabled
          className="w-full text-xs font-black uppercase text-status-danger border-status-danger/40 opacity-70"
        >
          {roomAccess.userHasConfirmedJoining ? 'Match Cancelled • Entry Refunded' : 'Match Cancelled'}
        </Button>
      );
    }

    if (!user) {
      return (
        <Link href={`/arena/auth/login?redirect=${encodeURIComponent(getMatchDetailHref(match.id))}`} className="block w-full">
          <Button
            variant="primary"
            size="lg"
            className="w-full shadow-purple-md text-xs sm:text-sm font-black uppercase tracking-wider"
          >
            Sign In to Join Match (₹{match.entryFee})
          </Button>
        </Link>
      );
    }

    if (roomAccess.userHasConfirmedJoining) {
      return (
        <Link href={getMatchEntriesHref(match.id)} className="block w-full">
          <Button
            variant="outline"
            size="md"
            className="w-full text-xs font-black uppercase text-status-success border-status-success/50"
          >
            <Check className="w-4 h-4 mr-1 text-status-success" />
            <span>
              Slot #{roomAccess.userJoining?.slotNumber || 'Confirmed'} Joined — View My Slot
            </span>
          </Button>
        </Link>
      );
    }

    if (isOngoing) {
      return (
        <Button
          variant="primary"
          size="lg"
          disabled
          className="w-full text-xs font-black uppercase bg-status-warning text-void-950 shadow-none"
        >
          Match Live in Custom Room
        </Button>
      );
    }

    if (isFull) {
      return (
        <Button
          variant="outline"
          size="lg"
          disabled
          className="w-full text-xs font-black uppercase text-status-danger border-status-danger/40 opacity-70"
        >
          Match Full ({match.filledSlots}/{match.totalSlots} Contenders)
        </Button>
      );
    }

    return (
      <Link href={getMatchSlotsHref(match.id)} className="block w-full">
        <Button
          variant="primary"
          size="lg"
          className="w-full shadow-purple-md text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-1.5"
        >
          <span>Select Slot & Join Match</span>
          <span className="text-purple-highlight bg-void-950/40 px-2 py-0.5 rounded border border-purple-bright/40 text-xs">
            {match.entryFee === 0 ? 'FREE' : `₹${match.entryFee}`}
          </span>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </Link>
    );
  };

  return (
    <div className="space-y-3 pb-36 md:pb-10 w-full max-w-lg lg:max-w-6xl mx-auto px-3.5 sm:px-4">
      {/* ========================================================= */}
      {/* 1. TOP NAVIGATION BAR                                     */}
      {/* ========================================================= */}
      <div className="flex items-center justify-between bg-void-900/90 p-2.5 rounded-xl border border-void-750 backdrop-blur-md sticky top-0 z-40">
        <button
          onClick={handleBack}
          className="flex items-center gap-1.5 text-xs font-display font-extrabold text-void-300 hover:text-white transition-colors px-2.5 py-1.5 rounded-lg bg-void-800 border border-void-700 active:scale-95 cursor-pointer shrink-0"
          aria-label="Go back to match listing"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-purple-bright" />
          <span>Back</span>
        </button>

        <div className="text-right min-w-0 flex-1 ml-3">
          <div className="flex items-center justify-end gap-1.5">
            <span className="text-[10px] font-display font-bold uppercase px-2.5 py-0.5 rounded bg-purple-brand/30 text-purple-bright border border-purple-brand/40 truncate">
              {modeLabel}
            </span>
            <span className="text-[10px] font-mono text-void-400 shrink-0">
              #{match.contestId || match.id.slice(0, 8)}
            </span>
          </div>
          <h1 className="font-display font-black text-xs sm:text-sm text-white uppercase truncate mt-0.5">
            {match.title}
          </h1>
        </div>
      </div>

      {/* Main Grid: 2-column layout on Desktop (lg:), single-column stacked on Mobile */}
      <div className="lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start space-y-3 lg:space-y-0">
        {/* Left Column: Media, Countdown, Room Credentials & Rules */}
        <div className="lg:col-span-7 space-y-3">
          {/* ========================================================= */}
          {/* 2. MATCH BANNER                                           */}
          {/* ========================================================= */}
          <div className="relative w-full aspect-[16/8] sm:aspect-[21/9] lg:aspect-[16/9] rounded-2xl overflow-hidden bg-void-950 border border-void-750 shadow-card-dark group">
            <Image
              src={bannerSrc}
              alt={match.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 60vw, 750px"
              className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
              onError={() => setImageError(true)}
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-void-950 via-void-950/40 to-transparent" />

            {/* Top Badges */}
            <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 z-10">
              <span className="text-[10px] font-display font-bold tracking-wider uppercase px-2.5 py-1 rounded-full bg-void-900/90 text-purple-bright backdrop-blur-md border border-purple-brand/50 flex items-center gap-1 shadow-sm whitespace-nowrap">
                <Flame className="w-3 h-3 text-purple-bright shrink-0" />
                <span>{bannerModeBadge}</span>
              </span>

              {(isOngoing || isCompleted || isCancelled || fillPct >= 90) && (
                <span
                  className={`text-[10px] font-display font-bold tracking-wider uppercase px-2.5 py-1 rounded-full backdrop-blur-md whitespace-nowrap ${
                    isOngoing
                      ? 'bg-status-warning/90 text-void-950 animate-pulse'
                      : isCompleted
                      ? 'bg-void-700/90 text-void-200'
                      : isCancelled
                      ? 'bg-status-danger/90 text-white'
                      : 'bg-status-danger/90 text-white animate-pulse'
                  }`}
                >
                  {isOngoing
                    ? 'LIVE NOW'
                    : isCompleted
                    ? 'RESULTED'
                    : isCancelled
                    ? 'CANCELLED'
                    : 'FILLING FAST'}
                </span>
              )}
            </div>

            {/* Bottom Banner Title Overlay */}
            <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 z-10">
              <div className="text-[10px] sm:text-xs font-display font-bold uppercase text-purple-bright tracking-wider">
                {match.map} • {match.version || 'Mobile Only'}
              </div>
              <h2 className="font-display font-black text-lg sm:text-2xl text-white uppercase leading-tight drop-shadow-md">
                {match.title}
              </h2>
            </div>
          </div>

          {/* ========================================================= */}
          {/* 3. COUNTDOWN / MATCH STATUS BAR                           */}
          {/* ========================================================= */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-void-900 via-void-850 to-void-900 border border-purple-brand/50 shadow-purple-sm">
            {match.status === 'UPCOMING' && !timeLeft.isPast ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-purple-bright animate-spin-slow" />
                  <div>
                    <span className="text-[9px] font-display font-bold uppercase text-void-400 block tracking-wider">
                      Match Starts In
                    </span>
                    <span className="text-[10px] font-display text-void-300">
                      {formattedDate} @ {match.matchTime}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 font-mono font-black text-sm sm:text-base text-purple-highlight bg-void-950/80 px-3 py-1.5 rounded-xl border border-purple-brand/40 shadow-inner">
                  <span>{String(timeLeft.hours).padStart(2, '0')}h</span>
                  <span className="text-purple-bright">:</span>
                  <span>{String(timeLeft.minutes).padStart(2, '0')}m</span>
                  <span className="text-purple-bright">:</span>
                  <span className="text-white">{String(timeLeft.seconds).padStart(2, '0')}s</span>
                </div>
              </div>
            ) : isOngoing ? (
              <div className="flex items-center justify-between text-status-warning">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-status-warning animate-pulse inline-block" />
                  <span className="font-display font-black text-xs uppercase tracking-wider">
                    Match Currently Live in Custom Room
                  </span>
                </div>
                <span className="text-[10px] font-display font-bold text-void-300">{match.matchTime}</span>
              </div>
            ) : isCompleted ? (
              <div className="flex items-center justify-between text-status-success">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-status-success" />
                  <span className="font-display font-black text-xs uppercase tracking-wider">
                    Match Finalized & Results Published
                  </span>
                </div>
                <Link href="/arena/results">
                  <span className="text-[10px] font-display font-bold underline hover:text-white">
                    View Winners →
                  </span>
                </Link>
              </div>
            ) : isCancelled ? (
              <div className="flex items-center gap-2 text-status-danger text-xs font-display font-bold uppercase">
                <AlertCircle className="w-4 h-4 text-status-danger" />
                <span>Match Cancelled by Administrator (Refunded)</span>
              </div>
            ) : (
              <div className="flex items-center justify-between text-xs font-display text-void-300">
                <span>Scheduled Start: {formattedDate} @ {match.matchTime}</span>
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* 5. AUTHORITATIVE ROOM CREDENTIALS CARD                    */}
          {/* ========================================================= */}
          <div className="rounded-2xl p-3.5 sm:p-5 bg-void-850 border border-void-700/80 shadow-card-dark">
            <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-void-750">
              <div className="flex items-center gap-2">
                {roomAccess.isUnlocked ? (
                  <Unlock className="w-4 h-4 text-status-success" />
                ) : (
                  <Lock className="w-4 h-4 text-purple-bright" />
                )}
                <h3 className="font-display font-extrabold text-xs sm:text-sm uppercase tracking-wide text-void-100">
                  Custom Room Credentials
                </h3>
              </div>

              <span
                className={`text-[9px] font-display font-extrabold uppercase px-2 py-0.5 rounded ${
                  roomAccess.isUnlocked
                    ? 'bg-status-success/20 text-status-success border border-status-success/40'
                    : 'bg-void-750 text-void-400 border border-void-700'
                }`}
              >
                {roomAccess.isUnlocked ? 'ROOM UNLOCKED' : 'LOCKED'}
              </span>
            </div>

            {roomAccess.isUnlocked && roomAccess.credentials ? (
              <div className="space-y-2 mt-2">
                <div className="p-2.5 rounded-xl bg-void-950 border border-void-700 flex items-center justify-between">
                  <div>
                    <span className="text-[8px] font-display uppercase tracking-wider text-void-400 block">
                      Custom Room ID
                    </span>
                    <span className="font-mono font-bold text-sm text-purple-highlight">
                      {roomAccess.credentials.roomId}
                    </span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(roomAccess.credentials!.roomId, 'roomId')}
                    className="p-1.5 rounded-lg bg-void-800 hover:bg-void-700 text-void-300 hover:text-white border border-void-700 active:scale-95 transition-all"
                    aria-label="Copy Room ID"
                  >
                    {copiedField === 'roomId' ? (
                      <Check className="w-4 h-4 text-status-success" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="p-2.5 rounded-xl bg-void-950 border border-void-700 flex items-center justify-between">
                  <div>
                    <span className="text-[8px] font-display uppercase tracking-wider text-void-400 block">
                      Room Password
                    </span>
                    <span className="font-mono font-bold text-sm text-purple-highlight">
                      {roomAccess.credentials.roomPassword}
                    </span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(roomAccess.credentials!.roomPassword, 'roomPass')}
                    className="p-1.5 rounded-lg bg-void-800 hover:bg-void-700 text-void-300 hover:text-white border border-void-700 active:scale-95 transition-all"
                    aria-label="Copy Room Password"
                  >
                    {copiedField === 'roomPass' ? (
                      <Check className="w-4 h-4 text-status-success" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-void-950/80 border border-void-800 text-center">
                <p className="text-xs text-void-300 leading-relaxed">
                  {roomAccess.eligibility.reason ||
                    'Credentials release automatically inside Void X Arena app 15 minutes before scheduled match start for confirmed slot holders.'}
                </p>
                {roomAccess.userHasConfirmedJoining && !isConcluded && !isCancelled && (
                  <div className="mt-2 p-1.5 rounded bg-status-success/10 border border-status-success/30 inline-block text-[10px] font-display font-bold text-status-success">
                    ✓ Confirmed Slot {roomAccess.userJoining?.slotNumber ? `#${roomAccess.userJoining.slotNumber}` : ''} Reserved on Your Account
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* 7. ABOUT THIS MATCH — RULES AND REGULATIONS                */}
          {/* ========================================================= */}
          <div className="rounded-2xl p-3.5 sm:p-5 bg-void-850 border border-void-700/80 shadow-card-dark text-xs space-y-3">
            <h3 className="font-display font-extrabold text-xs sm:text-sm uppercase tracking-wide text-void-100 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-status-success" />
              <span>About This Match — Rules & Regulations</span>
            </h3>

            <div className="space-y-2.5 pt-1">
              {visibleRules && visibleRules.length > 0 ? (
                visibleRules.map((rule, idx) => (
                  <div key={rule.id || idx} className="flex items-start gap-2 text-[11px] text-void-300 leading-relaxed">
                    <span className="w-4 h-4 rounded-full bg-purple-brand/20 border border-purple-brand/50 text-purple-bright flex items-center justify-center font-mono text-[9px] font-bold shrink-0 mt-0.5">
                      {rule.displayOrder || idx + 1}
                    </span>
                    <span>{rule.ruleText}</span>
                  </div>
                ))
              ) : (
                <div className="text-void-400 text-xs">
                  Standard Battle Royale solo tournament rules apply. No teaming, no emulators, and mobile devices only.
                </div>
              )}
            </div>

            {match.rules && match.rules.length > 4 && (
              <button
                onClick={() => setShowAllRules(!showAllRules)}
                className="text-[10px] font-display font-bold text-purple-bright hover:underline uppercase pt-1 block cursor-pointer"
              >
                {showAllRules ? 'Show Less Rules' : `+ Read All ${match.rules.length} Rules`}
              </button>
            )}

            <div className="pt-2 border-t border-void-750 flex items-center justify-between text-[10px]">
              <span className="text-void-400">Platform Anti-Cheat Active</span>
              <Link
                href="/arena/rules"
                className="text-purple-bright hover:underline font-display font-bold flex items-center gap-1"
              >
                <span>Fair Play Policies</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column (Sticky on Desktop): Metrics, Registration Card & Payout Matrix */}
        <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-20">
          {/* ========================================================= */}
          {/* 4. MATCH METRICS & CAPACITY MATRIX                         */}
          {/* ========================================================= */}
          <div className="p-3.5 sm:p-5 rounded-2xl bg-void-850 border border-void-750/90 shadow-card-dark space-y-3.5">
            <div className="grid grid-cols-3 gap-2 text-center divide-x divide-void-750">
              <div className="px-1">
                <span className="text-[10px] font-display font-bold uppercase text-void-400 block tracking-wider">
                  Total Prize Pool
                </span>
                <p className="font-display font-black text-base sm:text-lg text-status-success mt-0.5">
                  ₹{match.prizeAmount.toLocaleString()}
                </p>
                {Number(match.perKillPrize) > 0 ? (
                  <span className="text-[9px] text-purple-bright font-display font-bold block">
                    +₹{match.perKillPrize}/kill
                  </span>
                ) : (
                  <span className="text-[9px] text-void-400 font-display block">Placement Rewards</span>
                )}
              </div>

              <div className="px-1">
                <span className="text-[10px] font-display font-bold uppercase text-void-400 block tracking-wider">
                  Entry Fee
                </span>
                <p className="font-display font-black text-base sm:text-lg text-void-100 mt-0.5">
                  {match.entryFee === 0 ? 'FREE' : `₹${match.entryFee}`}
                </p>
                <span className="text-[9px] text-status-success font-medium block">Verified Slot</span>
              </div>

              <div className="px-1 min-w-0">
                <span className="text-[10px] font-display font-bold uppercase text-void-400 block tracking-wider">
                  Format / Map
                </span>
                <p className="font-display font-black text-base sm:text-lg text-purple-bright mt-0.5 truncate">
                  {match.map}
                </p>
                <span className="text-[9px] text-void-400 block truncate">
                  {match.teamType === 'SOLO'
                    ? `BR Solo 1v${Math.max(1, match.totalSlots - 1)}`
                    : `${match.teamType} • ${match.totalSlots} Slots`}
                </span>
              </div>
            </div>

            {/* Slot Progress Bar */}
            <div className="space-y-1.5 pt-1 border-t border-void-750/80">
              <div className="flex items-center justify-between text-[10px] font-display font-bold">
                <span className="text-void-300 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-purple-bright" />
                  <span>
                    {match.filledSlots} / {match.totalSlots}{' '}
                    {match.teamType === 'SOLO' ? 'Contenders Registered' : 'Team Slots Booked'}
                  </span>
                </span>
                <span className={fillPct >= 90 ? 'text-status-danger' : 'text-purple-bright'}>
                  {match.totalSlots - match.filledSlots} Slots Free ({fillPct}%)
                </span>
              </div>

              <div className="w-full h-2 bg-void-950 rounded-full overflow-hidden p-0.5 border border-void-750">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    fillPct >= 90
                      ? 'bg-status-danger'
                      : fillPct >= 50
                      ? 'bg-purple-brand'
                      : 'bg-purple-bright'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(4, fillPct))}%` }}
                />
              </div>
            </div>
          </div>

          {/* In-Page Registration CTA Card */}
          <div className="p-3.5 sm:p-5 rounded-2xl bg-gradient-to-br from-void-850 to-void-900 border border-purple-brand/50 shadow-purple-sm space-y-3">
            <div className="flex items-center justify-between border-b border-void-800 pb-2">
              <span className="text-xs sm:text-sm font-display font-extrabold uppercase tracking-wide text-void-200">
                Contender Registration
              </span>
              <span className="text-[10px] font-mono text-purple-bright font-bold">
                {match.filledSlots}/{match.totalSlots} Slots
              </span>
            </div>
            {renderActionButtons()}
          </div>

          {/* ========================================================= */}
          {/* 6. PRIZE DETAILS & DISTRIBUTION TABLE                     */}
          {/* ========================================================= */}
          <div className="rounded-2xl p-3.5 sm:p-5 bg-void-850 border border-void-700/80 shadow-card-dark text-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-xs sm:text-sm uppercase tracking-wide text-void-100 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-purple-bright" />
                <span>Prize Details & Distribution</span>
              </h3>

              <span className="text-[10px] font-display font-extrabold text-status-success bg-status-success/10 border border-status-success/30 px-2 py-0.5 rounded">
                Total ₹{match.prizeAmount.toLocaleString()}
              </span>
            </div>

            <div className="rounded-xl overflow-hidden border border-void-750 divide-y divide-void-800">
              <div className="grid grid-cols-2 p-2.5 bg-void-750 font-display font-bold text-void-300 text-[10px] uppercase tracking-wider">
                <span>Placement Rank / Objective</span>
                <span className="text-right">Prize Amount</span>
              </div>

              {Array.isArray(match.prizeDistribution) && match.prizeDistribution.length > 0 ? (
                match.prizeDistribution.map((item: any, idx: number) => {
                  const rankLabel =
                    typeof item === 'string'
                      ? item
                      : item.rank !== undefined
                      ? typeof item.rank === 'number'
                        ? `Rank #${item.rank}`
                        : String(item.rank)
                      : `Tier #${idx + 1}`;
                  const prizeVal =
                    typeof item === 'object'
                      ? item.amount !== undefined
                        ? String(item.amount)
                        : item.prize !== undefined
                        ? `₹${item.prize}`
                        : 'N/A'
                      : '';

                  return (
                    <div
                      key={idx}
                      className={`grid grid-cols-2 p-2.5 text-[11px] ${
                        idx === 0
                          ? 'bg-purple-brand/10 font-bold text-white'
                          : 'bg-void-950/60 text-void-200'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        {idx === 0 && <Trophy className="w-3.5 h-3.5 text-status-gold" />}
                        <span>{rankLabel}</span>
                      </span>
                      <span className="text-right font-display font-bold text-purple-highlight">
                        {prizeVal}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="p-3 text-center text-void-400 text-xs">
                  Winner rewards allocated according to official match standings.
                </div>
              )}

              {Number(match.perKillPrize) > 0 ? (
                <div className="grid grid-cols-2 p-2.5 bg-purple-brand/20 text-[11px] font-bold">
                  <span className="text-purple-bright">Per Kill Bounty</span>
                  <span className="text-right font-display font-black text-status-success">
                    ₹{match.perKillPrize} per kill
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 8. STICKY BOTTOM JOINING ACTION BAR (Mobile & Tablet)      */}
      {/* ========================================================= */}
      <div className="lg:hidden fixed bottom-[68px] left-0 right-0 z-30 px-3.5 py-2.5 bg-void-950/95 border-t border-void-750 backdrop-blur-md shadow-2xl">
        <div className="max-w-lg mx-auto">
          {renderStickyMobileBar()}
        </div>
      </div>
    </div>
  );
}
