'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  User as UserIcon,
  ShieldCheck,
  Gamepad2,
  HelpCircle,
  FileText,
  LogOut,
  ChevronRight,
  Sparkles,
  Trophy,
  Skull,
  Award,
  Medal,
  RefreshCw,
  Edit3,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { getAvatarById } from '@/config/avatars';

interface UserStatistics {
  totalMatches: number;
  totalWins: number;
  totalKills: number;
  totalEarnings: number;
  winRate: number;
  podiums: number;
}

export default function ArenaProfilePage() {
  const { user, accessToken, isLoading, logout, authFetch } = useAuth();
  const [stats, setStats] = useState<UserStatistics | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  const fetchStats = useCallback(async () => {
    if (isLoading) return;
    if (!accessToken) {
      setLoadingStats(false);
      return;
    }
    try {
      const res = await authFetch<{ success: boolean; data?: UserStatistics }>(
        '/api/v1/users/me/statistics',
        { method: 'GET' },
        10000
      );
      if (res.ok && res.data?.success && res.data.data) {
        setStats(res.data.data);
      }
    } catch {
      // Fallback silently
    } finally {
      setLoadingStats(false);
    }
  }, [isLoading, accessToken, authFetch]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchStats();
      }
    };
    window.addEventListener('focus', fetchStats);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', fetchStats);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [fetchStats]);

  if (!user) {
    return (
      <div className="p-8 sm:p-12 rounded-2xl bg-void-850 border border-void-700 text-center my-auto max-w-md mx-auto w-full">
        <UserIcon className="w-12 h-12 text-purple-bright mx-auto mb-3 opacity-80" />
        <h3 className="font-display font-black text-base sm:text-lg text-void-100 uppercase tracking-tight">
          Contender Authentication
        </h3>
        <p className="text-xs text-void-300 mt-1.5 mb-5 max-w-xs mx-auto leading-relaxed">
          Log in or register your Free Fire UID to join custom matches, receive room credentials, and manage your wallet.
        </p>
        <div className="flex flex-col gap-2.5">
          <Button asAnchor href="/arena/auth/login" variant="primary" size="md" className="w-full">
            Sign In
          </Button>
          <Button asAnchor href="/arena/auth/register" variant="outline" size="md" className="w-full">
            Create Contender Account
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5 pb-16 md:pb-12">
      {/* User Identity Card */}
      {(() => {
        const avatarAsset = getAvatarById(user.avatarId || user.avatarUrl);
        return (
          <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-br from-void-800 via-void-850 to-void-900 border border-purple-brand/50 shadow-purple-sm relative">
            {/* Top-Right EDIT Button (Pinned to Top Right Corner) */}
            <Link
              href="/arena/profile/edit"
              className="absolute top-3.5 sm:top-5 right-3.5 sm:right-5 z-20 px-3 py-1.5 rounded-xl bg-purple-brand/25 hover:bg-purple-brand/40 active:scale-95 border border-purple-brand/60 text-purple-bright text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-purple-sm cursor-pointer"
              aria-label="Edit Profile"
            >
              <Edit3 className="w-3.5 h-3.5 text-purple-bright shrink-0" />
              <span>Edit</span>
            </Link>

            {/* Main Profile Info Row */}
            <div className="flex items-center gap-3 sm:gap-4 pr-20">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl overflow-hidden bg-void-950 border-2 border-purple-brand/70 shadow-purple-sm shrink-0 p-0.5 relative">
                <img
                  src={avatarAsset.imageUrl}
                  alt={avatarAsset.name}
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="font-display font-black text-base sm:text-lg text-void-100 uppercase tracking-tight truncate max-w-[150px] sm:max-w-none">
                    {user.username}
                  </h3>
                  <span className="px-1.5 py-0.5 rounded bg-purple-brand/20 border border-purple-brand/40 text-purple-bright text-[9px] font-display font-bold uppercase">
                    {user.role}
                  </span>
                </div>
                <p className="text-xs text-void-300 truncate font-sans">{user.email}</p>
              </div>
            </div>

            {/* Free Fire In-Game UID Pill */}
            <div className="mt-4 p-3 rounded-xl bg-void-900/90 border border-void-700/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Gamepad2 className="w-4 h-4 text-purple-bright shrink-0" />
                <div className="min-w-0">
                  <span className="text-[8px] sm:text-[9px] font-display uppercase tracking-wider text-void-400 block">
                    Free Fire UID & IGN
                  </span>
                  <span className="font-display font-bold text-void-100 text-xs sm:text-sm truncate block">
                    {user.gameName || 'Not Set'} ({user.gameUid || 'No UID'})
                  </span>
                </div>
              </div>
              <span className="text-[9px] sm:text-[10px] text-purple-bright font-display font-bold uppercase shrink-0 bg-purple-brand/15 px-2.5 py-1 rounded-md border border-purple-brand/30">
                VERIFIED
              </span>
            </div>
          </div>
        );
      })()}

      {/* Authoritative Esports Statistics Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-void-850 border border-void-700/80 shadow-card-dark">
        <div className="flex items-center justify-between border-b border-void-800 pb-2.5 mb-3.5">
          <div className="flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-purple-bright" />
            <h4 className="font-display font-black text-xs sm:text-sm uppercase tracking-wider text-void-100">
              Tournament Career Record
            </h4>
          </div>
          <span className="text-[9px] sm:text-[10px] font-display font-bold uppercase text-status-success bg-status-success/15 px-2 py-0.5 rounded border border-status-success/30">
            VERIFIED STATS
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
          <div className="p-2.5 rounded-xl bg-void-900 border border-void-750">
            <span className="text-[8px] sm:text-[9px] font-display font-bold uppercase text-void-400 block">
              Matches
            </span>
            <p className="font-display font-black text-sm sm:text-base text-void-100 mt-0.5 font-mono">
              {stats?.totalMatches ?? 0}
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-void-900 border border-void-750">
            <span className="text-[8px] sm:text-[9px] font-display font-bold uppercase text-void-400 block">
              Booyahs (Wins)
            </span>
            <p className="font-display font-black text-sm sm:text-base text-status-warning mt-0.5 font-mono">
              {stats?.totalWins ?? 0}
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-void-900 border border-void-750">
            <span className="text-[8px] sm:text-[9px] font-display font-bold uppercase text-void-400 block">
              Verified Kills
            </span>
            <p className="font-display font-black text-sm sm:text-base text-status-danger mt-0.5 font-mono">
              {stats?.totalKills ?? 0}
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-void-900 border border-void-750">
            <span className="text-[8px] sm:text-[9px] font-display font-bold uppercase text-void-400 block">
              Win Rate
            </span>
            <p className="font-display font-black text-sm sm:text-base text-purple-bright mt-0.5 font-mono">
              {stats?.winRate ?? 0}%
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-void-900 border border-void-750">
            <span className="text-[8px] sm:text-[9px] font-display font-bold uppercase text-void-400 block">
              Podium Finishes
            </span>
            <p className="font-display font-black text-sm sm:text-base text-void-200 mt-0.5 font-mono">
              {stats?.podiums ?? 0}
            </p>
          </div>

          <div className="p-2.5 rounded-xl bg-void-900 border border-void-750">
            <span className="text-[8px] sm:text-[9px] font-display font-bold uppercase text-void-400 block">
              Total Earnings
            </span>
            <p className="font-display font-black text-sm sm:text-base text-status-success mt-0.5 font-mono">
              ₹{(stats?.totalEarnings ?? 0).toFixed(0)}
            </p>
          </div>
        </div>
      </div>

      {/* Secondary Menu Section (Directive 3) */}
      <div className="rounded-xl bg-void-850 border border-void-700/80 overflow-hidden divide-y divide-void-800 text-xs">
        <Link
          href="/arena/rules/fair-play"
          className="p-3 flex items-center justify-between hover:bg-void-800/60 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-purple-bright" />
            <span className="font-display font-bold text-void-200">Fair Play & Anti-Cheat Rules</span>
          </div>
          <ChevronRight className="w-4 h-4 text-void-400" />
        </Link>

        <Link
          href="/arena/support"
          className="p-3 flex items-center justify-between hover:bg-void-800/60 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-4 h-4 text-purple-bright" />
            <span className="font-display font-bold text-void-200">Help & Room ID Support</span>
          </div>
          <ChevronRight className="w-4 h-4 text-void-400" />
        </Link>

        <Link
          href="/arena/rules/terms"
          className="p-3 flex items-center justify-between hover:bg-void-800/60 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-purple-bright" />
            <span className="font-display font-bold text-void-200">Terms & Tournament Regulations</span>
          </div>
          <ChevronRight className="w-4 h-4 text-void-400" />
        </Link>
      </div>

      {/* APK Client Versioning Card */}
      <div className="p-3 rounded-xl bg-void-900 border border-void-800 flex items-center justify-between text-[11px] text-void-400">
        <span>Void X Client v1.0.0 (Release)</span>
        <span className="text-status-success font-display font-bold">Latest Build</span>
      </div>

      {/* Logout Action */}
      <Button
        variant="danger"
        size="md"
        icon={<LogOut className="w-4 h-4" />}
        onClick={logout}
        className="w-full text-xs"
      >
        Sign Out
      </Button>
    </div>
  );
}
