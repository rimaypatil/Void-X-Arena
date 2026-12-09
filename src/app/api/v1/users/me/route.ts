import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { ErrorCodes } from '@/lib/api/errors';
import { prisma } from '@/lib/db/prisma';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { AVATARS_CONFIG, isAvatarLocked } from '@/config/avatars';

export async function GET(request: NextRequest) {
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    const user = await prisma.user.findUnique({
      where: { id: authUser.userId },
      include: {
        wallet: true,
        _count: {
          select: {
            joinings: { where: { status: 'CONFIRMED' } },
            notifications: { where: { isRead: false } },
          },
        },
      },
    });

    if (!user) {
      return Api.unauthorized('User not found.');
    }

    return Api.success({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        fullName: user.fullName,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        avatarId: user.avatarId || 'male_01',
        role: user.role,
        status: user.status,
        gameUid: user.gameUid,
        gameName: user.gameName,
        wallet: {
          balance: Number(user.wallet?.balance || 0),
          winningBalance: Number(user.wallet?.winningBalance || 0),
          depositBalance: Number(user.wallet?.depositBalance || 0),
          bonusBalance: Number(user.wallet?.bonusBalance || 0),
          currency: user.wallet?.currency || 'INR',
        },
        stats: {
          confirmedMatchesCount: user._count.joinings,
          unreadNotificationsCount: user._count.notifications,
        },
        createdAt: user.createdAt,
      },
    });
  } catch (error: any) {
    return Api.serverError('Failed to fetch profile', error.message);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { user: authUser, errorResponse } = await AuthMiddleware.authenticate(request);
    if (errorResponse || !authUser) {
      return errorResponse;
    }

    const body = await request.json().catch(() => null);
    if (!body) {
      return Api.validationError('Invalid request payload. Expected JSON.');
    }

    const { username, email, gameUid, gameName, avatarId } = body;

    // 1. Avatar Validation
    if (avatarId !== undefined && avatarId !== null) {
      const avatarStr = String(avatarId).trim();
      const knownAvatar = AVATARS_CONFIG.find((a) => a.id === avatarStr);

      if (!knownAvatar) {
        return Api.validationError(`Invalid character avatar ID '${avatarStr}'.`);
      }

      if (isAvatarLocked(avatarStr)) {
        return Api.validationError('Selected character avatar is currently locked.');
      }
    }

    // 2. Username Validation & Uniqueness
    if (username !== undefined) {
      const userStr = String(username).trim();
      if (!userStr || userStr.length < 3 || userStr.length > 20) {
        return Api.validationError('Username must be between 3 and 20 characters long.');
      }
      if (!/^[a-zA-Z0-9_]+$/.test(userStr)) {
        return Api.validationError('Username can only contain letters, numbers, and underscores.');
      }

      const existingUser = await prisma.user.findFirst({
        where: {
          username: { equals: userStr, mode: 'insensitive' },
          id: { not: authUser.userId },
        },
      });

      if (existingUser) {
        return Api.error(ErrorCodes.VALIDATION_ERROR, 'This username is already taken. Please choose another.', undefined, 409);
      }
    }

    // 3. Email Validation & Uniqueness
    if (email !== undefined) {
      const emailStr = String(email).toLowerCase().trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr)) {
        return Api.validationError('A valid email address is required.');
      }

      const existingEmail = await prisma.user.findFirst({
        where: {
          email: { equals: emailStr, mode: 'insensitive' },
          id: { not: authUser.userId },
        },
      });

      if (existingEmail) {
        return Api.error(ErrorCodes.VALIDATION_ERROR, 'An account with this email address already exists.', undefined, 409);
      }
    }

    // 4. Free Fire UID Validation & Uniqueness
    if (gameUid !== undefined && gameUid !== null && String(gameUid).trim().length > 0) {
      const uidStr = String(gameUid).trim();
      if (!/^\d{6,15}$/.test(uidStr)) {
        return Api.validationError('Free Fire UID must be 6–15 digits.');
      }

      const existingUid = await prisma.user.findFirst({
        where: {
          gameUid: uidStr,
          id: { not: authUser.userId },
        },
      });

      if (existingUid) {
        return Api.error(
          ErrorCodes.VALIDATION_ERROR,
          'This Free Fire UID is already registered to another account.',
          undefined,
          409
        );
      }
    }

    // 5. Free Fire IGN Validation (unrestricted Unicode paste, trimmed, max 40 chars)
    if (gameName !== undefined && gameName !== null && String(gameName).trim().length > 0) {
      const ignStr = String(gameName).trim();
      if (ignStr.length < 1 || ignStr.length > 40) {
        return Api.validationError('In-game name must be between 1 and 40 characters.');
      }
    }

    // 6. Execute Database Update
    const updatedUser = await prisma.user.update({
      where: { id: authUser.userId },
      data: {
        ...(username ? { username: String(username).trim() } : {}),
        ...(email ? { email: String(email).toLowerCase().trim() } : {}),
        ...(gameUid !== undefined ? { gameUid: gameUid ? String(gameUid).trim() : null } : {}),
        ...(gameName !== undefined ? { gameName: gameName ? String(gameName).trim() : null } : {}),
        ...(avatarId ? { avatarId: String(avatarId).trim(), avatarUrl: String(avatarId).trim() } : {}),
      },
      include: {
        wallet: true,
        _count: {
          select: {
            joinings: { where: { status: 'CONFIRMED' } },
            notifications: { where: { isRead: false } },
          },
        },
      },
    });

    return Api.success(
      {
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          username: updatedUser.username,
          fullName: updatedUser.fullName,
          phone: updatedUser.phone,
          avatarUrl: updatedUser.avatarUrl,
          avatarId: updatedUser.avatarId || 'male_01',
          role: updatedUser.role,
          status: updatedUser.status,
          gameUid: updatedUser.gameUid,
          gameName: updatedUser.gameName,
          wallet: {
            balance: Number(updatedUser.wallet?.balance || 0),
            winningBalance: Number(updatedUser.wallet?.winningBalance || 0),
            depositBalance: Number(updatedUser.wallet?.depositBalance || 0),
            bonusBalance: Number(updatedUser.wallet?.bonusBalance || 0),
            currency: updatedUser.wallet?.currency || 'INR',
          },
          stats: {
            confirmedMatchesCount: updatedUser._count.joinings,
            unreadNotificationsCount: updatedUser._count.notifications,
          },
          createdAt: updatedUser.createdAt,
        },
      },
      { message: 'Profile updated successfully.' }
    );
  } catch (error: any) {
    return Api.serverError('Failed to update profile', error.message);
  }
}
