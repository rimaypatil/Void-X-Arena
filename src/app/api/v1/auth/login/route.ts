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

    const { identifier, password, portal: rawPortal } = body;
    const portal = rawPortal === 'ADMIN' ? 'ADMIN' : 'PLAYER';

    if (!identifier || typeof identifier !== 'string' || !password || typeof password !== 'string') {
      return Api.validationError('Both identifier (email or username) and password are required.');
    }

    const trimmedIdentifier = identifier.trim();
    if (trimmedIdentifier.length < 3) {
      return Api.validationError('Please enter a valid email address or username (min 3 characters).');
    }

    if (password.trim().length === 0 || password.length < 6) {
      return Api.validationError('Password must be at least 6 characters long.');
    }

    // Look up user by email or username (case-insensitive)
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: trimmedIdentifier, mode: 'insensitive' } },
          { username: { equals: trimmedIdentifier, mode: 'insensitive' } },
        ],
      },
      include: {
        wallet: true,
      },
    });

    if (!user) {
      return Api.unauthorized('Invalid email/username or password.');
    }

    // Verify password hash
    const isValid = await PasswordService.verify(password, user.passwordHash);
    if (!isValid) {
      return Api.unauthorized('Invalid email/username or password.');
    }

    // Check account status
    if (user.status === 'BANNED' || user.status === 'SUSPENDED') {
      return Api.forbidden('This account has been suspended or banned. Please contact Void X Arena support.');
    }

    if (portal === 'ADMIN' && user.role !== 'ADMIN') {
      return Api.forbidden('This account does not have Administrator privileges.');
    }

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

    const response = Api.success({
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
    });
    const cookieName = portal === 'ADMIN' ? 'vxa_admin_refresh_token' : 'vxa_player_refresh_token';
    response.cookies.set(cookieName, refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    });
    return response;
  } catch (error: any) {
    return Api.serverError('Login failed due to a server error', error.message);
  }
}
