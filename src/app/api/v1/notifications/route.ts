import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { prisma, withDbRetry } from '@/lib/db/prisma';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { RoomCredentialsPolicy } from '@/lib/security/roomPolicy';

export type NotificationCategory = 'MATCH_REMINDER' | 'ANNOUNCEMENT' | 'WALLET';

export interface NotificationFeedItem {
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

export async function GET(request: NextRequest) {
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    const now = new Date();

    const [userRecord, joinings, announcements, walletTxns, userNotifications] = await withDbRetry(
      () =>
        Promise.all([
          prisma.user.findUnique({
            where: { id: authUser.userId },
            select: { status: true, lastReadNotificationsAt: true },
          }),
          prisma.joining.findMany({
            where: {
              userId: authUser.userId,
              status: 'CONFIRMED',
              match: {
                status: { in: ['UPCOMING', 'ONGOING'] },
              },
            },
            include: {
              slot: { select: { slotNumber: true } },
              match: {
                select: {
                  id: true,
                  title: true,
                  map: true,
                  gameMode: true,
                  status: true,
                  matchDate: true,
                  matchTime: true,
                  roomId: true,
                  roomPassword: true,
                  roomCredentialsPublishedAt: true,
                  updatedAt: true,
                },
              },
            },
            orderBy: { match: { matchDate: 'asc' } },
            take: 15,
          }),
          prisma.announcement.findMany({
            where: {
              isActive: true,
              OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
            },
            orderBy: { createdAt: 'desc' },
            take: 20,
          }),
          prisma.walletTransaction.findMany({
            where: {
              userId: authUser.userId,
              type: { in: ['DEPOSIT', 'PRIZE_WIN', 'REFUND'] },
              status: 'COMPLETED',
            },
            orderBy: { createdAt: 'desc' },
            take: 10,
          }),
          prisma.notification.findMany({
            where: { userId: authUser.userId },
            orderBy: { createdAt: 'desc' },
            take: 20,
          }),
        ]),
      { operationName: 'api.notifications.GET', isIdempotent: true }
    );

    const lastReadAt = userRecord?.lastReadNotificationsAt || new Date(0);
    const userStanding = userRecord?.status || 'ACTIVE';
    const feed: NotificationFeedItem[] = [];

    // 1. Joined Match Reminders & Room Credential Alerts
    for (const j of joinings) {
      const m = j.match;
      const slotNum = j.slot?.slotNumber ?? 1;
      const roomCheck = RoomCredentialsPolicy.checkEligibility({
        joiningStatus: 'CONFIRMED',
        userStatus: userStanding,
        matchStatus: m.status,
        matchStartTime: m.matchDate,
      });

      const roomUnlocked = roomCheck.isEligible && Boolean(m.roomId && m.roomPassword);
      const minutesUntil = Math.round((m.matchDate.getTime() - now.getTime()) / 60000);

      if (roomUnlocked) {
        const eventTime = m.roomCredentialsPublishedAt || m.updatedAt || j.createdAt;
        feed.push({
          id: `room-${m.id}-${j.id}`,
          category: 'MATCH_REMINDER',
          priority: 'URGENT',
          title: `Room ID & Password Ready: ${m.title}`,
          message: `Your custom room credentials are now unlocked for Slot #${slotNum} (${m.map} • ${m.matchTime}). Join the lobby before match lock.`,
          actionUrl: '/arena?view=my-arenas',
          actionLabel: 'Open Room Details',
          badge: 'ROOM READY',
          isUnread: eventTime > lastReadAt,
          createdAt: eventTime.toISOString(),
          meta: {
            matchId: m.id,
            slotNumber: slotNum,
            matchTime: m.matchTime,
            roomUnlocked: true,
          },
        });
      } else {
        const isSoon = minutesUntil <= 60 && minutesUntil >= -15;
        const reminderTime = j.createdAt;
        feed.push({
          id: `reminder-${m.id}-${j.id}`,
          category: 'MATCH_REMINDER',
          priority: isSoon ? 'IMPORTANT' : 'NORMAL',
          title: isSoon
            ? `Match Starting Soon: ${m.title}`
            : `Upcoming Match Reminder: ${m.title}`,
          message: `${m.gameMode.replace(/_/g, ' ')} • ${m.map} at ${m.matchTime} (Slot #${slotNum}). Room credentials unlock 15 minutes before start.`,
          actionUrl: '/arena?view=my-arenas',
          actionLabel: 'View Slot',
          badge: isSoon ? 'STARTING SOON' : `SLOT #${slotNum}`,
          isUnread: reminderTime > lastReadAt,
          createdAt: reminderTime.toISOString(),
          meta: {
            matchId: m.id,
            slotNumber: slotNum,
            matchTime: m.matchTime,
            roomUnlocked: false,
          },
        });
      }
    }

    // 2. Global Admin Broadcast Announcements
    for (const ann of announcements) {
      feed.push({
        id: `ann-${ann.id}`,
        category: 'ANNOUNCEMENT',
        priority: ann.priority,
        title: ann.title,
        message: ann.message,
        badge: 'ADMIN ANNOUNCEMENT',
        isUnread: ann.createdAt > lastReadAt,
        createdAt: ann.createdAt.toISOString(),
      });
    }

    // 3. Persistent User Notifications (e.g., Match Joined Successfully!)
    for (const n of userNotifications) {
      const metaObj = (n.metadata && typeof n.metadata === 'object' ? n.metadata : {}) as Record<string, any>;
      feed.push({
        id: `notif-${n.id}`,
        category: n.type === 'PAYMENT' ? 'WALLET' : n.type === 'ANNOUNCEMENT' ? 'ANNOUNCEMENT' : 'MATCH_REMINDER',
        priority: 'IMPORTANT',
        title: n.title,
        message: n.message,
        actionUrl: n.actionUrl || '/arena?view=my-arenas',
        actionLabel: 'View in My Arenas',
        badge: 'CONFIRMED',
        isUnread: !n.isRead && n.createdAt > lastReadAt,
        createdAt: n.createdAt.toISOString(),
        meta: {
          matchId: typeof metaObj.matchId === 'string' ? metaObj.matchId : undefined,
          slotNumber: typeof metaObj.slotNumber === 'number' ? metaObj.slotNumber : undefined,
          amount: typeof metaObj.entryFee === 'number' ? metaObj.entryFee : undefined,
        },
      });
    }

    // 4. Wallet Deposit / Prize / Refund Updates
    for (const txn of walletTxns) {
      const amt = Number(txn.amount);
      const isDeposit = txn.type === 'DEPOSIT';
      const isPrize = txn.type === 'PRIZE_WIN';
      feed.push({
        id: `wallet-${txn.id}`,
        category: 'WALLET',
        priority: 'NORMAL',
        title: isDeposit
          ? `Wallet Credited: +₹${amt.toFixed(2)}`
          : isPrize
          ? `Prize Winnings Credited: +₹${amt.toFixed(2)}`
          : `Match Refund Credited: +₹${amt.toFixed(2)}`,
        message: txn.description,
        actionUrl: '/arena/wallet',
        actionLabel: 'View Wallet',
        badge: txn.type.replace(/_/g, ' '),
        isUnread: txn.createdAt > lastReadAt,
        createdAt: txn.createdAt.toISOString(),
        meta: { amount: amt },
      });
    }

    // Sort chronologically (newest first), keeping URGENT room-ready alerts near top if unread
    feed.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const unreadCount = feed.filter((item) => item.isUnread).length;

    return Api.success({
      notifications: feed,
      unreadCount,
      lastReadAt: userRecord?.lastReadNotificationsAt?.toISOString() || null,
    });
  } catch (error: any) {
    return Api.serverError('Failed to load notifications', error.message);
  }
}

