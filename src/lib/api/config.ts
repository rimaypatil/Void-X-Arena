/**
 * Central API Configuration & Safe Networking Diagnostics
 * 
 * Platform-Aware URL Resolution:
 * - Desktop / Mobile Web Browser: Relative same-origin paths (/api/v1/...) with zero CORS friction.
 * - Physical Android APK (Capacitor + ADB Reverse): Resolved to http://127.0.0.1:8000/api/v1 via USB reverse bridge.
 * - Production Android APK: Resolved to production backend (https://voidxarena.gg).
 */

import { Capacitor } from '@capacitor/core';

export const DEFAULT_PROD_API_BASE_URL = 'https://voidxarena.gg';
export const DEV_ADB_REVERSE_API_URL = 'http://127.0.0.1:8085';
export const RUNTIME_OVERRIDE_STORAGE_KEY = 'vxa_dev_api_url';

export type ApiResolutionSource =
  | 'RUNTIME_OVERRIDE'
  | 'MOBILE_BUILD_OVERRIDE'
  | 'ADB_REVERSE'
  | 'ENV_DEFAULT'
  | 'PROD_FALLBACK';

function normalizeBaseUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let clean = rawUrl.trim().replace(/\/+$/, '');
  if (clean.endsWith('/api/v1')) {
    clean = clean.slice(0, -7);
  }
  if (clean.startsWith('http://') || clean.startsWith('https://')) {
    return clean;
  }
  return null;
}

/**
 * Sets or clears the runtime developer API URL override stored in localStorage.
 */
