import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export interface ContactMessageRow {
  id: string;
  name: string;
  email: string;
  message: string;
  status: 'unread' | 'resolved';
  createdAt: Date;
}

export async function GET(request: NextRequest) {
  try {
    const { user, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !user) return errorResponse;

    const messages = await prisma.$queryRaw<ContactMessageRow[]>`
      SELECT id::text AS id, name, email, message, status, created_at AS "createdAt"
      FROM public.contact_messages
      ORDER BY created_at DESC
    `;

    const unreadCount = messages.filter((m) => m.status === 'unread').length;

    const res = Api.success({ messages, unreadCount });
    res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res;
  } catch (error: any) {
    return Api.serverError('Failed to load contact messages.', error.message);
  }
}

