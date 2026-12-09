import { prisma } from '@/lib/db/prisma';

export const APP_RELEASE_SETTING_KEY = 'app_release_config';

export interface AppReleaseConfig {
  versionCode: number;
  versionName: string;
  minRequiredVersionCode: number;
  forceUpdate: boolean;
  apkDownloadUrl: string;
  releaseNotes: string[];
  updatedAt: string;
}

const DEFAULT_RELEASE_NOTES = [
  'Official Void X Arena Season 4 launch build',
  'Instant UPI QR deposits & automated room credentials',
];

export function isValidHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getDefaultAppReleaseConfig(): AppReleaseConfig {
  const envUrl = (
    process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL ||
    process.env.NEXT_PUBLIC_ANDROID_APK_URL ||
    ''
  ).trim();

  return {
    versionCode: 1,
    versionName: '1.0.0',
    minRequiredVersionCode: 1,
    forceUpdate: false,
    apkDownloadUrl: isValidHttpsUrl(envUrl) ? envUrl : '',
    releaseNotes: DEFAULT_RELEASE_NOTES,
    updatedAt: new Date().toISOString(),
  };
}

export async function getAppReleaseConfig(): Promise<AppReleaseConfig> {
  const defaults = getDefaultAppReleaseConfig();
  try {
    const setting = await prisma.appSetting.findUnique({
      where: { key: APP_RELEASE_SETTING_KEY },
    });

    if (!setting || !setting.value || typeof setting.value !== 'object') {
      return defaults;
    }

    const raw = setting.value as Record<string, any>;
    const versionCode =
      Number.isInteger(Number(raw.versionCode)) && Number(raw.versionCode) >= 1
        ? Number(raw.versionCode)
        : defaults.versionCode;
    const minRequiredVersionCode =
      Number.isInteger(Number(raw.minRequiredVersionCode)) &&
      Number(raw.minRequiredVersionCode) >= 1
        ? Math.min(Number(raw.minRequiredVersionCode), versionCode)
        : defaults.minRequiredVersionCode;
    const versionName =
      typeof raw.versionName === 'string' && raw.versionName.trim()
        ? raw.versionName.trim()
        : defaults.versionName;
    const apkDownloadUrl =
      typeof raw.apkDownloadUrl === 'string' && isValidHttpsUrl(raw.apkDownloadUrl.trim())
        ? raw.apkDownloadUrl.trim()
        : defaults.apkDownloadUrl;
    const releaseNotes = Array.isArray(raw.releaseNotes)
      ? raw.releaseNotes.map((n) => String(n).trim()).filter(Boolean)
      : defaults.releaseNotes;

    return {
      versionCode,
      versionName,
      minRequiredVersionCode,
      forceUpdate: Boolean(raw.forceUpdate),
      apkDownloadUrl,
      releaseNotes: releaseNotes.length > 0 ? releaseNotes : DEFAULT_RELEASE_NOTES,
      updatedAt:
        typeof raw.updatedAt === 'string' && raw.updatedAt
          ? raw.updatedAt
          : setting.updatedAt.toISOString(),
    };
  } catch {
    return defaults;
  }
}

