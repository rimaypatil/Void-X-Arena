import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { prisma } from '@/lib/db/prisma';
import { AuthMiddleware } from '@/lib/auth/middleware';

export async function POST(request: NextRequest) {
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    const readAt = new Date();

    await prisma.$transaction([
      prisma.user.update({
        where: { id: authUser.userId },
        data: { lastReadNotificationsAt: readAt },
      }),
      prisma.notification.updateMany({
        where: { userId: authUser.userId, isRead: false },
        data: { isRead: true },
      }),
    ]);

    return Api.success({
      markedRead: true,
      readAt: readAt.toISOString(),
    });
  } catch (error: any) {
    return Api.serverError('Failed to mark notifications as read', error.message);
  }
}

