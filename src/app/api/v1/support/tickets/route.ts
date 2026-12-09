import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { prisma } from '@/lib/db/prisma';
import { AuthMiddleware } from '@/lib/auth/middleware';

const VALID_CATEGORIES = [
  'ROOM_ID',
  'MATCH_ISSUE',
  'PAYMENT_ISSUE',
  'WALLET_ISSUE',
  'TOURNAMENT_ISSUE',
  'ACCOUNT_ISSUE',
  'TECHNICAL_PROBLEM',
  'OTHER',
];

export async function GET(request: NextRequest) {
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    const tickets = await prisma.supportTicket.findMany({
      where: { userId: authUser.userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        ticketId: true,
        category: true,
        description: true,
        matchId: true,
        tournamentId: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        resolvedAt: true,
      },
    });

    return Api.success({ tickets });
  } catch (error: any) {
    return Api.serverError('Failed to fetch support requests', error.message);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return Api.validationError('Invalid request payload. Expected JSON.');
    }

    const { category, description, matchId, tournamentId } = body;

    if (!category || !VALID_CATEGORIES.includes(String(category).toUpperCase())) {
      return Api.validationError('Please select a valid issue type category.');
    }

    const descStr = String(description || '').trim();
    if (!descStr || descStr.length < 5) {
      return Api.validationError('Please describe your issue in detail (at least 5 characters).');
    }

    // Generate unique Ticket ID (e.g. VX-SUP-10842)
    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    const ticketId = `VX-SUP-${randomSuffix}`;

    const ticket = await prisma.supportTicket.create({
      data: {
        ticketId,
        userId: authUser.userId,
        category: String(category).toUpperCase() as any,
        description: descStr,
        matchId: matchId ? String(matchId).trim() : null,
        tournamentId: tournamentId ? String(tournamentId).trim() : null,
        status: 'OPEN',
      },
    });

    return Api.created(
      {
        ticket: {
          id: ticket.id,
          ticketId: ticket.ticketId,
          category: ticket.category,
          description: ticket.description,
          matchId: ticket.matchId,
          tournamentId: ticket.tournamentId,
          status: ticket.status,
          createdAt: ticket.createdAt,
        },
      },
      { message: 'Support ticket submitted successfully.' }
    );
  } catch (error: any) {
    return Api.serverError('Failed to submit support request', error.message);
  }
}
