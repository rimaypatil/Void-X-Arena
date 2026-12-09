'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  ArrowLeft,
  CheckCheck,
  Swords,
  Megaphone,
  Wallet,
  Key,
  Clock,
  AlertCircle,
  RefreshCw,
  ChevronRight,
  Lock,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { apiFetchWithDiagnostics } from '@/lib/api/config';
import { MobileApiTargetBar } from '@/components/mobile/MobileApiTargetBar';

type NotificationCategory = 'MATCH_REMINDER' | 'ANNOUNCEMENT' | 'WALLET';
type FilterTab = 'ALL' | NotificationCategory;

interface NotificationFeedItem {
  id: string;
  category: NotificationCategory;
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT';
  title: string;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
  badge?: string;
  isUnread: boolean;
  createdAt: string;
  meta?: {
    matchId?: string;
    slotNumber?: number;
    matchTime?: string;
    roomUnlocked?: boolean;
    amount?: number;
  };
}

export default function NotificationsPage() {
  const router = useRouter();
  const { user, accessToken, isLoading, authFetch } = useAuth();

  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [notifications, setNotifications] = useState<NotificationFeedItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [markingRead, setMarkingRead] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/arena/auth/login?redirect=/arena/notifications');
    }
  }, [isLoading, user, router]);

  const fetchNotifications = useCallback(async () => {
    if (isLoading) return;
    if (!accessToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await authFetch<{
        success: boolean;
        data?: {
          notifications: NotificationFeedItem[];
          unreadCount: number;
        };
        error?: { message?: string };
      }>(
        '/api/v1/notifications',
        { method: 'GET' },
        10000
      );

      if (res.ok && res.data?.success && res.data.data) {
        setNotifications(res.data.data.notifications || []);
        setUnreadCount(res.data.data.unreadCount || 0);
      } else {
        setError(res.error || res.data?.error?.message || 'Failed to load notifications.');
      }
    } catch (err: any) {
      setError(err?.message || 'Network connection error.');
    } finally {
      setLoading(false);
    }
  }, [isLoading, accessToken, authFetch]);

  useEffect(() => {
    if (user && accessToken) {
      fetchNotifications();
    }
  }, [user, accessToken, fetchNotifications]);

  const handleMarkAllRead = async () => {
    if (!accessToken || markingRead) return;
    setMarkingRead(true);
    try {
      const res = await apiFetchWithDiagnostics(
        '/api/v1/notifications/read',
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}` },
        },
        6000
      );
      if (res.ok) {
        setUnreadCount(0);
        setNotifications((prev) => prev.map((n) => ({ ...n, isUnread: false })));
      }
    } finally {
      setMarkingRead(false);
    }
  };

  if (!isLoading && !user) {
    return (
      <div className="max-w-md mx-auto py-10 px-4">
        <div className="p-6 rounded-2xl bg-void-850 border border-void-700 text-center space-y-4">
          <Lock className="w-10 h-10 text-purple-bright mx-auto" />
          <h2 className="font-display font-black text-base text-void-100 uppercase">
            Sign In Required
          </h2>
          <p className="text-xs text-void-300">
            Please sign in to view your personalized match reminders, room alerts, and official announcements.
          </p>
          <Button
            asAnchor
            href="/arena/auth/login?redirect=/arena/notifications"
            variant="primary"
            size="md"
            className="w-full"
          >
            Sign In
          </Button>
        </div>
      </div>
    );
  }

  const filtered =
    activeTab === 'ALL'
      ? notifications
      : notifications.filter((n) => n.category === activeTab);

  return (
    <div className="w-full max-w-3xl mx-auto space-y-3 pb-24 overflow-x-hidden">
      {/* Two-Row Header Card */}
      <div className="bg-void-900/90 px-3.5 py-3 rounded-2xl border border-void-750 backdrop-blur-md space-y-2.5">
        {/* Row 1: Top Utility Bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => router.push('/arena')}
            className="inline-flex items-center gap-1 text-xs font-display font-bold text-void-300 hover:text-white px-2.5 py-1.5 rounded-lg bg-void-800 border border-void-700 active:scale-95 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-purple-bright" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={fetchNotifications}
              disabled={loading}
              className="w-7 h-7 flex items-center justify-center rounded-lg bg-void-800 hover:bg-void-750 text-void-300 border border-void-700 transition-colors"
              aria-label="Refresh notifications"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-purple-bright' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={markingRead || unreadCount === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-void-800 hover:bg-purple-brand/20 border border-void-700 hover:border-purple-brand/50 text-[11px] font-semibold whitespace-nowrap text-void-200 disabled:opacity-40 transition-colors"
            >
              <CheckCheck className="w-3.5 h-3.5 text-status-success shrink-0" />
              <span>Mark all read</span>
            </button>
          </div>
        </div>

        {/* Row 2: Title Bar */}
        <div className="flex items-center gap-2 pt-0.5">
          <Bell className="w-4 h-4 text-purple-400 shrink-0" />
          <h1 className="font-display text-sm sm:text-base font-extrabold tracking-wide uppercase text-white">
            NOTIFICATIONS
          </h1>
          {unreadCount > 0 && (
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-600 text-white">
              {unreadCount}
            </span>
          )}
        </div>
      </div>

      {/* 4-Column Grid Filter Tabs (Zero Horizontal Scrollbar) */}
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            { id: 'ALL', label: 'ALL' },
            { id: 'MATCH_REMINDER', label: 'MATCHES' },
            { id: 'ANNOUNCEMENT', label: 'ALERTS' },
            { id: 'WALLET', label: 'WALLET' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`text-[10px] sm:text-xs font-bold tracking-wider uppercase py-2 px-1.5 rounded-xl text-center truncate border transition-all ${
              activeTab === tab.id
                ? 'bg-purple-brand text-white border-purple-bright/50 shadow-purple-sm'
                : 'bg-void-900 text-void-400 border-void-750 hover:text-void-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading Skeleton */}
      {loading && notifications.length === 0 && (
        <div className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="p-3.5 rounded-2xl bg-void-850 border border-void-750 animate-pulse space-y-2"
            >
              <div className="h-4 bg-void-700 rounded w-1/2" />
              <div className="h-3 bg-void-800 rounded w-4/5" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="p-6 rounded-2xl bg-void-850 border border-status-danger/40 text-center flex flex-col items-center space-y-3">
          <AlertCircle className="w-8 h-8 text-status-danger" />
          <p className="text-xs text-void-200 break-all">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchNotifications}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Retry
          </Button>
          <MobileApiTargetBar onRetry={fetchNotifications} />
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filtered.length === 0 && (
        <div className="p-10 rounded-2xl bg-void-850 border border-void-750 text-center space-y-2">
          <Bell className="w-10 h-10 text-void-500 mx-auto opacity-50" />
          <h3 className="font-display font-black text-sm text-void-200 uppercase">
            No notifications yet
          </h3>
          <p className="text-xs text-void-400 max-w-sm mx-auto">
            Joined match reminders, custom Room ID alerts, and official admin announcements will appear here.
          </p>
        </div>
      )}

      {/* Feed List */}
      {!loading && !error && filtered.length > 0 && (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const isRoomReady = item.meta?.roomUnlocked;
            const isAnnouncement = item.category === 'ANNOUNCEMENT';
            const isWallet = item.category === 'WALLET';

            let IconComp = Swords;
            let iconBoxClass = 'bg-purple-brand/20 border-purple-brand/40 text-purple-bright';
            let cardBorderClass = item.isUnread
              ? 'border-purple-brand/60 bg-void-850'
              : 'border-void-750 bg-void-900/70';

            if (isRoomReady) {
              IconComp = Key;
              iconBoxClass = 'bg-status-success/20 border-status-success/40 text-status-success';
              cardBorderClass = 'border-status-success/55 bg-void-850';
            } else if (isAnnouncement) {
              IconComp = Megaphone;
              iconBoxClass =
                item.priority === 'URGENT'
                  ? 'bg-status-danger/20 border-status-danger/40 text-status-danger'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-300';
              if (item.priority === 'URGENT' || item.priority === 'IMPORTANT') {
                cardBorderClass = 'border-amber-500/45 bg-void-850';
              }
            } else if (isWallet) {
              IconComp = Wallet;
              iconBoxClass = 'bg-status-success/15 border-status-success/35 text-status-success';
            }

            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-2xl border transition-colors ${cardBorderClass}`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${iconBoxClass}`}
                  >
                    <IconComp className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Top Metadata Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        {item.badge && (
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${
                              isRoomReady
                                ? 'bg-status-success/15 text-status-success border-status-success/40'
                                : isAnnouncement
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                                : 'bg-purple-brand/15 text-purple-bright border-purple-brand/35'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                        {isAnnouncement && item.priority !== 'NORMAL' && (
                          <span
                            className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-md ${
                              item.priority === 'URGENT'
                                ? 'bg-status-danger/20 text-status-danger'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {item.priority}
                          </span>
                        )}
                        {item.isUnread && (
                          <span className="w-1.5 h-1.5 rounded-full bg-purple-bright inline-block shrink-0" />
                        )}
                      </div>

                      <span className="text-[10px] text-slate-400 font-mono whitespace-nowrap flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        <span>
                          {new Date(item.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </span>
                    </div>

                    <h3 className="text-xs sm:text-sm font-bold text-white leading-snug mt-1">
                      {item.title}
                    </h3>

                    <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed mt-0.5 break-all">
                      {item.message}
                    </p>

                    {item.actionUrl && item.actionLabel && (
                      <Link
                        href={item.actionUrl}
                        className="text-[11px] font-bold uppercase tracking-wider text-purple-400 hover:text-purple-300 mt-2 inline-flex items-center gap-1"
                      >
                        <span>{item.actionLabel}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

