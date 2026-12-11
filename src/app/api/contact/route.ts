import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { prisma } from '@/lib/db/prisma';

export const dynamic = 'force-dynamic';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return Api.validationError('Invalid JSON payload.');
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (name.length < 1 || name.length > 100) {
      return Api.validationError('Name is required and must be 100 characters or fewer.');
    }

    if (!EMAIL_REGEX.test(email) || email.length > 254) {
      return Api.validationError('Please enter a valid email address.');
    }

    if (message.length < 1 || message.length > 2000) {
      return Api.validationError('Message is required and must be 2,000 characters or fewer.');
    }

    const inserted = await prisma.$queryRaw<Array<{ id: string; createdAt: Date }>>`
      INSERT INTO public.contact_messages (name, email, message, status)
      VALUES (${name}, ${email}, ${message}, 'unread')
      RETURNING id::text AS id, created_at AS "createdAt"
    `;

    return Api.created({
      id: inserted[0]?.id,
      createdAt: inserted[0]?.createdAt,
      message: 'Message received! Our support desk will reply to your email shortly.',
    });
  } catch (error: any) {
    return Api.serverError('Failed to submit contact message.', error.message);
  }
}