export function setRuntimeApiOverride(url: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!url || !url.trim()) {
      localStorage.removeItem(RUNTIME_OVERRIDE_STORAGE_KEY);
      return;
    }
    const clean = normalizeBaseUrl(url);
    if (clean) {
      localStorage.setItem(RUNTIME_OVERRIDE_STORAGE_KEY, clean);
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Returns true strictly when running inside an installed Capacitor native shell (Android or iOS).
 * Returns false on desktop web and mobile browsers.
 */
export function isNativeMobileApp(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Returns the detected runtime platform ('android' | 'ios' | 'web').
 */
export function getAppPlatform(): 'android' | 'ios' | 'web' {
  if (typeof window === 'undefined') return 'web';
  try {
    const platform = Capacitor.getPlatform();
    return platform === 'android' || platform === 'ios' ? platform : 'web';
  } catch {
    return 'web';
  }
}

/**
 * Resolves the active API base URL and its exact resolution source in strict priority order:
 * 1. Runtime Developer Override (localStorage 'vxa_dev_api_url')
 * 2. Build-Time Mobile Override (NEXT_PUBLIC_MOBILE_API_URL)
 * 3. ADB Reverse Flag (NEXT_PUBLIC_USE_ADB_REVERSE === 'true')
 * 4. General API / Site URL (NEXT_PUBLIC_API_URL / NEXT_PUBLIC_SITE_URL)
 * 5. Production Fallback (https://voidxarena.gg)
 */
export function getActiveApiDiagnosticInfo(): {
  activeUrl: string;
  source: ApiResolutionSource;
} {
  // 1. Runtime Developer Override (highest priority)
  if (typeof window !== 'undefined') {
    try {
      const runtimeUrl = normalizeBaseUrl(localStorage.getItem(RUNTIME_OVERRIDE_STORAGE_KEY));
      if (runtimeUrl) {
        return { activeUrl: runtimeUrl, source: 'RUNTIME_OVERRIDE' };
      }
    } catch {
      // Ignore storage access errors
    }
  }

  // 2. Build-Time Mobile Override (must override NEXT_PUBLIC_API_URL / NEXT_PUBLIC_SITE_URL / defaults)
  const mobileBuildOverride = normalizeBaseUrl(process.env.NEXT_PUBLIC_MOBILE_API_URL);
  if (mobileBuildOverride) {
    return { activeUrl: mobileBuildOverride, source: 'MOBILE_BUILD_OVERRIDE' };
  }

  // 3. ADB Reverse Flag
  if (process.env.NEXT_PUBLIC_USE_ADB_REVERSE === 'true') {
    return { activeUrl: DEV_ADB_REVERSE_API_URL, source: 'ADB_REVERSE' };
  }

  // 4. General API / Site URL
  const envDefault = normalizeBaseUrl(
    process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_SITE_URL
  );
  if (envDefault) {
    return { activeUrl: envDefault, source: 'ENV_DEFAULT' };
  }

  // 5. Production Fallback
  return { activeUrl: DEFAULT_PROD_API_BASE_URL, source: 'PROD_FALLBACK' };
}

/**
 * Resolves the appropriate base API origin for the current platform.
 */
export function getApiBaseUrl(): string {
  // Desktop & Mobile Web Browsers:
  // Always use empty base URL so relative paths (/api/v1/...) resolve to same-origin window.location.origin
  if (!isNativeMobileApp()) {
    return '';
  }

  return getActiveApiDiagnosticInfo().activeUrl;
}

/**
 * Resolves any endpoint path into a fully qualified, platform-accurate URL.
 */
export function getApiUrl(path: string): string {
  if (!path) return '';

  // Preserve absolute URLs untouched
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const baseUrl = getApiBaseUrl();

  if (!baseUrl) {
    return cleanPath;
  }

  return `${baseUrl}${cleanPath}`;
}

export type NetworkErrorCategory =
  | 'SUCCESS'
  | 'CONNECTION_REFUSED'
  | 'TIMEOUT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'SERVER_ERROR'
  | 'NOT_FOUND'
  | 'INVALID_JSON'
  | 'NETWORK_ERROR';

export interface NetworkDiagnostic {
  timestamp: string;
  platform: 'android' | 'ios' | 'web';
  isNative: boolean;
  baseUrl: string;
  endpoint: string;
  resolvedUrl: string;
  method: string;
  status?: number;
  durationMs: number;
  category: NetworkErrorCategory;
  friendlyMessage: string;
}

/**
 * Structured diagnostic logger.
 * IMPORTANT SECURITY INVARIANT: NEVER logs passwords, tokens, auth headers, or credentials.
 */
export function logNetworkDiagnostic(diagnostic: NetworkDiagnostic): void {
  const isErr = diagnostic.category !== 'SUCCESS';
  const logFn = isErr ? console.warn : console.log;

  logFn(`[VXA Network ${diagnostic.category}]`, {
    timestamp: diagnostic.timestamp,
    platform: diagnostic.platform,
    isNative: diagnostic.isNative,
    baseUrl: diagnostic.baseUrl || '(same-origin)',
    endpoint: diagnostic.endpoint,
    resolvedUrl: diagnostic.resolvedUrl,
    method: diagnostic.method,
    status: diagnostic.status ?? 'N/A',
    duration: `${diagnostic.durationMs}ms`,
    category: diagnostic.category,
    message: diagnostic.friendlyMessage,
  });
}

/**
 * Enhanced fetch wrapper with timeout, CORS handling, and safe connectivity diagnostics.
 */
export async function apiFetchWithDiagnostics<T = any>(
  endpoint: string,
  options: RequestInit = {},
  timeoutMs = 7000
): Promise<{
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
  diagnostic: NetworkDiagnostic;
}> {
  const platform = getAppPlatform();
  const isNative = isNativeMobileApp();
  const baseUrl = getApiBaseUrl();
  const resolvedUrl = getApiUrl(endpoint);
  const method = options.method || 'GET';
  const startTime = Date.now();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let rawResponse: Response | null = null;
  let category: NetworkErrorCategory = 'SUCCESS';
  let friendlyMessage = 'Request completed successfully.';
  let parsedData: T | null = null;
  let rawErrorText: string | null = null;

  try {
    rawResponse = await fetch(resolvedUrl, {
      ...options,
      signal: controller.signal,
    });

    const durationMs = Date.now() - startTime;
    const status = rawResponse.status;

    // Parse JSON safely
    try {
      const text = await rawResponse.text();
      parsedData = text ? JSON.parse(text) : null;
    } catch {
      category = 'INVALID_JSON';
      friendlyMessage = `Server returned invalid JSON format (HTTP ${status}).`;
    }

    if (rawResponse.ok && category !== 'INVALID_JSON') {
      category = 'SUCCESS';
      friendlyMessage = 'HTTP 200 OK';
    } else if (status === 401) {
      category = 'UNAUTHORIZED';
      friendlyMessage =
        (parsedData as any)?.error?.message ||
        (parsedData as any)?.message ||
        'Invalid email/username or password.';
    } else if (status === 403) {
      category = 'FORBIDDEN';
      friendlyMessage =
        (parsedData as any)?.error?.message ||
        (parsedData as any)?.message ||
        'Account suspended or unauthorized access.';
    } else if (status === 404) {
      category = 'NOT_FOUND';
      friendlyMessage = `Endpoint not found: ${endpoint} (HTTP 404).`;
    } else if (status >= 500) {
      category = 'SERVER_ERROR';
      friendlyMessage = `Internal server error (HTTP ${status}). Check server logs.`;
    } else if (category === 'SUCCESS') {
      category = 'NETWORK_ERROR';
      friendlyMessage = (parsedData as any)?.error?.message || `Request failed (HTTP ${status}).`;
    }

    const diagnostic: NetworkDiagnostic = {
      timestamp: new Date().toISOString(),
      platform,
      isNative,
      baseUrl,
      endpoint,
      resolvedUrl,
      method,
      status,
      durationMs,
      category,
      friendlyMessage,
    };

    logNetworkDiagnostic(diagnostic);

    return {
      ok: rawResponse.ok && category === 'SUCCESS',
      status,
      data: parsedData,
      error: rawResponse.ok && category === 'SUCCESS' ? null : friendlyMessage,
      diagnostic,
    };
  } catch (err: any) {
    const durationMs = Date.now() - startTime;
    const rawDetail =
      err?.cause?.message || err?.message || (typeof err === 'string' ? err : 'Unknown transport error');

    if (err?.name === 'AbortError') {
      category = 'TIMEOUT';
      friendlyMessage = `Request timed out after ${timeoutMs}ms contacting ${resolvedUrl}.`;
    } else if (
      err?.message === 'Failed to fetch' ||
      err?.name === 'TypeError' ||
      String(err).includes('NetworkError') ||
      String(err).includes('UnknownHostException') ||
      String(err).includes('ConnectException') ||
      String(err).includes('CLEARTEXT')
    ) {
      category = 'CONNECTION_REFUSED';
      const isLoopbackTarget = /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?/i.test(resolvedUrl);
      if (isNative && isLoopbackTarget) {
        friendlyMessage = `Cannot reach local backend at ${resolvedUrl} (${rawDetail}). Ensure Next.js is running on PC port 8000 and "adb reverse tcp:8000 tcp:8000" is active.`;
      } else if (isNative) {
        friendlyMessage = `Unable to reach server at ${resolvedUrl} (${rawDetail}). Verify the backend domain/IP is live and reachable from this device.`;
      } else {
        friendlyMessage = `Cannot reach backend server at ${resolvedUrl} (${rawDetail}). Please check your network or server status.`;
      }
    } else {
      category = 'NETWORK_ERROR';
      friendlyMessage = `Network error contacting ${resolvedUrl}: ${rawDetail}`;
    }

    const diagnostic: NetworkDiagnostic = {
      timestamp: new Date().toISOString(),
      platform,
      isNative,
      baseUrl,
      endpoint,
      resolvedUrl,
      method,
      status: rawResponse?.status,
      durationMs,
      category,
      friendlyMessage,
    };

    logNetworkDiagnostic(diagnostic);

    return {
      ok: false,
      status: rawResponse?.status || 0,
      data: null,
      error: friendlyMessage,
      diagnostic,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Standard fetch wrapper that automatically applies getApiUrl(path)
 */
export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const resolvedUrl = getApiUrl(input);
  return fetch(resolvedUrl, init);
}
