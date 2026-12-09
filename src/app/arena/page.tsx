'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Flame, Swords, Trophy, Users, Clock, AlertCircle, RefreshCw, ChevronRight, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { HeroCarousel } from '@/components/arena/HeroCarousel';
import { FeaturedTournamentSection } from '@/components/arena/FeaturedTournamentSection';
import { MyArenasCard } from '@/components/arena/MyArenasCard';
import { apiFetchWithDiagnostics } from '@/lib/api/config';
import { MobileApiTargetBar } from '@/components/mobile/MobileApiTargetBar';
import { isBRSoloMatch } from '@/lib/utils/matchUtils';
import { getMatchDetailHref, getMatchSlotsHref } from '@/lib/utils/matchRouting';

interface MatchItem {
  id: string;
  contestId: string;
  title: string;
  category?: string;
  bannerImage: string;
  gameMode: string;
  teamType?: string;
  matchType?: string;
  map: string;
  status: string;
  matchTime: string;
  entryFee: number;
  prizeAmount: number;
  perKillPrize: number | null;
  totalSlots: number;
  filledSlots: number;
  version: string;
  game?: {
    name: string;
    image: string;
    badge: string | null;
  };
  rules?: { ruleText: string }[];
}

interface ArenaGridCardConfig {
  id: string;
  name: string;
  badge: string;
  image: string;
  fallbackImage: string;
  isMyArenas?: boolean;
  filterFn: (match: MatchItem) => boolean;
}

const ARENA_CARDS: ArenaGridCardConfig[] = [
  {
    id: 'MY_ARENAS',
    name: 'My Arenas',
    badge: 'JOINED',
    image: '/assets/images/categories/all-arenas.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
    isMyArenas: true,
    filterFn: () => false,
  },
  {
    id: 'BR_SOLO',
    name: 'BR — Solo',
    badge: 'SOLO',
    image: '/assets/images/categories/br-solo.jpg',
    fallbackImage: '/assets/images/freefire/battle-royale.jpg',
    filterFn: (m) => m.category === 'BR_SOLO',
  },
  {
    id: 'BR_PER_KILL',
    name: 'BR — Per Kill',
    badge: 'BOUNTY',
    image: '/assets/images/categories/br-perkill.jpg',
    fallbackImage: '/assets/images/freefire/battle-royale.jpg',
    filterFn: (m) => m.category === 'BR_PER_KILL',
  },
  {
    id: 'NO_AUTO_AIM',
    name: 'No Auto Aim',
    badge: 'PRECISION',
    image: '/assets/images/categories/no-auto-aim.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
    filterFn: (m) => m.category === 'NO_AUTO_AIM',
  },
  {
    id: 'CS_1V1',
    name: 'CS — 1 V 1',
    badge: '1V1',
    image: '/assets/images/categories/cs-1v1.jpg',
    fallbackImage: '/assets/images/freefire/clash-squad.jpg',
    filterFn: (m) => m.category === 'CS_1V1',
  },
  {
    id: 'CS_2V2',
    name: 'CS — 2 V 2',
    badge: '2V2',
    image: '/assets/images/categories/cs-2v2.jpg',
    fallbackImage: '/assets/images/freefire/clash-squad.jpg',
    filterFn: (m) => m.category === 'CS_2V2',
  },
  {
    id: 'CS_4V4',
    name: 'CS — 4 V 4',
    badge: '4V4',
    image: '/assets/images/categories/cs-4v4.jpg',
    fallbackImage: '/assets/images/freefire/clash-squad.jpg',
    filterFn: (m) => m.category === 'CS_4V4',
  },
  {
    id: 'LONE_WOLF_1V1',
    name: 'Lone Wolf — 1 V 1',
    badge: '1V1',
    image: '/assets/images/categories/lone-1v1.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
    filterFn: (m) => m.category === 'LONE_WOLF_1V1' || m.category === 'LONE_1V1',
  },
  {
    id: 'LONE_WOLF_2V2',
    name: 'Lone Wolf — 2 V 2',
    badge: '2V2',
    image: '/assets/images/categories/lone-2v2.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
    filterFn: (m) => m.category === 'LONE_WOLF_2V2' || m.category === 'LONE_2V2',
  },
];

