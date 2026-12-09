import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { prisma } from '@/lib/db/prisma';
import { AuthMiddleware } from '@/lib/auth/middleware';

export async function GET(request: NextRequest) {
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    if (authUser.role !== 'ADMIN') {
      return Api.forbidden('Admin authorization required to access support management.');
    }

    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('q') || searchParams.get('search') || '').trim();
    const statusFilter = (searchParams.get('status') || '').trim().toUpperCase();
    const categoryFilter = (searchParams.get('category') || '').trim().toUpperCase();

    const whereClause: any = {};

    if (statusFilter && ['OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED'].includes(statusFilter)) {
      whereClause.status = statusFilter;
    }

    if (categoryFilter) {
      whereClause.category = categoryFilter;
    }

    if (query) {
      whereClause.OR = [
        { ticketId: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { matchId: { contains: query, mode: 'insensitive' } },
        { tournamentId: { contains: query, mode: 'insensitive' } },
        { user: { email: { contains: query, mode: 'insensitive' } } },
        { user: { username: { contains: query, mode: 'insensitive' } } },
        { user: { gameUid: { contains: query, mode: 'insensitive' } } },
        { user: { gameName: { contains: query, mode: 'insensitive' } } },
      ];
    }

    const tickets = await prisma.supportTicket.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            fullName: true,
            phone: true,
            avatarId: true,
            avatarUrl: true,
            gameUid: true,
            gameName: true,
            role: true,
            status: true,
          },
        },
      },
    });

    return Api.success({
      tickets: tickets.map((t) => ({
        id: t.id,
        ticketId: t.ticketId,
        category: t.category,
        description: t.description,
        matchId: t.matchId,
        tournamentId: t.tournamentId,
        status: t.status,
        adminNotes: t.adminNotes,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
        resolvedAt: t.resolvedAt,
        player: {
          id: t.user.id,
          email: t.user.email,
          username: t.user.username,
          fullName: t.user.fullName,
          avatarId: t.user.avatarId || t.user.avatarUrl || 'male_01',
          gameUid: t.user.gameUid,
          gameName: t.user.gameName,
        },
      })),
      totalCount: tickets.length,
    });
  } catch (error: any) {
    return Api.serverError('Failed to fetch admin support tickets', error.message);
  }
}
