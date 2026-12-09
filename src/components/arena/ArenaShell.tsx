'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Swords,
  Wallet,
  Trophy,
  User as UserIcon,
  Bell,
  ShieldCheck,
  BookOpen,
  HelpCircle,
  LayoutDashboard,
  ExternalLink,
  Flame,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiFetchWithDiagnostics } from '@/lib/api/config';

interface ArenaShellProps {
  children: React.ReactNode;
}

export const ArenaShell: React.FC<ArenaShellProps> = ({ children }) => {
  const pathname = usePathname();
  const { user, accessToken, isLoading, authFetch } = useAuth();
  const [liveUnreadCount, setLiveUnreadCount] = useState<number>(0);

  useEffect(() => {
    if (isLoading || !user || !accessToken) {
      setLiveUnreadCount(0);
      return;
    }

    let cancelled = false;
    authFetch<{ success: boolean; data?: { unreadCount?: number } }>(
      '/api/v1/notifications',
      { method: 'GET' },
      6000
    )
      .then((res) => {
        if (!cancelled && res.ok && res.data?.success && typeof res.data.data?.unreadCount === 'number') {
          setLiveUnreadCount(res.data.data.unreadCount);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isLoading, user, accessToken, pathname]);

  // Primary navigation items for both mobile bottom bar & desktop header
  const navItems = [
    { label: 'Matches', href: '/arena', icon: Swords },
    { label: 'Wallet', href: '/arena/wallet', icon: Wallet },
    { label: 'Results', href: '/arena/results', icon: Trophy },
    { label: 'Rules', href: '/arena/rules', icon: BookOpen },
    { label: 'Support', href: '/arena/support', icon: HelpCircle },
  ];

  // Mobile bottom bar items (strictly 4 items as per mobile spec)
  const mobileNavItems = [
    { label: 'Matches', href: '/arena', icon: Swords },
    { label: 'Wallet', href: '/arena/wallet', icon: Wallet },
    { label: 'Results', href: '/arena/results', icon: Trophy },
    { label: 'Profile', href: '/arena/profile', icon: UserIcon },
  ];

  const unreadCount = liveUnreadCount || user?.stats?.unreadNotificationsCount || 0;

  return (
    <div className="min-h-screen bg-void-999 text-void-100 flex flex-col justify-between selection:bg-purple-brand selection:text-white antialiased">
      {/* ========================================================= */}
      {/* 1. MOBILE HEADER (< 768px, md:hidden)                    */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-40 bg-void-900/95 backdrop-blur-md border-b border-void-700/80 px-4 pt-safe pb-2.5 flex items-center justify-between md:hidden">
        <Link href="/arena" className="flex items-center gap-2">
          <img
            src="/assets/images/logo/logo-mark.png"
            alt="Void X Arena Emblem"
            className="h-7 w-auto object-contain shrink-0"
          />
          <div className="flex flex-col">
            <span className="font-display font-black text-xs tracking-wider text-void-100 leading-none">
              VOID <span className="text-purple-brand">X</span> ARENA
            </span>
            <span className="text-[8px] font-display text-status-success font-bold flex items-center gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse inline-block" />
              LOBBIES LIVE
            </span>
          </div>
        </Link>

        {/* Right Mobile Action: Wallet Balance pill + Bell (logged in) OR Sign In CTA (guest) */}
        <div className="flex items-center gap-2">
          {!isLoading && user ? (
            <>
              <Link
                href="/arena/wallet"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-void-800 border border-purple-brand/40 text-purple-highlight hover:border-purple-brand transition-colors text-xs font-display font-bold shadow-purple-sm"
              >
                <Wallet className="w-3.5 h-3.5 text-purple-bright" />
                <span>₹{user.wallet?.balance?.toFixed(2) || '0.00'}</span>
              </Link>

              <Link
                href="/arena/notifications"
                className="relative p-1.5 rounded-full bg-void-800 text-void-300 hover:text-void-100 hover:bg-void-700 border border-void-700 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 w-2 h-2 rounded-full bg-status-danger ring-2 ring-void-900" />
                )}
              </Link>
            </>
          ) : (
            <Link
              href="/arena/auth/login"
              className="px-2.5 py-1 rounded-md bg-purple-brand hover:bg-purple-hover text-white text-[11px] font-display font-bold uppercase tracking-wider transition-all shadow-purple-sm"
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      {/* ========================================================= */}
      {/* 2. DESKTOP / TABLET HEADER (>= 768px, hidden md:block)   */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-40 bg-void-900/95 backdrop-blur-md border-b border-void-700/80 shadow-card-dark hidden md:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo & Live Status */}
          <Link href="/arena" className="flex items-center gap-2.5 group shrink-0">
            <img
              src="/assets/images/logo/logo-mark.png"
              alt="Void X Arena Emblem"
              className="h-8 w-auto object-contain shrink-0 group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-black text-base tracking-wider text-void-100 group-hover:text-white transition-colors">
                  VOID <span className="text-purple-brand">X</span>
                </span>
                <span className="text-[9px] font-display font-black tracking-wider px-1.5 py-0.5 rounded bg-purple-brand/20 text-purple-bright border border-purple-brand/40 uppercase">
                  ARENA
                </span>
              </div>
              <span className="text-[9px] font-display text-status-success font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse inline-block" />
                LOBBIES LIVE • OFFICIAL CLIENT
              </span>
            </div>
          </Link>

          {/* Desktop Center Navigation Links */}
          <nav className="flex items-center gap-1 bg-void-850/90 px-3 py-1.5 rounded-full border border-void-700/80 backdrop-blur-sm">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/arena'
                  ? pathname === '/arena' || pathname.startsWith('/arena/matches')
                  : pathname === item.href || pathname?.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-display uppercase tracking-wider transition-all ${
                    isActive
                      ? 'bg-purple-brand/20 text-purple-bright border border-purple-brand/50 font-black shadow-purple-sm'
                      : 'text-void-300 hover:text-white hover:bg-void-750/60 font-bold'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-purple-bright' : 'opacity-70'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Actions: Admin Link, Wallet, Notifications, Profile / Auth */}
          <div className="flex items-center gap-3 shrink-0">
            {!isLoading && user ? (
              <>
                {/* Admin Portal Shortcut if Admin */}
                {user.role === 'ADMIN' && (
                  <Link
                    href="/admin/matches"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-void-800 hover:bg-purple-brand/20 border border-purple-brand/40 text-purple-bright text-xs font-display font-bold uppercase transition-all shadow-sm"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Admin</span>
                  </Link>
                )}

                {/* Wallet Balance Chip */}
                <Link
                  href="/arena/wallet"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-void-800 hover:bg-void-750 border border-purple-brand/40 text-purple-highlight hover:border-purple-brand text-xs font-display font-bold shadow-purple-sm transition-all"
                >
                  <Wallet className="w-3.5 h-3.5 text-purple-bright" />
                  <span>₹{user.wallet?.balance?.toFixed(2) || '0.00'}</span>
                </Link>

                {/* Notifications Bell */}
                <Link
                  href="/arena/notifications"
                  className="relative p-2 rounded-full bg-void-800 text-void-300 hover:text-void-100 hover:bg-void-700 border border-void-700 transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-status-danger ring-2 ring-void-900" />
                  )}
                </Link>

                {/* User Profile Chip */}
                <Link
                  href="/arena/profile"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-void-800 hover:bg-void-750 border border-void-700 hover:border-purple-brand/60 text-void-100 text-xs font-display font-bold transition-all"
                >
                  <div className="w-5 h-5 rounded-full bg-purple-brand/30 border border-purple-brand/60 flex items-center justify-center text-purple-bright text-[10px] font-black uppercase overflow-hidden">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.username} className="w-full h-full object-cover" />
                    ) : (
                      user.username?.[0] || 'U'
                    )}
                  </div>
                  <span className="truncate max-w-[110px]">{user.gameName || user.username}</span>
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/arena/auth/login"
                  className="px-3.5 py-1.5 rounded-lg bg-void-800 hover:bg-void-750 border border-void-700 text-void-200 hover:text-white text-xs font-display font-bold uppercase tracking-wider transition-all"
                >
                  Sign In
                </Link>
                <Link
                  href="/arena/auth/register"
                  className="px-4 py-1.5 rounded-lg bg-purple-brand hover:bg-purple-hover text-white text-xs font-display font-black uppercase tracking-wider transition-all shadow-purple-sm"
                >
                  Join Arena
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* 3. DYNAMIC SCREEN CONTENT                                 */}
      {/* ========================================================= */}
      {/* Mobile: max-w-md centered container; Tablet/Desktop: full-width max-w-7xl */}
      <main className="w-full flex-1 flex flex-col justify-start">
        <div className="w-full max-w-md md:max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-3 md:py-6 pb-24 md:pb-12 flex-1 flex flex-col">
          {children}
        </div>
      </main>

      {/* ========================================================= */}
      {/* 4. MOBILE BOTTOM NAVIGATION BAR (< 768px, md:hidden)      */}
      {/* ========================================================= */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pointer-events-none md:hidden">
        <div className="w-full max-w-md bg-void-900/95 backdrop-blur-lg border-t border-void-700/80 pb-safe pt-1.5 px-3 flex items-center justify-around pointer-events-auto shadow-2xl">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/arena'
                ? pathname === '/arena' || pathname.startsWith('/arena/matches')
                : pathname === item.href || (item.href !== '/arena' && pathname?.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-all ${
                  isActive
                    ? 'text-purple-bright font-extrabold'
                    : 'text-void-400 hover:text-void-200'
                }`}
              >
                <Icon
                  className={`w-5 h-5 transition-transform duration-200 ${
                    isActive ? 'scale-110 text-purple-bright' : 'opacity-70'
                  }`}
                />
                <span className="text-[10px] font-display uppercase tracking-wider mt-1">
                  {item.label}
                </span>
                {isActive && (
                  <span className="w-1 h-1 rounded-full bg-purple-bright mt-0.5 shadow-purple-sm" />
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* ========================================================= */}
      {/* 5. DESKTOP FOOTER (>= 768px, hidden md:block)             */}
      {/* ========================================================= */}
      <footer className="hidden md:block bg-void-999 border-t border-void-800 py-6 text-void-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/images/logo/logo-mark.png"
              alt="Void X Arena Emblem"
              className="h-5 w-auto object-contain shrink-0"
            />
            <span className="font-display font-black text-xs tracking-wider text-void-200">
              VOID <span className="text-purple-brand">X</span> ARENA
            </span>
            <span className="text-[11px] text-void-500 pl-1 border-l border-void-800">
              Official Competitive Esports Tournament Platform • Free Fire Edition
            </span>
          </div>

          <div className="flex items-center gap-5 text-xs font-display">
            <Link href="/arena/rules" className="hover:text-purple-bright transition-colors">
              Rules & Fair Play
            </Link>
            <Link href="/arena/support" className="hover:text-purple-bright transition-colors">
              Contender Support
            </Link>
            <Link href="/arena/wallet" className="hover:text-purple-bright transition-colors">
              Wallet Security
            </Link>
            <div className="flex items-center gap-1.5 text-void-300 bg-void-900 px-2.5 py-1 rounded-full border border-void-800">
              <ShieldCheck className="w-3.5 h-3.5 text-status-success" />
              <span className="text-[10px] font-bold">Anti-Cheat Protected</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
