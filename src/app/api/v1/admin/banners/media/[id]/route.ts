import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma } from '@/lib/db/prisma';
import { deleteBannerFile } from '@/lib/storage/bannerStorage';

export const dynamic = 'force-dynamic';

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { user: adminUser, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !adminUser) {
      return errorResponse;
    }

    const banner = await prisma.bannerAsset.findUnique({
      where: { id: params.id },
    });

    if (!banner) {
      return Api.notFound('Banner asset not found.');
    }

    await deleteBannerFile(banner.storagePath);
    await prisma.bannerAsset.delete({
      where: { id: banner.id },
    });

    const response = Api.success({ deletedId: banner.id });
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return response;
  } catch (error: any) {
    return Api.serverError('Failed to delete banner asset.', error?.message);
  }
}

