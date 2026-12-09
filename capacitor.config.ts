import fs from 'fs';
import path from 'path';

export interface CapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  server?: {
    url?: string;
    androidScheme?: string;
    cleartext?: boolean;
    allowNavigation?: string[];
  };
  plugins?: Record<string, any>;
}

function loadMobileEnv(): Record<string, string> {
  const result: Record<string, string> = {};
  try {
    const envPath = path.resolve(process.cwd(), '.env.mobile');
    if (fs.existsSync(envPath)) {
      const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
      for (const line of lines) {
        const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
        if (match && !line.trim().startsWith('#')) {
          let val = (match[2] || '').trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          result[match[1]] = val;
        }
      }
    }
  } catch {
    // Ignore file read errors in non-Node contexts
  }
  return result;
}

const mobileEnv = loadMobileEnv();
const isLiveReload = process.env.CAPACITOR_LIVE_RELOAD === 'true';
const isAdbDebug = process.env.BUILD_MOBILE_ADB === 'true' || mobileEnv.BUILD_MOBILE_ADB === 'true';

const resolvedApiUrl =
  process.env.MOBILE_API_URL ||
  mobileEnv.MOBILE_API_URL ||
  (isAdbDebug ? process.env.ADB_API_URL || 'http://127.0.0.1:8085' : '') ||
  process.env.PROD_API_URL ||
  mobileEnv.PROD_API_URL ||
  mobileEnv.NEXT_PUBLIC_API_URL ||
  mobileEnv.NEXT_PUBLIC_SITE_URL ||
  'https://voidxarena.gg';

const isNonProdBuild =
  isLiveReload ||
  isAdbDebug ||
  resolvedApiUrl.startsWith('http://') ||
  !resolvedApiUrl.includes('voidxarena.gg');

let customApiHost: string | null = null;
try {
  customApiHost = new URL(resolvedApiUrl).host;
} catch {
  customApiHost = null;
}

const allowNavigationList = Array.from(
  new Set([
    ...(isNonProdBuild ? ['127.0.0.1:8085', '127.0.0.1:8000', '127.0.0.1', 'localhost'] : []),
    ...(customApiHost ? [customApiHost] : []),
    'voidxarena.gg',
    '*.voidxarena.gg',
    'api.tranzupi.com',
    'fonts.googleapis.com',
    'fonts.gstatic.com',
  ])
);

const config: CapacitorConfig = {
  appId: 'com.voidxarena.app',
  appName: 'Void X Arena',
  webDir: 'out',
  server: {
    androidScheme: isLiveReload ? 'http' : 'https',
    cleartext: isNonProdBuild,
    ...(isLiveReload
      ? {
          url: process.env.CAPACITOR_SERVER_URL || 'http://10.0.2.2:8000',
          cleartext: true,
        }
      : {}),
    allowNavigation: allowNavigationList,
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#08080D',
      showSpinner: false,
      spinnerColor: '#7c3aed',
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: true,
    },
  },
};

export default config;
