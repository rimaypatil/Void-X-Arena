import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma, withDbRetry } from '@/lib/db/prisma';
import {
  ALLOWED_BANNER_MIMES,
  DEFAULT_PRESET_BANNERS,
  MAX_BANNER_BYTES,
  uploadBannerFile,
} from '@/lib/storage/bannerStorage';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { user: adminUser, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !adminUser) {
      return errorResponse;
    }

    const banners = await withDbRetry(
      () =>
        prisma.bannerAsset.findMany({
          orderBy: { createdAt: 'desc' },
        }),
      { operationName: 'api.admin.banners.media.GET', isIdempotent: true }
    );

    const response = Api.success({
      banners,
      presets: DEFAULT_PRESET_BANNERS,
    });
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return response;
  } catch (error: any) {
    return Api.serverError('Failed to fetch banner library.', error?.message);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { user: adminUser, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !adminUser) {
      return errorResponse;
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return Api.badRequest('Invalid multipart form data.');
    }

    const file = formData.get('file');
    const rawTitle = formData.get('title');

    if (!(file instanceof File)) {
      return Api.badRequest('Please select an image file to upload.');
    }

    if (!ALLOWED_BANNER_MIMES.has(file.type)) {
      return Api.badRequest('Unsupported file type. Only JPG, PNG, and WEBP images are allowed.');
    }

    if (file.size <= 0 || file.size > MAX_BANNER_BYTES) {
      return Api.badRequest('Banner file size must be between 1 byte and 5 MB.');
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { imageUrl, storagePath } = await uploadBannerFile({
      buffer,
      mimeType: file.type,
    });

    const fallbackTitle = file.name.replace(/\.[^/.]+$/, '').trim() || 'Tournament Banner';
    const title =
      typeof rawTitle === 'string' && rawTitle.trim().length > 0
        ? rawTitle.trim()
        : fallbackTitle;

    const banner = await prisma.bannerAsset.create({
      data: {
        title,
        imageUrl,
        storagePath,
        mimeType: file.type,
        fileSize: file.size,
        uploadedById: adminUser.userId,
      },
    });

    const response = Api.created({ banner });
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    return response;
  } catch (error: any) {
    return Api.serverError('Failed to upload banner image.', error?.message);
  }
}

