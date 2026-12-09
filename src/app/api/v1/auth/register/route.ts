import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { ErrorCodes } from '@/lib/api/errors';
import { PasswordService } from '@/lib/auth/password';
import { JwtService } from '@/lib/auth/jwt';
import { prisma } from '@/lib/db/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return Api.validationError('Invalid request payload. Expected JSON.');
    }

    const { email, username, password, fullName, phone, gameUid, gameName } = body;

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedUsername = typeof username === 'string' ? username.trim() : '';
    const rawPassword = typeof password === 'string' ? password : '';
    const normalizedGameUid = typeof gameUid === 'string' ? gameUid.trim() : '';
    // Preserve exact pasted Unicode symbols, emojis, and zero-width joiners in IGN
    const normalizedGameName = typeof gameName === 'string' ? gameName.trim() : '';
    const normalizedPhone = typeof phone === 'string' ? phone.trim() : '';

    // Strict validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return Api.validationError('Please enter a valid email address.');
    }

    if (
      normalizedUsername.length < 3 ||
      normalizedUsername.length > 20 ||
      !/^[a-zA-Z0-9_]+$/.test(normalizedUsername)
    ) {
      return Api.validationError(
        'Username must be 3–20 characters and contain only letters, numbers, and underscores.'
      );
    }

    if (rawPassword.trim().length === 0 || rawPassword.length < 6 || rawPassword.length > 128) {
      return Api.validationError(
        'Password must be 6–128 characters and cannot be whitespace only.'
      );
    }

    if (!/^\d{6,15}$/.test(normalizedGameUid)) {
      return Api.validationError('Free Fire UID is required and must be 6–15 digits.');
    }

    if (normalizedGameName.length < 1 || normalizedGameName.length > 40) {
      return Api.validationError(
        'In-Game Name (IGN) is required and must be 40 characters or fewer.'
      );
    }

    // Check for existing user (case-insensitive email & username, exact Free Fire UID)
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: normalizedEmail, mode: 'insensitive' } },
          { username: { equals: normalizedUsername, mode: 'insensitive' } },
          { gameUid: normalizedGameUid },
          ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
        ],
      },
    });

    if (existing) {
      if (existing.email.toLowerCase() === normalizedEmail) {
        return Api.error(
          ErrorCodes.VALIDATION_ERROR,
          'An account with this email address already exists.',
          undefined,
          409
        );
      }
      if (existing.username.toLowerCase() === normalizedUsername.toLowerCase()) {
        return Api.error(
          ErrorCodes.VALIDATION_ERROR,
          'This username is already taken. Please choose another.',
          undefined,
          409
        );
      }
      if (existing.gameUid === normalizedGameUid) {
        return Api.error(
          ErrorCodes.VALIDATION_ERROR,
          'This Free Fire UID is already registered to another account.',
          undefined,
          409
        );
      }
      return Api.error(
        ErrorCodes.VALIDATION_ERROR,
        'Phone number is already associated with another account.',
        undefined,
        409
      );
    }

    // Securely hash password
    const passwordHash = await PasswordService.hash(rawPassword);

    // Create user and initialize wallet atomically
    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        username: normalizedUsername,
        fullName: typeof fullName === 'string' && fullName.trim() ? fullName.trim() : null,
        phone: normalizedPhone || null,
        passwordHash,
        role: 'USER', // Strictly non-privileged
        status: 'ACTIVE',
        gameUid: normalizedGameUid,
        gameName: normalizedGameName,
        wallet: {
          create: {
            balance: 0,
            winningBalance: 0,
            depositBalance: 0,
            bonusBalance: 0,
          },
        },
        playerStats: {
          create: {
            booyahs: 0,
            podiumFinishes: 0,
            verifiedKills: 0,
          },
        },
      },
      include: {
        wallet: true,
        playerStats: true,
      },
    });

    // Generate tokens
    const { token: accessToken, expiresInSeconds } = JwtService.generateAccessToken({
      userId: user.id,
      role: user.role,
      username: user.username,
      gameUid: user.gameUid,
    });

    const { token: refreshToken, expiresAt } = JwtService.generateRefreshToken({
      userId: user.id,
      role: user.role,
      username: user.username,
    });

    // Save refresh token record
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshToken,
        expiresAt,
        deviceInfo: request.headers.get('user-agent') || 'Mobile Client',
      },
    });

    return Api.success(
      {
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          fullName: user.fullName,
          role: user.role,
          gameUid: user.gameUid,
          gameName: user.gameName,
          wallet: {
            balance: Number(user.wallet?.balance || 0),
            winningBalance: Number(user.wallet?.winningBalance || 0),
          },
          createdAt: user.createdAt,
        },
        tokens: {
          accessToken,
          refreshToken,
          expiresInSeconds,
          tokenType: 'Bearer',
        },
      },
      undefined,
      201
    );
  } catch (error: any) {
    if (error?.code === 'P2002') {
      const target = Array.isArray(error?.meta?.target) ? error.meta.target.join(',') : '';
      if (target.includes('email')) {
        return Api.error(ErrorCodes.VALIDATION_ERROR, 'An account with this email address already exists.', undefined, 409);
      }
      if (target.includes('username')) {
        return Api.error(ErrorCodes.VALIDATION_ERROR, 'This username is already taken. Please choose another.', undefined, 409);
      }
      if (target.includes('gameUid')) {
        return Api.error(ErrorCodes.VALIDATION_ERROR, 'This Free Fire UID is already registered to another account.', undefined, 409);
      }
    }
    return Api.serverError('Registration failed due to a server error', error.message);
  }
}
