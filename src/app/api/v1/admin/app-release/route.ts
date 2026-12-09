import { NextRequest } from 'next/server';
import { Api } from '@/lib/api/response';
import { AuthMiddleware } from '@/lib/auth/middleware';
import { prisma } from '@/lib/db/prisma';
import {
  APP_RELEASE_SETTING_KEY,
  AppReleaseConfig,
  getAppReleaseConfig,
  isValidHttpsUrl,
} from '@/lib/app/appReleaseConfig';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { user: adminUser, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !adminUser) {
      return errorResponse;
    }

    const config = await getAppReleaseConfig();
    return Api.success(config);
  } catch (error: any) {
    return Api.serverError('Failed to fetch app release configuration', error.message);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { user: adminUser, errorResponse } = await AuthMiddleware.requireAdmin(request);
    if (errorResponse || !adminUser) {
      return errorResponse;
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return Api.validationError('Invalid JSON payload.');
    }

    const versionCode = Number(body.versionCode);
    const minRequiredVersionCode =
      body.minRequiredVersionCode !== undefined
        ? Number(body.minRequiredVersionCode)
        : 1;
    const versionName = typeof body.versionName === 'string' ? body.versionName.trim() : '';
    const apkDownloadUrl =
      typeof body.apkDownloadUrl === 'string' ? body.apkDownloadUrl.trim() : '';
    const forceUpdate = Boolean(body.forceUpdate);
    const rawNotes = Array.isArray(body.releaseNotes) ? body.releaseNotes : [];
    const releaseNotes = rawNotes
      .map((item: unknown) => String(item).trim())
      .filter((item: string) => item.length > 0);

    if (!Number.isInteger(versionCode) || versionCode < 1) {
      return Api.validationError('versionCode must be a positive integer (>= 1).');
    }

    if (
      !Number.isInteger(minRequiredVersionCode) ||
      minRequiredVersionCode < 1 ||
      minRequiredVersionCode > versionCode
    ) {
      return Api.validationError(
        'minRequiredVersionCode must be an integer between 1 and versionCode.'
      );
    }

    if (!/^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$/.test(versionName)) {
      return Api.validationError('versionName must be a valid semver string (e.g. 1.0.1).');
    }

    if (!isValidHttpsUrl(apkDownloadUrl)) {
      return Api.validationError('apkDownloadUrl must be a valid https:// URL.');
    }

    const updatedAt = new Date().toISOString();
    const nextConfig: AppReleaseConfig = {
      versionCode,
      versionName,
      minRequiredVersionCode,
      forceUpdate,
      apkDownloadUrl,
      releaseNotes:
        releaseNotes.length > 0
          ? releaseNotes
          : ['Performance improvements and bug fixes'],
      updatedAt,
    };

    await prisma.$transaction([
      prisma.appSetting.upsert({
        where: { key: APP_RELEASE_SETTING_KEY },
        update: {
          value: nextConfig as any,
          description: 'Self-hosted Android APK release metadata and auto-update config',
        },
        create: {
          key: APP_RELEASE_SETTING_KEY,
          value: nextConfig as any,
          description: 'Self-hosted Android APK release metadata and auto-update config',
        },
      }),
      prisma.auditLog.create({
        data: {
          actorId: adminUser.userId,
          actorRole: adminUser.role,
          action: 'UPDATE_APP_RELEASE',
          entityType: 'AppSetting',
          entityId: APP_RELEASE_SETTING_KEY,
          details: nextConfig as any,
        },
      }),
    ]);

    return Api.success(nextConfig);
  } catch (error: any) {
    return Api.serverError('Failed to update app release configuration', error.message);
  }
}

