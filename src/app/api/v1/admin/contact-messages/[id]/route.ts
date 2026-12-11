import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !user) return errorResponse;

    if (!UUID_REGEX.test(params.id)) {
      return Api.validationError('Invalid message ID.');
    }

    const body = await request.json().catch(() => null);
    const status = body?.status === 'resolved' ? 'resolved' : body?.status === 'unread' ? 'unread' : null;
    if (!status) {
      return Api.validationError('Status must be "unread" or "resolved".');
    }

    const updated = await prisma.$queryRaw<Array<{ id: string; status: string }>>`
      UPDATE public.contact_messages
      SET status = ${status}
      WHERE id = ${params.id}::uuid
      RETURNING id::text AS id, status
    `;

    if (updated.length === 0) {
      return Api.notFound('Message not found.');
    }

    return Api.success(updated[0]);
  } catch (error: any) {
    return Api.serverError('Failed to update message status.', error.message);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !user) return errorResponse;

    if (!UUID_REGEX.test(params.id)) {
      return Api.validationError('Invalid message ID.');
    }

    const deletedCount = await prisma.$executeRaw`
      DELETE FROM public.contact_messages
      WHERE id = ${params.id}::uuid
    `;

    if (!deletedCount) {
      return Api.notFound('Message not found.');
    }

    return Api.success({ deleted: true, id: params.id });
  } catch (error: any) {
    return Api.serverError('Failed to delete message.', error.message);
  }
}

