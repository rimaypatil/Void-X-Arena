import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { prisma } from '@/lib/db/prisma';
import { AuthMiddleware } from '@/lib/auth/middleware';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    if (authUser.role !== 'ADMIN') {
      return Api.forbidden('Admin authorization required to update support tickets.');
    }

    const { id } = params;
    if (!id) {
      return Api.validationError('Ticket ID is required.');
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return Api.validationError('Invalid request payload. Expected JSON.');
    }

    const { status, adminNotes } = body;

    const existingTicket = await prisma.supportTicket.findUnique({
      where: { id },
    });

    if (!existingTicket) {
      return Api.notFound(`Support ticket with ID '${id}' not found.`);
    }

    const updateData: any = {};

    if (status !== undefined) {
      const upperStatus = String(status).toUpperCase();
      if (!['OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED'].includes(upperStatus)) {
        return Api.validationError('Invalid ticket status. Expected OPEN, IN_REVIEW, RESOLVED, or CLOSED.');
      }
      updateData.status = upperStatus;
      if (upperStatus === 'RESOLVED' || upperStatus === 'CLOSED') {
        updateData.resolvedAt = new Date();
        updateData.resolvedBy = authUser.userId;
      }
    }

    if (adminNotes !== undefined) {
      updateData.adminNotes = adminNotes ? String(adminNotes).trim() : null;
    }

    const updatedTicket = await prisma.supportTicket.update({
      where: { id },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            fullName: true,
            avatarId: true,
            avatarUrl: true,
            gameUid: true,
            gameName: true,
          },
        },
      },
    });

    return Api.success({
      ticket: {
        id: updatedTicket.id,
        ticketId: updatedTicket.ticketId,
        category: updatedTicket.category,
        description: updatedTicket.description,
        matchId: updatedTicket.matchId,
        tournamentId: updatedTicket.tournamentId,
        status: updatedTicket.status,
        adminNotes: updatedTicket.adminNotes,
        resolvedAt: updatedTicket.resolvedAt,
        updatedAt: updatedTicket.updatedAt,
        player: {
          id: updatedTicket.user.id,
          email: updatedTicket.user.email,
          username: updatedTicket.user.username,
          gameUid: updatedTicket.user.gameUid,
          gameName: updatedTicket.user.gameName,
        },
      },
    });
  } catch (error: any) {
    return Api.serverError('Failed to update support ticket', error.message);
  }
}
