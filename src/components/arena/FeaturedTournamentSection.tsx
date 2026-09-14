'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, Trophy, Users, Clock, ChevronRight, Flame, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { getApiUrl } from '@/lib/api/config';

interface FeaturedMatchData {
  id: string;
  contestId: string;
  title: string;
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
  const cardImage =
    featuredMatch.bannerImage || featuredMatch.game?.image || '/assets/images/freefire/battle-royale.jpg';

  return (
    <div className="relative group rounded-2xl overflow-hidden bg-void-900 border-2 border-purple-brand/60 shadow-purple-sm transition-all duration-300">
      {/* Ambient Purple Glow */}
      <div className="absolute -inset-1 bg-gradient-to-r from-purple-brand/20 via-purple-bright/30 to-purple-brand/20 rounded-2xl blur opacity-75 group-hover:opacity-100 transition-opacity motion-reduce:animate-none pointer-events-none" />

      <div className="relative z-10 p-3 sm:p-4 space-y-3">
        {/* Header Badge */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-display font-black uppercase text-purple-bright tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-purple-bright animate-spin-slow motion-reduce:animate-none" />
            <span>Featured Tournament</span>
          </div>

          <div className="flex items-center gap-1 bg-purple-brand/20 px-2 py-0.5 rounded border border-purple-brand/40">
            <Star className="w-3 h-3 text-status-gold fill-status-gold" />
            <span className="text-[9px] font-display font-extrabold uppercase text-white tracking-wider">
              {featuredMatch.gameMode.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Featured Tournament Card Inner */}
        <div className="relative rounded-xl overflow-hidden aspect-[16/7] bg-void-950 border border-void-750">
          <Image
            src={cardImage}
            alt={featuredMatch.title}
            fill
            sizes="(max-width: 768px) 100vw, 500px"
            className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-void-950 via-void-950/50 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 p-3 flex flex-col justify-end">
            <div className="text-[10px] font-display font-bold text-void-300 uppercase tracking-wide">
              {featuredMatch.map} • {featuredMatch.version}
            </div>
            <h3 className="font-display font-black text-base sm:text-lg text-white uppercase leading-tight line-clamp-1 group-hover:text-purple-bright transition-colors drop-shadow-md">
              {featuredMatch.title}
            </h3>
          </div>
        </div>

        {/* Tournament Key Metrics */}
        <div className="grid grid-cols-3 gap-2 bg-void-850/80 p-2.5 rounded-xl border border-void-750 text-center">
          <div>
            <div className="text-[9px] font-display font-bold text-void-400 uppercase tracking-wider">
              Prize Pool
            </div>
            <div className="font-display font-black text-xs sm:text-sm text-status-success flex items-center justify-center gap-0.5">
              <span>₹{featuredMatch.prizeAmount.toLocaleString()}</span>
            </div>
          </div>

          <div>
            <div className="text-[9px] font-display font-bold text-void-400 uppercase tracking-wider">
              Per Kill
            </div>
            <div className="font-display font-bold text-xs sm:text-sm text-void-200">
              {featuredMatch.perKillPrize ? `₹${featuredMatch.perKillPrize}` : 'N/A'}
            </div>
          </div>

          <div>
            <div className="text-[9px] font-display font-bold text-void-400 uppercase tracking-wider">
              Entry Fee
            </div>
            <div className="font-display font-bold text-xs sm:text-sm text-purple-bright">
              {featuredMatch.entryFee === 0 ? 'FREE' : `₹${featuredMatch.entryFee}`}
            </div>
          </div>
        </div>

        {/* Slot Progress & CTA Link */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-display font-bold">
              <span className="text-void-300 flex items-center gap-1">
                <Users className="w-3 h-3 text-purple-bright" />
                <span>{featuredMatch.filledSlots} / {featuredMatch.totalSlots} Slots</span>
              </span>
              <span className="text-void-400">{fillPct}% Full</span>
            </div>
            <div className="w-full h-1.5 bg-void-950 rounded-full overflow-hidden p-0.5 border border-void-750">
              <div
                className="h-full bg-purple-bright rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(5, fillPct))}%` }}
              />
            </div>
          </div>

          <Link href={`/arena/matches/${featuredMatch.id}`}>
            <Button
              variant="primary"
              size="sm"
              className="text-[10px] px-3.5 py-2 font-display font-black tracking-wider uppercase whitespace-nowrap shadow-purple-sm"
            >
              <span>{isOngoing ? 'WATCH LIVE' : 'JOIN NOW'}</span>
              <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
