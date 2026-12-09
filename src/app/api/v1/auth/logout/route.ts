import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { prisma } from '@/lib/db/prisma';
import { AuthMiddleware } from '@/lib/auth/middleware';

export async function POST(request: NextRequest) {
  try {
    const { user } = await AuthMiddleware.authenticate(request);
    const body = await request.json().catch(() => null);
    const portal = body?.portal === 'ADMIN' ? 'ADMIN' : 'PLAYER';
    const cookieName = portal === 'ADMIN' ? 'vxa_admin_refresh_token' : 'vxa_player_refresh_token';
    const refreshToken = body?.refreshToken || request.cookies.get(cookieName)?.value;

    if (refreshToken) {
      await prisma.refreshToken.updateMany({
        where: { token: refreshToken },
        data: { isRevoked: true },
      });
    } else if (user) {
      // If no specific refresh token provided, revoke active sessions for this user
      await prisma.refreshToken.updateMany({
        where: { userId: user.userId, isRevoked: false },
        data: { isRevoked: true },
      });
    }

    const response = Api.success({ message: 'Logged out successfully.' });
    response.cookies.set(cookieName, '', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
    return response;
  } catch (error: any) {
    return Api.serverError('Logout failed', error.message);
  }
}
