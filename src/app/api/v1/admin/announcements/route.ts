import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { prisma } from '@/lib/db/prisma';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { AnnouncementPriority } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse) return errorResponse;

    const announcements = await prisma.announcement.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return Api.success({ announcements });
  } catch (error: any) {
    return Api.serverError('Failed to fetch announcements', error.message);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user: adminUser, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !adminUser) return errorResponse!;

    const body = await request.json().catch(() => null);
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    const rawPriority = String(body?.priority || 'NORMAL').toUpperCase();
    const priority: AnnouncementPriority =
      rawPriority === 'URGENT' || rawPriority === 'IMPORTANT' ? rawPriority : 'NORMAL';

    if (!title || !message) {
      return Api.validationError('Both announcement title and message are required.');
    }

    const expiresAt = body?.expiresAt ? new Date(body.expiresAt) : null;

    const announcement = await prisma.announcement.create({
      data: {
        title,
        message,
        priority,
        isActive: true,
        createdById: adminUser.userId,
        expiresAt: expiresAt && !isNaN(expiresAt.getTime()) ? expiresAt : null,
      },
    });

    return Api.created({ announcement });
  } catch (error: any) {
    return Api.serverError('Failed to publish announcement', error.message);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse) return errorResponse;

    const id = request.nextUrl.searchParams.get('id')?.trim();
    if (!id) {
      return Api.validationError('Announcement id is required.');
    }

    await prisma.announcement.update({
      where: { id },
      data: { isActive: false },
    });

    return Api.success({ deactivated: true, id });
  } catch (error: any) {
    return Api.serverError('Failed to deactivate announcement', error.message);
  }
}

