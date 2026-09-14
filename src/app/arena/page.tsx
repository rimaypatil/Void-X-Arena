'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Flame, Swords, Trophy, Users, Clock, AlertCircle, RefreshCw, ChevronRight, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { HeroCarousel } from '@/components/arena/HeroCarousel';
import { FeaturedTournamentSection } from '@/components/arena/FeaturedTournamentSection';
import { getApiUrl } from '@/lib/api/config';

interface MatchItem {
  id: string;
  contestId: string;
  title: string;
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
  game: {
    name: string;
    image: string;
    badge: string | null;
  };
  rules?: { ruleText: string }[];
}

interface MatchCategoryConfig {
  id: string;
  name: string;
  badge: string;
  image: string;
  fallbackImage: string;
  filterFn: (match: MatchItem) => boolean;
}

const MATCH_CATEGORIES: MatchCategoryConfig[] = [
  {
    id: 'ALL',
    name: 'All Arenas',
    badge: 'ALL',
    image: '/assets/images/categories/all-arenas.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
    filterFn: () => true,
  },
  {
    id: 'BR_SOLO',
    name: 'BR — Solo',
    badge: 'SOLO',
    image: '/assets/images/categories/br-solo.jpg',
    fallbackImage: '/assets/images/freefire/battle-royale.jpg',
    filterFn: (m) => m.gameMode.includes('BATTLE_ROYALE') && (m.gameMode.includes('SOLO') || m.teamType === 'SOLO'),
  },
  {
    id: 'BR_PER_KILL',
    name: 'BR — Per Kill',
    badge: 'BOUNTY',
    image: '/assets/images/categories/br-perkill.jpg',
    fallbackImage: '/assets/images/freefire/battle-royale.jpg',
    filterFn: (m) =>
      m.gameMode.includes('BATTLE_ROYALE') &&
      ((m.perKillPrize !== null && m.perKillPrize > 0) ||
        m.matchType === 'PER_KILL' ||
        m.title.toLowerCase().includes('kill') ||
        m.title.toLowerCase().includes('bounty')),
  },
  {
    id: 'NO_AUTO_AIM',
    name: 'No Auto Aim',
    badge: 'PRECISION',
    image: '/assets/images/categories/no-auto-aim.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
    filterFn: (m) =>
      m.title.toLowerCase().includes('no auto aim') ||
      m.gameMode.includes('NO_AUTO_AIM') ||
      m.gameMode.includes('NO_AIM') ||
      Boolean(m.rules?.some((r) => r.ruleText.toLowerCase().includes('auto aim'))),
  },
  {
    id: 'CS_1V1',
    name: 'CS — 1 V 1',
    badge: '1V1',
    image: '/assets/images/categories/cs-1v1.jpg',
    fallbackImage: '/assets/images/freefire/clash-squad.jpg',
    filterFn: (m) => m.gameMode.includes('CLASH_SQUAD') && (m.gameMode.includes('1V1') || m.teamType === 'SOLO'),
  },
  {
    id: 'CS_2V2',
    name: 'CS — 2 V 2',
    badge: '2V2',
    image: '/assets/images/categories/cs-2v2.jpg',
    fallbackImage: '/assets/images/freefire/clash-squad.jpg',
    filterFn: (m) => m.gameMode.includes('CLASH_SQUAD') && (m.gameMode.includes('2V2') || m.teamType === 'DUO'),
  },
  {
    id: 'CS_4V4',
    name: 'CS — 4 V 4',
    badge: '4V4',
    image: '/assets/images/categories/cs-4v4.jpg',
    fallbackImage: '/assets/images/freefire/clash-squad.jpg',
    filterFn: (m) => m.gameMode.includes('CLASH_SQUAD') && (m.gameMode.includes('4V4') || m.teamType === 'SQUAD'),
  },
  {
    id: 'LONE_1V1',
    name: 'Lone Wolf — 1 V 1',
    badge: '1V1',
    image: '/assets/images/categories/lone-1v1.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
    filterFn: (m) => (m.gameMode.includes('LONE') || m.gameMode.includes('DUEL')) && (m.gameMode.includes('1V1') || m.teamType === 'SOLO'),
  },
  {
    id: 'LONE_2V2',
    name: 'Lone Wolf — 2 V 2',
    badge: '2V2',
    image: '/assets/images/categories/lone-2v2.jpg',
    fallbackImage: '/assets/images/freefire/esports.jpg',
    filterFn: (m) => (m.gameMode.includes('LONE') || m.gameMode.includes('DUEL')) && (m.gameMode.includes('2V2') || m.teamType === 'DUO'),
  },
];