type StatusFilterType = 'ONGOING' | 'UPCOMING' | 'COMPLETED';

function ArenaMatchesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('UPCOMING');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const viewParam = searchParams.get('view');
  const categoryParam = searchParams.get('category');

  const isMyArenasView = viewParam === 'my-arenas';
  const selectedCategory =
    !isMyArenasView && categoryParam
      ? ARENA_CARDS.find((c) => {
          if (c.isMyArenas) return false;
          if (c.id === categoryParam) return true;
          if (c.id === 'LONE_WOLF_2V2' && categoryParam === 'LONE_2V2') return true;
          if (c.id === 'LONE_WOLF_1V1' && categoryParam === 'LONE_1V1') return true;
          return false;
        }) || null
      : null;

  const handleSelectCard = (card: ArenaGridCardConfig) => {
    if (card.isMyArenas) {
      router.push('/arena?view=my-arenas');
    } else {
      router.push(`/arena?category=${card.id}`);
    }
  };

  const handleBackToHub = () => {
    router.push('/arena');
  };

  const fetchMatches = useCallback(
    async (catId: string = selectedCategory?.id || '', status: string = statusFilter) => {
      if (!catId) return;
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.append('category', catId);
        if (status) {
          params.append('status', status);
        }
        const endpoint = `/api/v1/matches?${params.toString()}`;
        const result = await apiFetchWithDiagnostics<{
          success: boolean;
          data?: MatchItem[];
          error?: { message?: string };
        }>(endpoint, { method: 'GET', cache: 'no-store' }, 10000);

        if (result.ok && result.data?.success && Array.isArray(result.data.data)) {
          setMatches(result.data.data);
        } else {
          const statusTag = result.status ? ` HTTP ${result.status}` : '';
          const detail =
            result.error ||
            result.data?.error?.message ||
            'Failed to load tournament fixtures.';
          setError(`[${result.diagnostic.category}${statusTag}] ${detail}`);
        }
      } catch (err: any) {
        setError(err?.message || 'Unable to connect to game servers. Please check your network.');
      } finally {
        setLoading(false);
      }
    },
    [selectedCategory?.id, statusFilter]
  );

  useEffect(() => {
    if (selectedCategory) {
      fetchMatches(selectedCategory.id, statusFilter);
    }
  }, [selectedCategory?.id, statusFilter, fetchMatches]);

  useEffect(() => {
    if (!selectedCategory) return;
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchMatches(selectedCategory.id, statusFilter);
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [selectedCategory?.id, statusFilter, fetchMatches]);

  const filteredMatches = selectedCategory
    ? matches.filter((m) => {
        if (statusFilter === 'ONGOING' && m.status !== 'ONGOING') return false;
        if (statusFilter === 'UPCOMING' && m.status !== 'UPCOMING') return false;
        if (statusFilter === 'COMPLETED' && m.status !== 'RESULTED') return false;
        return selectedCategory.filterFn(m);
      })
    : [];

  return (
    <div className="space-y-4">
      {/* ========================================================= */}
      {/* MODE 1: MAIN ARENA HUB (9-Card 3x3 Category Grid)         */}
      {/* ========================================================= */}
      {!isMyArenasView && selectedCategory === null && (
        <>
          <HeroCarousel />

          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs sm:text-sm font-display font-black uppercase text-void-200 tracking-wider flex items-center gap-2">
                <Flame className="w-4 h-4 text-purple-bright" />
                <span>Select Tournament Category</span>
              </span>
              <span className="text-[10px] sm:text-xs font-display text-purple-bright font-black uppercase bg-purple-brand/20 px-2.5 py-0.5 rounded-full border border-purple-brand/40">
                {ARENA_CARDS.length} Official Arenas
              </span>
            </div>

            {/* 3x3 on mobile, 3 cols on tablet/desktop */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3.5 md:gap-4">
              {ARENA_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleSelectCard(card)}
                  className={`group relative aspect-[4/3] sm:aspect-[16/10] md:aspect-[16/11] rounded-xl md:rounded-2xl overflow-hidden text-left transition-all duration-200 focus:outline-none border bg-void-850 hover:border-purple-brand hover:scale-[1.02] active:scale-[0.98] shadow-card-dark ${
                    card.isMyArenas
                      ? 'border-purple-brand/70 shadow-purple-sm'
                      : 'border-void-750/90'
                  }`}
                  aria-label={`Open ${card.name}`}
                >
                  <Image
                    src={card.image}
                    alt={card.name}
                    fill
                    sizes="(max-width: 640px) 33vw, 33vw"
                    className="object-cover object-center group-hover:scale-110 transition-transform duration-300 opacity-90"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = card.fallbackImage;
                    }}
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-void-950 via-void-950/65 to-void-950/20 group-hover:from-void-950/90 transition-opacity duration-200" />

                  <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 z-10">
                    <span
                      className={`text-[7px] sm:text-[9px] font-display font-extrabold px-1.5 sm:px-2 py-0.5 rounded-full uppercase tracking-wider backdrop-blur-sm border transition-colors ${
                        card.isMyArenas
                          ? 'bg-purple-brand text-white border-purple-bright/60'
                          : 'bg-void-900/85 text-void-200 border-void-700/60 group-hover:bg-purple-brand group-hover:text-white'
                      }`}
                    >
                      {card.badge}
                    </span>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-2 sm:p-3 z-10 flex flex-col justify-end">
                    <span className="font-display font-extrabold uppercase leading-tight text-[10px] sm:text-sm tracking-tight drop-shadow-md text-void-100 group-hover:text-white transition-colors">
                      {card.name}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <FeaturedTournamentSection />
        </>
      )}

      {/* ========================================================= */}
      {/* MODE 2: PERSONAL "MY ARENAS" JOINED MATCHES VIEW          */}
      {/* ========================================================= */}
      {isMyArenasView && (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between bg-void-900/90 p-2.5 rounded-xl border border-void-750 backdrop-blur-md">
            <button
              type="button"
              onClick={handleBackToHub}
              className="flex items-center gap-1.5 text-xs font-display font-extrabold text-void-300 hover:text-white transition-colors py-1 px-2.5 rounded-lg bg-void-800 border border-void-700 active:scale-95"
            >
              <ArrowLeft className="w-4 h-4 text-purple-bright" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-2">
              <span className="font-display font-black text-xs sm:text-sm uppercase tracking-wide text-white">
                My Arenas
              </span>
              <span className="text-[9px] font-display font-extrabold px-2 py-0.5 rounded uppercase tracking-wider bg-purple-brand text-white shadow-sm">
                JOINED
              </span>
            </div>
          </div>

          <MyArenasCard />
        </div>
      )}

      {/* ========================================================= */}
      {/* MODE 3: DEDICATED CATEGORY MATCH SCREEN                   */}
      {/* ========================================================= */}
      {!isMyArenasView && selectedCategory !== null && (
        <div className="space-y-3.5">
          {/* Top Bar Header with Back Button & Category Name */}
          <div className="flex items-center justify-between bg-void-900/90 p-2.5 rounded-xl border border-void-750 backdrop-blur-md">
            <button
              type="button"
              onClick={handleBackToHub}
              className="flex items-center gap-1.5 text-xs font-display font-extrabold text-void-300 hover:text-white transition-colors py-1 px-2.5 rounded-lg bg-void-800 border border-void-700 active:scale-95"
            >
              <ArrowLeft className="w-4 h-4 text-purple-bright" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-2">
              <span className="font-display font-black text-xs sm:text-sm uppercase tracking-wide text-white">
                {selectedCategory.name}
              </span>
              <span className="text-[9px] font-display font-extrabold px-2 py-0.5 rounded uppercase tracking-wider bg-purple-brand text-white shadow-sm">
                {selectedCategory.badge}
              </span>
            </div>
          </div>

          {/* Category Visual Banner Card */}
          <div className="relative w-full aspect-[21/8] md:aspect-[21/6] md:max-h-64 rounded-xl md:rounded-2xl overflow-hidden border border-void-750 bg-void-900 shadow-card-dark">
            <Image
              src={selectedCategory.image}
              alt={selectedCategory.name}
              fill
              sizes="(max-width: 768px) 100vw, 1200px"
              className="object-cover object-center"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = selectedCategory.fallbackImage;
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-void-950 via-void-950/60 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-3 sm:p-5 z-10">
              <div className="text-[10px] sm:text-xs font-display font-black uppercase text-purple-bright tracking-wider">
                Category Arena
              </div>
              <h2 className="font-display font-black text-base sm:text-xl md:text-2xl text-white uppercase leading-tight drop-shadow-md">
                {selectedCategory.name}
              </h2>
            </div>
          </div>

          {/* Category-Specific Lifecycle Status Selector (ONGOING | UPCOMING | COMPLETED) */}
          <div className="flex items-center">
            <div className="grid grid-cols-3 sm:inline-flex sm:w-auto gap-1 p-1 bg-void-900 rounded-xl border border-void-750 text-xs font-display font-bold">
              {(
                [
                  { id: 'ONGOING', label: 'Ongoing' },
                  { id: 'UPCOMING', label: 'Upcoming' },
                  { id: 'COMPLETED', label: 'Completed' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`py-2 px-3 sm:px-6 rounded-lg uppercase tracking-wider text-[10px] sm:text-xs transition-all flex items-center justify-center gap-1.5 ${
                    statusFilter === tab.id
                      ? 'bg-purple-brand text-white shadow-purple-sm'
                      : 'text-void-400 hover:text-void-200'
                  }`}
                >
                  {tab.id === 'ONGOING' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-status-success inline-block animate-pulse shrink-0" />
                  )}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Loading Skeleton State */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="p-4 rounded-xl bg-void-850 border border-void-700 animate-pulse flex flex-col gap-3"
                >
                  <div className="h-4 bg-void-700 rounded w-2/3" />
                  <div className="h-28 bg-void-800 rounded w-full" />
                  <div className="h-3 bg-void-700 rounded w-1/3" />
                </div>
              ))}
            </div>
          )}

          {/* Error State with Retry Connection Button */}
          {!loading && error && (
            <div className="p-8 rounded-2xl bg-void-850 border border-status-danger/40 text-center flex flex-col items-center max-w-md mx-auto my-6">
              <AlertCircle className="w-10 h-10 text-status-danger mb-3" />
              <p className="font-display font-bold text-sm text-void-100 uppercase">
                Failed to load tournaments
              </p>
              <p className="text-xs text-void-300 mt-1 mb-4 break-all">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchMatches()}
                icon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Retry Connection
              </Button>
              <MobileApiTargetBar onRetry={() => fetchMatches()} />
            </div>
          )}

          {/* Context-Aware Empty Category State */}
          {!loading && !error && filteredMatches.length === 0 && (
            <div className="p-12 rounded-2xl bg-void-850 border border-void-700 text-center max-w-lg mx-auto my-6">
              <Swords className="w-12 h-12 text-void-500 mx-auto mb-3 opacity-50" />
              <h3 className="font-display font-black text-sm sm:text-base text-void-200 uppercase">
                No {statusFilter.toLowerCase()} fixtures
              </h3>
              <p className="text-xs text-void-400 mt-1.5">
                There are currently no {statusFilter.toLowerCase()} matches in{' '}
                <span className="text-purple-bright font-bold">{selectedCategory.name}</span>.
              </p>
            </div>
          )}

          {/* Matches List inside Category Screen: Responsive Grid */}
          {!loading && !error && filteredMatches.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
              {filteredMatches.map((match) => {
                const fillPct = Math.round((match.filledSlots / match.totalSlots) * 100);
                const cardImage =
                  match.bannerImage || match.game?.image || '/assets/images/freefire/battle-royale.jpg';
                const isOngoing = match.status === 'ONGOING';
                const isCompleted = match.status === 'RESULTED';
                const detailHref = getMatchDetailHref(match.id);
                const joinHref = getMatchSlotsHref(match.id);

                return (
                  <div
                    key={match.id}
                    onClick={() => router.push(detailHref)}
                    className="group rounded-xl md:rounded-2xl overflow-hidden bg-void-850 border border-void-700 hover:border-purple-brand/70 transition-all duration-200 shadow-card-dark flex flex-col justify-between cursor-pointer active:scale-[0.99] hover:shadow-purple-sm"
                  >
                    {/* Match Header Artwork & Badges */}
                    <div className="relative w-full aspect-[16/7] md:aspect-[16/8] overflow-hidden bg-void-900 block">
                      <Image
                        src={cardImage}
                        alt={match.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-void-850 via-void-850/40 to-void-950/60" />

                      <div className="absolute inset-x-0 top-0 p-2.5 flex items-center justify-between z-10">
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-void-900/85 backdrop-blur-md border border-purple-brand/50">
                          <span
                            className={`w-1.5 h-1.5 rounded-full inline-block ${
                              isOngoing
                                ? 'bg-status-warning animate-pulse'
                                : isCompleted
                                ? 'bg-status-success'
                                : 'bg-status-success inline-block animate-pulse'
                            }`}
                          />
                          <span className="text-[9px] font-display font-extrabold uppercase text-purple-bright">
                            {match.gameMode.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div className="px-2 py-0.5 rounded-full bg-void-900/85 backdrop-blur-md border border-void-700 text-[9px] font-display font-bold text-void-200 uppercase">
                          {match.map}
                        </div>
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-2.5 z-10">
                        <h3 className="font-display font-black text-sm text-white uppercase leading-tight drop-shadow-md truncate">
                          {match.title}
                        </h3>
                      </div>
                    </div>

                    {/* Match Body Details */}
                    <div className="p-3 space-y-3">
                      <div className="grid grid-cols-3 gap-2 text-center p-2 rounded-lg bg-void-900/70 border border-void-800">
                        <div>
                          <div className="text-[9px] font-display font-bold uppercase text-void-400">
                            Prize Pool
                          </div>
                          <div className="font-display font-black text-xs text-status-success flex items-center justify-center gap-0.5">
                            <Trophy className="w-3 h-3" />
                            <span>₹{match.prizeAmount.toLocaleString('en-IN')}</span>
                          </div>
                        </div>

                        <div className="border-x border-void-800">
                          <div className="text-[9px] font-display font-bold uppercase text-void-400">
                            Per Kill
                          </div>
                          <div className="font-display font-black text-xs text-purple-highlight">
                            {match.perKillPrize ? `₹${match.perKillPrize}` : '—'}
                          </div>
                        </div>

                        <div>
                          <div className="text-[9px] font-display font-bold uppercase text-void-400">
                            Entry Fee
                          </div>
                          <div className="font-display font-black text-xs text-void-100">
                            {match.entryFee === 0 ? 'FREE' : `₹${match.entryFee}`}
                          </div>
                        </div>
                      </div>

                      {/* Slot Progress */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-display font-bold">
                          <span className="text-void-300 flex items-center gap-1">
                            <Users className="w-3 h-3 text-purple-bright" />
                            <span>
                              {match.filledSlots} / {match.totalSlots} Slots
                            </span>
                          </span>
                          <span className="text-void-400">{fillPct}% Full</span>
                        </div>
                        <div className="w-full h-1.5 bg-void-950 rounded-full overflow-hidden p-0.5 border border-void-750">
                          <div
                            className="h-full bg-purple-bright rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(100, Math.max(4, fillPct))}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-1.5 text-[10px] text-void-300 font-display font-semibold">
                          <Clock className="w-3 h-3 text-void-400" />
                          <span>{match.matchTime}</span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(isBRSoloMatch(match) ? detailHref : joinHref);
                          }}
                          className="relative inline-flex items-center justify-center font-display font-black tracking-wider uppercase transition-all duration-200 rounded-md text-[10px] px-3.5 py-1.5 text-white bg-purple-brand hover:bg-purple-hover active:scale-95 border border-purple-bright/40 shadow-purple-sm z-10"
                        >
                          <span>
                            {isOngoing
                              ? 'WATCH / LIVE'
                              : isCompleted
                              ? 'VIEW RESULT'
                              : isBRSoloMatch(match)
                              ? 'MATCH DETAILS'
                              : 'JOIN MATCH'}
                          </span>
                          <ChevronRight className="w-3 h-3 ml-0.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ArenaMatchesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-center text-xs text-void-300 font-display uppercase animate-pulse">
          Loading Arena Fixtures...
        </div>
      }
    >
      <ArenaMatchesContent />
    </React.Suspense>
  );
}
