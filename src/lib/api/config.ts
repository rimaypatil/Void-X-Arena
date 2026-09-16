/**
 * Central API Configuration & URL Resolution Helper
 * 
 * Resolves API endpoints for client-side network requests:
 * - Standard Web Browser: Uses relative paths (/api/v1/...) which resolve against window.location.origin.
 * - Native Mobile App (Capacitor Android/iOS): Prefixes relative paths with the production backend API URL.
 */

export const DEFAULT_API_BASE_URL = 'https://voidxarena.gg';

export function getApiUrl(path: string): string {
  if (!path) return '';

  // Return absolute URLs (http:// or https://) untouched
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  // Detect native mobile environment (Capacitor Android / iOS / WebView asset)
  const isCapacitor =
    typeof window !== 'undefined' &&
    (!!(window as any)?.Capacitor?.isNativePlatform?.() ||
      !!(window as any)?.Capacitor ||
      window.location.protocol === 'file:' ||
      (window.location.origin.includes('localhost') && !window.location.port));

  if (isCapacitor) {
    let rawBase =
      process.env.NEXT_PUBLIC_API_URL ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      DEFAULT_API_BASE_URL;

    // Physical Android/iOS native mobile safeguard: 
    // localhost/127.0.0.1 is unreachable on a physical phone unless running dev live-reload bridge.
    if (
      typeof window !== 'undefined' &&
      !!(window as any)?.Capacitor?.isNativePlatform?.() &&
      (rawBase.includes('localhost') || rawBase.includes('127.0.0.1'))
    ) {
      rawBase = DEFAULT_API_BASE_URL;
    }

    let baseUrl = rawBase.trim().replace(/\/+$/, '');
    if (baseUrl.endsWith('/api/v1')) {
      baseUrl = baseUrl.slice(0, -7);
    }

    return `${baseUrl}${cleanPath}`;
  }

  return cleanPath;
}

/**
 * Enhanced fetch wrapper for API calls that automatically applies getApiUrl(path)
 */
export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const resolvedUrl = getApiUrl(input);
  return fetch(resolvedUrl, init);
}