type StatusFilterType = 'ONGOING' | 'UPCOMING' | 'COMPLETED';

function ArenaMatchesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('UPCOMING');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Derive active category from URL search params (?category=BR_SOLO)
  const categoryParam = searchParams.get('category');
  const selectedCategory = MATCH_CATEGORIES.find((c) => c.id === categoryParam) || null;

  const handleSelectCategory = (cat: MatchCategoryConfig) => {
    router.push(`/arena?category=${cat.id}`);
  };

  const handleBackToMatches = () => {
    router.push('/arena');
  };

  const fetchMatches = async () => {
    setLoading(true);
    setError(null);
    const targetUrl = getApiUrl('/api/v1/matches');
    try {
      const res = await fetch(targetUrl);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setMatches(json.data);
      } else {
        setError(json.error?.message || 'Failed to load tournament fixtures.');
      }
    } catch (err: any) {
      setError(err.message || 'Unable to connect to game servers. Please check your network.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, []);

  // Filter matches when a category is selected
  const filteredMatches = selectedCategory
    ? matches.filter((m) => {
        // 1. Lifecycle Status Filter
        if (statusFilter === 'ONGOING' && m.status !== 'ONGOING') return false;
        if (statusFilter === 'UPCOMING' && m.status !== 'UPCOMING') return false;
        if (statusFilter === 'COMPLETED' && m.status !== 'RESULTED') return false;

        // 2. Category Filter
        return selectedCategory.filterFn(m);
      })
    : [];

  return (
    <div className="space-y-4">
      {/* ========================================================= */}
      {/* MODE 1: MAIN MATCHES HUB (No category selected)          */}
      {/* ========================================================= */}
      {selectedCategory === null && (
        <>
          {/* Featured Admin-Controlled Arena Banner Carousel */}
          <HeroCarousel />

          {/* 3-Column Visual Category Hub Grid */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-display font-extrabold uppercase text-void-300 tracking-wider flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-purple-bright" />
                <span>Select Category</span>
              </span>
              <span className="text-[10px] font-display text-purple-bright font-bold uppercase bg-purple-brand/20 px-2 py-0.5 rounded border border-purple-brand/40">
                {MATCH_CATEGORIES.length} Categories
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
              {MATCH_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat)}
                  className="group relative aspect-[4/3.2] rounded-xl overflow-hidden text-left transition-all duration-200 focus:outline-none border border-void-750/90 bg-void-850 hover:border-purple-brand hover:scale-[1.02] active:scale-[0.98] shadow-card-dark"
                  aria-label={`Open category ${cat.name}`}
                >
                  {/* Card Image Background */}
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 768px) 33vw, 150px"
                    className="object-cover object-center group-hover:scale-110 transition-transform duration-300 opacity-90"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = cat.fallbackImage;
                    }}
                  />

                  {/* Dark Overlay Gradient for Text Contrast */}
                  <div className="absolute inset-0 bg-gradient-to-t from-void-950 via-void-950/70 to-void-950/20 group-hover:from-void-950/90 transition-opacity duration-200" />

                  {/* Category Badge Top Right */}
                  <div className="absolute top-1.5 right-1.5 z-10">
                    <span className="text-[8px] font-display font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider bg-void-900/80 text-void-300 backdrop-blur-sm border border-void-700/60 group-hover:bg-purple-brand group-hover:text-white transition-colors">
                      {cat.badge}
                    </span>
                  </div>

                  {/* Category Title Bottom */}
                  <div className="absolute inset-x-0 bottom-0 p-1.5 z-10 flex flex-col justify-end">
                    <span className="font-display font-extrabold uppercase leading-tight text-[10px] sm:text-[11px] tracking-tight drop-shadow-md text-void-100 group-hover:text-white transition-colors">
                      {cat.name}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Featured Admin-Controlled Promotional Tournament Section */}
          <FeaturedTournamentSection />
        </>
      )}

      {/* ========================================================= */}
      {/* MODE 2: DEDICATED CATEGORY MATCH SCREEN                   */}
      {/* ========================================================= */}
      {selectedCategory !== null && (
        <div className="space-y-3.5">
          {/* Top Bar Header with Back Button & Category Name */}
          <div className="flex items-center justify-between bg-void-900/90 p-2.5 rounded-xl border border-void-750 backdrop-blur-md">
            <button
              type="button"
              onClick={handleBackToMatches}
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
          <div className="relative w-full aspect-[21/8] rounded-xl overflow-hidden border border-void-750 bg-void-900 shadow-card-dark">
            <Image
              src={selectedCategory.image}
              alt={selectedCategory.name}
              fill
              sizes="(max-width: 768px) 100vw, 600px"
              className="object-cover object-center"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = selectedCategory.fallbackImage;
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-void-950 via-void-950/60 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-3 z-10">
              <div className="text-[10px] font-display font-bold uppercase text-purple-bright tracking-wider">
                Category Arena
              </div>
              <h2 className="font-display font-black text-base sm:text-lg text-white uppercase leading-tight drop-shadow-md">
                {selectedCategory.name}
              </h2>
            </div>
          </div>

          {/* Category-Specific Lifecycle Status Selector (ONGOING | UPCOMING | COMPLETED) */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-void-900 rounded-xl border border-void-750 text-xs font-display font-bold">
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
                className={`py-2 rounded-lg uppercase tracking-wider text-[10px] sm:text-[11px] transition-all flex items-center justify-center gap-1.5 ${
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

          {/* Loading Skeleton State */}
          {loading && (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="p-4 rounded-xl bg-void-850 border border-void-700 animate-pulse flex flex-col gap-3"
                >
                  <div className="h-4 bg-void-700 rounded w-2/3" />
                  <div className="h-10 bg-void-800 rounded w-full" />
                  <div className="h-3 bg-void-700 rounded w-1/3" />
                </div>
              ))}
            </div>
          )}

          {/* Error State with Retry Connection Button */}
          {!loading && error && (
            <div className="p-5 rounded-xl bg-void-850 border border-status-danger/40 text-center flex flex-col items-center">
              <AlertCircle className="w-8 h-8 text-status-danger mb-2" />
              <p className="font-display font-bold text-xs text-void-100 uppercase">
                Failed to load tournaments
              </p>
              <p className="text-[11px] text-void-300 mt-1 mb-3 break-all">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchMatches}
                icon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Retry Connection
              </Button>
            </div>
          )}

          {/* Context-Aware Empty Category State */}
          {!loading && !error && filteredMatches.length === 0 && (
            <div className="p-8 rounded-xl bg-void-850 border border-void-700 text-center">
              <Swords className="w-10 h-10 text-void-500 mx-auto mb-2 opacity-50" />
              <h3 className="font-display font-bold text-xs sm:text-sm text-void-200 uppercase">
                No {statusFilter.toLowerCase()} fixtures
              </h3>
              <p className="text-[11px] text-void-400 mt-1">
                There are currently no {statusFilter.toLowerCase()} matches in{' '}
                <span className="text-purple-bright font-bold">{selectedCategory.name}</span>.
              </p>
            </div>
          )}

          {/* Matches List inside Category Screen */}
          {!loading && !error && filteredMatches.length > 0 && (
            <div className="space-y-3">
              {filteredMatches.map((match) => {
                const fillPct = Math.round((match.filledSlots / match.totalSlots) * 100);
                const cardImage =
                  match.bannerImage || match.game?.image || '/assets/images/freefire/battle-royale.jpg';
                const isOngoing = match.status === 'ONGOING';
                const isCompleted = match.status === 'RESULTED';

                return (
                  <div
                    key={match.id}
                    className="group rounded-xl overflow-hidden bg-void-850 border border-void-700 hover:border-purple-brand/70 transition-all duration-200 shadow-card-dark flex flex-col"
                  >
                    {/* Match Header Artwork & Badges */}
                    <div className="relative w-full aspect-[16/7] overflow-hidden bg-void-900">
                      <Image
                        src={cardImage}
                        alt={match.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 450px"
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

                        <div className="flex items-center gap-1">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-display font-black uppercase tracking-wider ${
                              isOngoing
                                ? 'bg-status-warning text-void-950'
                                : isCompleted
                                ? 'bg-void-700 text-void-300'
                                : fillPct >= 90
                                ? 'bg-status-danger text-white animate-pulse'
                                : 'bg-purple-brand text-white'
                            }`}
                          >
                            {isOngoing
                              ? 'LIVE NOW'
                              : isCompleted
                              ? 'RESULTED'
                              : fillPct >= 90
                              ? 'FILLING FAST'
                              : 'OPEN'}
                          </span>
                        </div>
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-3 z-10">
                        <div className="text-[10px] font-display font-bold text-void-300 uppercase tracking-wide">
                          {match.map} • {match.version}
                        </div>
                        <h3 className="font-display font-black text-sm sm:text-base text-white leading-tight uppercase group-hover:text-purple-bright transition-colors line-clamp-1">
                          {match.title}
                        </h3>
                      </div>
                    </div>

                    {/* Match Stats Grid */}
                    <div className="p-3 grid grid-cols-3 gap-2 bg-void-900/60 border-y border-void-750/70 text-center">
                      <div>
                        <div className="text-[9px] font-display font-bold text-void-400 uppercase tracking-wider">
                          Prize Pool
                        </div>
                        <div className="font-display font-black text-xs sm:text-sm text-status-success flex items-center justify-center gap-0.5">
                          <span>₹{match.prizeAmount.toLocaleString()}</span>
                        </div>
                      </div>

                      <div>
                        <div className="text-[9px] font-display font-bold text-void-400 uppercase tracking-wider">
                          Per Kill
                        </div>
                        <div className="font-display font-bold text-xs sm:text-sm text-void-200">
                          {match.perKillPrize ? `₹${match.perKillPrize}` : 'N/A'}
                        </div>
                      </div>

                      <div>
                        <div className="text-[9px] font-display font-bold text-void-400 uppercase tracking-wider">
                          Entry Fee
                        </div>
                        <div className="font-display font-bold text-xs sm:text-sm text-purple-bright">
                          {match.entryFee === 0 ? 'FREE' : `₹${match.entryFee}`}
                        </div>
                      </div>
                    </div>

                    {/* Slot Fill Bar & Action Button */}
                    <div className="p-3 space-y-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-display font-bold">
                          <span className="text-void-300 flex items-center gap-1">
                            <Users className="w-3 h-3 text-purple-bright" />
                            <span>
                              {match.filledSlots} / {match.totalSlots} Joined
                            </span>
                          </span>
                          <span
                            className={`text-[10px] ${
                              fillPct >= 90 ? 'text-status-danger' : 'text-void-400'
                            }`}
                          >
                            {fillPct}% Full
                          </span>
                        </div>

                        <div className="w-full h-1.5 bg-void-900 rounded-full overflow-hidden p-0.5 border border-void-750">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              fillPct >= 90
                                ? 'bg-status-danger'
                                : fillPct >= 50
                                ? 'bg-purple-brand'
                                : 'bg-purple-bright'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(5, fillPct))}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-1.5 text-[10px] text-void-300 font-display font-semibold">
                          <Clock className="w-3 h-3 text-void-400" />
                          <span>{match.matchTime}</span>
                        </div>

                        <Link href={`/arena/matches/${match.id}`}>
                          <Button
                            size="sm"
                            className="text-[10px] px-3.5 py-1.5 font-display font-black tracking-wider uppercase"
                          >
                            <span>
                              {isOngoing ? 'WATCH / LIVE' : isCompleted ? 'VIEW RESULT' : 'JOIN MATCH'}
                            </span>
                            <ChevronRight className="w-3 h-3 ml-0.5" />
                          </Button>
                        </Link>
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

