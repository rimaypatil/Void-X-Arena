'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Star, Users, ChevronRight, Sparkles } from 'lucide-react';
import { getApiUrl } from '@/lib/api/config';
import { isBRSoloMatch } from '@/lib/utils/matchUtils';
import { getMatchDetailHref, getMatchSlotsHref } from '@/lib/utils/matchRouting';

interface FeaturedMatchData {
  id: string;
  contestId: string;
  title: string;
  category?: string;
  bannerImage: string;
  gameMode: string;
  teamType: string;
  map: string;
  status: string;
  matchDate: string;
  matchTime: string;
  entryFee: number;
  prizeAmount: number;
  perKillPrize: number | null;
  totalSlots: number;
  filledSlots: number;
  confirmedPlayersCount: number;
  version: string;
  game?: {
    name: string;
    image?: string;
    badge?: string;
  };
}

export function FeaturedTournamentSection() {
  const router = useRouter();
  const [featuredMatch, setFeaturedMatch] = useState<FeaturedMatchData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchFeatured = async () => {
    try {
      const res = await fetch(getApiUrl('/api/v1/matches/featured'));
      const json = await res.json();
      if (json.success && json.data) {
        setFeaturedMatch(json.data);
      } else {
        setFeaturedMatch(null);
      }
    } catch {
      setFeaturedMatch(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeatured();
  }, []);

  if (loading) {
    return (
      <div className="p-4 rounded-2xl bg-void-900 border border-void-750 animate-pulse space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-4 bg-void-700 rounded w-1/3" />
          <div className="h-4 bg-void-700 rounded w-16" />
        </div>
        <div className="h-28 bg-void-800 rounded-xl" />
      </div>
    );
  }

  if (!featuredMatch) {
    return null;
  }

  const fillPct = Math.round((featuredMatch.filledSlots / featuredMatch.totalSlots) * 100);
  const isOngoing = featuredMatch.status === 'ONGOING';
  const isCompleted = featuredMatch.status === 'RESULTED';
  const isBRSoloCard = isBRSoloMatch(featuredMatch);
  const targetHref = isBRSoloCard
    ? getMatchDetailHref(featuredMatch.id)
    : getMatchSlotsHref(featuredMatch.id);

  const cardImage =
    featuredMatch.bannerImage || featuredMatch.game?.image || '/assets/images/freefire/battle-royale.jpg';

  const handleCardClick = () => {
    router.push(targetHref);
  };

  return (
    <div
      onClick={handleCardClick}
      className="relative group rounded-2xl overflow-hidden bg-void-900 border-2 border-purple-brand/60 shadow-purple-sm transition-all duration-300 cursor-pointer hover:border-purple-bright active:scale-[0.99]"
    >
      {/* Ambient Purple Glow */}
      <div className="absolute -inset-1 bg-gradient-to-r from-purple-brand/20 via-purple-bright/30 to-purple-brand/20 rounded-2xl blur opacity-75 group-hover:opacity-100 transition-opacity motion-reduce:animate-none pointer-events-none" />

      <div className="relative z-10 p-3.5 sm:p-5 space-y-3.5">
        {/* Header Badge */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-display font-black uppercase text-purple-bright tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-purple-bright animate-spin-slow motion-reduce:animate-none" />
            <span>Featured Tournament Spotlight</span>
          </div>

          <div className="flex items-center gap-1 bg-purple-brand/20 px-2.5 py-0.5 rounded-full border border-purple-brand/40">
            <Star className="w-3 h-3 text-status-gold fill-status-gold" />
            <span className="text-[9px] sm:text-[10px] font-display font-extrabold uppercase text-white tracking-wider">
              {featuredMatch.gameMode.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Responsive Content Grid: Stacked on Mobile, 2-Column on Tablet/Desktop */}
        <div className="md:grid md:grid-cols-12 md:gap-5 md:items-center space-y-3 md:space-y-0">
          {/* Featured Tournament Artwork */}
          <div className="md:col-span-5 relative rounded-xl overflow-hidden aspect-[16/7] md:aspect-[16/10] bg-void-950 border border-void-750">
            <Image
              src={cardImage}
              alt={featuredMatch.title}
              fill
              sizes="(max-width: 768px) 100vw, 500px"
              className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-void-950 via-void-950/40 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-3 flex flex-col justify-end">
              <div className="text-[10px] font-display font-bold text-void-300 uppercase tracking-wide">
                {featuredMatch.map} • {featuredMatch.version}
              </div>
              <h3 className="font-display font-black text-sm sm:text-base text-white uppercase leading-tight line-clamp-1 group-hover:text-purple-bright transition-colors drop-shadow-md">
                {featuredMatch.title}
              </h3>
            </div>
          </div>

          {/* Details & Metrics on Right */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-3.5">
            {/* Desktop Headline (visible on md+) */}
            <div className="hidden md:block">
              <div className="text-xs font-display font-bold text-purple-bright uppercase tracking-wide">
                {featuredMatch.map} Arena • {featuredMatch.version}
              </div>
              <h3 className="font-display font-black text-lg lg:text-xl text-white uppercase leading-tight group-hover:text-purple-bright transition-colors">
                {featuredMatch.title}
              </h3>
            </div>

            {/* Tournament Key Metrics */}
            <div className="grid grid-cols-3 gap-2 bg-void-850/90 p-3 rounded-xl border border-void-750 text-center">
              <div>
                <div className="text-[9px] sm:text-[10px] font-display font-bold text-void-400 uppercase tracking-wider">
                  Prize Pool
                </div>
                <div className="font-display font-black text-xs sm:text-base text-status-success flex items-center justify-center gap-0.5 mt-0.5">
                  <span>₹{featuredMatch.prizeAmount.toLocaleString()}</span>
                </div>
              </div>

              <div>
                <div className="text-[9px] sm:text-[10px] font-display font-bold text-void-400 uppercase tracking-wider">
                  Per Kill
                </div>
                <div className="font-display font-bold text-xs sm:text-base text-void-200 mt-0.5">
                  {featuredMatch.perKillPrize ? `₹${featuredMatch.perKillPrize}` : 'N/A'}
                </div>
              </div>

              <div>
                <div className="text-[9px] sm:text-[10px] font-display font-bold text-void-400 uppercase tracking-wider">
                  Entry Fee
                </div>
                <div className="font-display font-bold text-xs sm:text-base text-purple-bright mt-0.5">
                  {featuredMatch.entryFee === 0 ? 'FREE' : `₹${featuredMatch.entryFee}`}
                </div>
              </div>
            </div>

            {/* Slot Progress & CTA Button */}
            <div className="flex items-center justify-between gap-4 pt-1">
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] sm:text-xs font-display font-bold">
                  <span className="text-void-300 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-purple-bright" />
                    <span>{featuredMatch.filledSlots} / {featuredMatch.totalSlots} Slots Reserved</span>
                  </span>
                  <span className="text-purple-bright font-black">{fillPct}% Full</span>
                </div>
                <div className="w-full h-2 bg-void-950 rounded-full overflow-hidden p-0.5 border border-void-750">
                  <div
                    className="h-full bg-gradient-to-r from-purple-brand to-purple-bright rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(5, fillPct))}%` }}
                  />
                </div>
              </div>

              <div className="relative inline-flex items-center justify-center font-display font-black tracking-wider uppercase transition-all duration-200 rounded-lg text-xs px-4 py-2.5 text-white bg-purple-brand group-hover:bg-purple-hover border border-purple-bright/40 shadow-purple-sm shrink-0">
                <span>{isOngoing ? 'WATCH LIVE' : isCompleted ? 'VIEW RESULT' : isBRSoloCard ? 'MATCH DETAILS' : 'JOIN NOW'}</span>
                <ChevronRight className="w-4 h-4 ml-1" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
