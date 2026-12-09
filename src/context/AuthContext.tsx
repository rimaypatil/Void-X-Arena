'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { getApiUrl, apiFetchWithDiagnostics } from '@/lib/api/config';

export type AuthPortalScope = 'PLAYER' | 'ADMIN';

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  fullName: string | null;
  phone: string | null;
  avatarUrl?: string | null;
  avatarId?: string | null;
  role: 'USER' | 'ADMIN';
  gameUid: string | null;
  gameName: string | null;
  wallet: {
    balance: number;
    winningBalance: number;
    depositBalance?: number;
    bonusBalance?: number;
    currency?: string;
  };
  stats?: {
    confirmedMatchesCount: number;
    unreadNotificationsCount: number;
  };
}

export interface AuthContextType {
  user: UserProfile | null;
  accessToken: string | null;
  isLoading: boolean;
  authError: string | null;
  login: (identifier: string, password: string, scope?: AuthPortalScope) => Promise<{ success: boolean; error?: string }>;
  register: (data: {
    email: string;
    username: string;
    password: string;
    fullName?: string;
    phone?: string;
    gameUid?: string;
    gameName?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: (scope?: AuthPortalScope | unknown) => Promise<void>;
  refreshProfile: () => Promise<void>;
  syncWalletBalance: (
    walletUpdate:
      | number
      | {
          balance: number;
          winningBalance?: number;
          depositBalance?: number;
          bonusBalance?: number;
        }
  ) => void;
  refreshSession: () => Promise<string | null>;
  authFetch: <T = any>(
    endpoint: string,
    options?: RequestInit,
    timeoutMs?: number
  ) => Promise<Awaited<ReturnType<typeof apiFetchWithDiagnostics<T>>>>;
  retryAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Legacy storage keys (migrated once to PLAYER namespace)
const LEGACY_REFRESH_TOKEN_KEY = 'vxa_auth_refresh_token';
const LEGACY_ACCESS_TOKEN_KEY = 'vxa_auth_access_token';
const LEGACY_USER_CACHE_KEY = 'vxa_auth_user_cache';

function getScopeKeys(scope: AuthPortalScope) {
  if (scope === 'ADMIN') {
    return {
      accessKey: 'vxa_admin_access_token',
      refreshKey: 'vxa_admin_refresh_token',
      userKey: 'vxa_admin_user_cache',
    };
  }
  return {
    accessKey: 'vxa_player_access_token',
    refreshKey: 'vxa_player_refresh_token',
    userKey: 'vxa_player_user_cache',
  };
}

function migrateLegacyPlayerKeys() {
  if (typeof window === 'undefined') return;
  try {
    const playerKeys = getScopeKeys('PLAYER');
    const legacyAccess = localStorage.getItem(LEGACY_ACCESS_TOKEN_KEY);
    const legacyRefresh = localStorage.getItem(LEGACY_REFRESH_TOKEN_KEY);
    const legacyUser = localStorage.getItem(LEGACY_USER_CACHE_KEY);

    if ((legacyAccess || legacyRefresh) && !localStorage.getItem(playerKeys.accessKey)) {
      if (legacyAccess) localStorage.setItem(playerKeys.accessKey, legacyAccess);
      if (legacyRefresh) localStorage.setItem(playerKeys.refreshKey, legacyRefresh);
      if (legacyUser) localStorage.setItem(playerKeys.userKey, legacyUser);
    }
    localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
    localStorage.removeItem(LEGACY_REFRESH_TOKEN_KEY);
    localStorage.removeItem(LEGACY_USER_CACHE_KEY);
  } catch {
    // Ignore storage migration errors
  }
}

/**
 * Safely inspects the expiration timestamp of a JWT token string.
 */
function getJwtExpiry(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const parsed = JSON.parse(jsonPayload);
    return typeof parsed.exp === 'number' ? parsed.exp * 1000 : null;
  } catch {
    return null;
  }
}

/**
 * Validates whether a JWT token is structurally valid and unexpired with a 15-second margin.
 */
function isJwtValid(token: string | null | undefined): boolean {
  if (!token) return false;
  const exp = getJwtExpiry(token);
  if (!exp) return false;
  return exp > Date.now() + 15000;
}

/**
 * Helper to fetch with a finite timeout to prevent infinite network stalls.
 */
async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Synchronously computes the initial auth state from localStorage.
 * If valid credentials exist or the client is definitively unauthenticated,
 * isLoading is synchronously set to false to eliminate initial loading flashes.
 */
function getInitialAuthState(): {
  user: UserProfile | null;
  accessToken: string | null;
  isLoading: boolean;
} {
  if (typeof window === 'undefined') {
    return { user: null, accessToken: null, isLoading: true };
  }
  try {
    const keys = getScopeKeys('PLAYER');
    const storedAccess = localStorage.getItem(keys.accessKey);
    const storedRefresh = localStorage.getItem(keys.refreshKey);
    const cachedUser = localStorage.getItem(keys.userKey);

    // 1. Unauthenticated (no tokens in storage): immediately ready, zero spinner
    if (!storedAccess && !storedRefresh) {
      return { user: null, accessToken: null, isLoading: false };
    }

    // 2. Fast-Path: Valid access token present: immediately ready, zero spinner
    if (storedAccess && isJwtValid(storedAccess)) {
      const parsedUser: UserProfile | null = cachedUser ? JSON.parse(cachedUser) : null;
      return { user: parsedUser, accessToken: storedAccess, isLoading: false };
    }

    // 3. Refresh-Path: Refresh token present, access token expired or missing: loading true
    if (storedRefresh) {
      const parsedUser: UserProfile | null = cachedUser ? JSON.parse(cachedUser) : null;
      return { user: parsedUser, accessToken: null, isLoading: true };
    }

    return { user: null, accessToken: null, isLoading: false };
  } catch {
    return { user: null, accessToken: null, isLoading: false };
  }
}

// Module-level single-flight promise managers per portal scope:
const inFlightRefreshPromises: Record<AuthPortalScope, Promise<{ accessToken: string; refreshToken: string } | null> | null> = {
  PLAYER: null,
  ADMIN: null,
};
const inFlightProfilePromises: Record<AuthPortalScope, Promise<UserProfile | null> | null> = {
  PLAYER: null,
  ADMIN: null,
};

async function executeTokenRefresh(
  refreshToken: string,
  scope: AuthPortalScope
): Promise<{ accessToken: string; refreshToken: string } | null> {
  if (inFlightRefreshPromises[scope]) {
    return inFlightRefreshPromises[scope];
  }

  const keys = getScopeKeys(scope);

  inFlightRefreshPromises[scope] = (async () => {
    try {
      const res = await apiFetchWithDiagnostics<{ success: boolean; data?: { tokens?: { accessToken: string; refreshToken: string } } }>(
        '/api/v1/auth/refresh',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken, portal: scope }),
        },
        7000
      );

      if (res.ok && res.data?.success && res.data?.data?.tokens) {
        const tokens = {
          accessToken: res.data.data.tokens.accessToken as string,
          refreshToken: res.data.data.tokens.refreshToken as string,
        };
        if (typeof window !== 'undefined') {
          localStorage.setItem(keys.accessKey, tokens.accessToken);
          localStorage.setItem(keys.refreshKey, tokens.refreshToken);
        }
        return tokens;
      }
      return null;
    } catch (err: any) {
      console.warn(`[VXA Auth:${scope}] Single-flight refresh error:`, err?.message);
      return null;
    } finally {
      inFlightRefreshPromises[scope] = null;
    }
  })();

  return inFlightRefreshPromises[scope];
}

async function executeProfileFetch(token: string, scope: AuthPortalScope): Promise<UserProfile | null> {
  if (inFlightProfilePromises[scope]) {
    return inFlightProfilePromises[scope];
  }

  const keys = getScopeKeys(scope);

  inFlightProfilePromises[scope] = (async () => {
    try {
      const res = await apiFetchWithDiagnostics<{ success: boolean; data?: { user?: UserProfile } }>(
        '/api/v1/auth/me',
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        },
        7000
      );

      if (res.ok && res.data?.success && res.data?.data?.user) {
        const user: UserProfile = res.data.data.user;
        if (typeof window !== 'undefined') {
          localStorage.setItem(keys.userKey, JSON.stringify(user));
        }
        return user;
      }
      return null;
    } catch (err: any) {
      console.warn(`[VXA Auth:${scope}] Single-flight profile fetch error:`, err?.message);
      return null;
    } finally {
      inFlightProfilePromises[scope] = null;
    }
  })();

  return inFlightProfilePromises[scope];
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // If an ancestor AuthProvider is already active, pass children through directly
  const existingAuth = useContext(AuthContext);
  if (existingAuth) {
    return <>{children}</>;
  }

  return <AuthProviderInner>{children}</AuthProviderInner>;
};

const AuthProviderInner: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const activeScope: AuthPortalScope = pathname?.startsWith('/admin') ? 'ADMIN' : 'PLAYER';
  const scopeKeys = getScopeKeys(activeScope);

  // Deterministic SSR & initial client state (prevents React hydration mismatch)
  const [user, setUser] = useState<UserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const initAuth = useCallback(async () => {
    if (typeof window === 'undefined') {
      setIsLoading(false);
      return;
    }

    migrateLegacyPlayerKeys();
    const keys = getScopeKeys(activeScope);
    setAuthError(null);

    try {
      const storedAccess = localStorage.getItem(keys.accessKey);
      const storedRefresh = localStorage.getItem(keys.refreshKey);
      const rawCachedUser = localStorage.getItem(keys.userKey);
      let cachedProfile: UserProfile | null = null;
      if (rawCachedUser) {
        try {
          cachedProfile = JSON.parse(rawCachedUser);
        } catch {
          localStorage.removeItem(keys.userKey);
        }
      }

      // Fast exit if unauthenticated
      if (!storedAccess && !storedRefresh) {
        setUser(null);
        setAccessToken(null);
        return;
      }

      // 1. Fast Path: Valid access token present
      if (storedAccess && isJwtValid(storedAccess)) {
        setAccessToken(storedAccess);
        if (cachedProfile) {
          setUser(cachedProfile);
          // Synchronize fresh profile non-blockingly in the background
          executeProfileFetch(storedAccess, activeScope).then(async (freshUser) => {
            if (freshUser) {
              setUser(freshUser);
              return;
            }
            if (storedRefresh) {
              const refreshed = await executeTokenRefresh(storedRefresh, activeScope);
              if (refreshed) {
                setAccessToken(refreshed.accessToken);
                const recoveredUser = await executeProfileFetch(refreshed.accessToken, activeScope);
                if (recoveredUser) {
                  setUser(recoveredUser);
                  return;
                }
              }
            }
            localStorage.removeItem(keys.accessKey);
            localStorage.removeItem(keys.refreshKey);
            localStorage.removeItem(keys.userKey);
            setUser(null);
            setAccessToken(null);
          });
          return;
        }

        // No cached profile: await /api/v1/auth/me before unblocking so authenticated admins aren't falsely redirected
        const freshUser = await executeProfileFetch(storedAccess, activeScope);
        if (freshUser) {
          setUser(freshUser);
        } else {
          localStorage.removeItem(keys.accessKey);
          localStorage.removeItem(keys.refreshKey);
          localStorage.removeItem(keys.userKey);
          setUser(null);
          setAccessToken(null);
          setAuthError('Session could not be verified. Please sign in again.');
        }
        return;
      }

      // 2. Refresh Path: Access token expired or absent, but refresh token is available
      if (storedRefresh) {
        const tokens = await executeTokenRefresh(storedRefresh, activeScope);

        if (tokens) {
          setAccessToken(tokens.accessToken);
          if (cachedProfile) {
            setUser(cachedProfile);
            executeProfileFetch(tokens.accessToken, activeScope).then((freshUser) => {
              if (freshUser) {
                setUser(freshUser);
              }
            });
          } else {
            const freshUser = await executeProfileFetch(tokens.accessToken, activeScope);
            if (freshUser) {
              setUser(freshUser);
            } else {
              setUser(null);
              setAccessToken(null);
              setAuthError('Unable to load user profile. Please sign in again.');
            }
          }
        } else {
          // Stale, expired, or revoked refresh token: clear storage cleanly
          localStorage.removeItem(keys.accessKey);
          localStorage.removeItem(keys.refreshKey);
          localStorage.removeItem(keys.userKey);
          setUser(null);
          setAccessToken(null);
        }
      } else {
        localStorage.removeItem(keys.accessKey);
        localStorage.removeItem(keys.userKey);
        setUser(null);
        setAccessToken(null);
      }
    } catch (err: any) {
      console.error(`[VXA Auth:${activeScope}] Session initialization error:`, err);
      setAuthError('Unable to restore session.');
      setUser(null);
      setAccessToken(null);
    } finally {
      setIsLoading(false);
    }
  }, [activeScope]);

  // Mount / scope-change effect: run session synchronization
  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // Cross-tab storage sync strictly isolated to the SAME portal scope
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (e: StorageEvent) => {
      if (
        e.key !== scopeKeys.accessKey &&
        e.key !== scopeKeys.refreshKey &&
        e.key !== scopeKeys.userKey
      ) {
        return;
      }
      const nextAccess = localStorage.getItem(scopeKeys.accessKey);
      const rawUser = localStorage.getItem(scopeKeys.userKey);
      setAccessToken(nextAccess);
      if (rawUser) {
        try {
          setUser(JSON.parse(rawUser));
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [scopeKeys.accessKey, scopeKeys.refreshKey, scopeKeys.userKey]);

  const login = async (
    identifier: string,
    password: string,
    scope: AuthPortalScope = activeScope
  ): Promise<{ success: boolean; error?: string }> => {
    const keys = getScopeKeys(scope);
    if (scope === activeScope) {
      setIsLoading(true);
      setAuthError(null);
    }
    try {
      const res = await apiFetchWithDiagnostics<{
        success: boolean;
        data?: {
          user: UserProfile;
          tokens: { accessToken: string; refreshToken: string };
        };
        error?: { message?: string };
      }>(
        '/api/v1/auth/login',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, password, portal: scope }),
        },
        8000
      );

      if (res.ok && res.data?.success && res.data?.data) {
        const loggedUser: UserProfile = res.data.data.user;
        const newAccess: string = res.data.data.tokens.accessToken;
        const newRefresh: string = res.data.data.tokens.refreshToken;

        if (typeof window !== 'undefined') {
          localStorage.setItem(keys.accessKey, newAccess);
          localStorage.setItem(keys.refreshKey, newRefresh);
          localStorage.setItem(keys.userKey, JSON.stringify(loggedUser));
        }

        if (scope === activeScope) {
          setUser(loggedUser);
          setAccessToken(newAccess);
        }

        return { success: true };
      }

      return { success: false, error: res.error || 'Authentication failed. Please verify credentials.' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Unexpected login error' };
    } finally {
      if (scope === activeScope) {
        setIsLoading(false);
      }
    }
  };

  const register = async (formData: {
    email: string;
    username: string;
    password: string;
    fullName?: string;
    phone?: string;
    gameUid?: string;
    gameName?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const res = await apiFetchWithDiagnostics<{
        success: boolean;
        data?: {
          user: UserProfile;
          tokens: { accessToken: string; refreshToken: string };
        };
        error?: { message?: string };
      }>(
        '/api/v1/auth/register',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        },
        8000
      );

      if (res.ok && res.data?.success && res.data?.data) {
        const registeredUser: UserProfile = res.data.data.user;
        const newAccess: string = res.data.data.tokens.accessToken;
        const newRefresh: string = res.data.data.tokens.refreshToken;

        setUser(registeredUser);
        setAccessToken(newAccess);

        const playerKeys = getScopeKeys('PLAYER');
        if (typeof window !== 'undefined') {
          localStorage.setItem(playerKeys.accessKey, newAccess);
          localStorage.setItem(playerKeys.refreshKey, newRefresh);
          localStorage.setItem(playerKeys.userKey, JSON.stringify(registeredUser));
        }

        return { success: true };
      }

      return { success: false, error: res.error || 'Registration failed' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Unexpected registration error' };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (scopeArg?: AuthPortalScope | unknown): Promise<void> => {
    const scope: AuthPortalScope =
      scopeArg === 'ADMIN' || scopeArg === 'PLAYER' ? scopeArg : activeScope;
    const keys = getScopeKeys(scope);
    const storedRefresh = typeof window !== 'undefined' ? localStorage.getItem(keys.refreshKey) : null;
    const currentToken =
      (typeof window !== 'undefined' ? localStorage.getItem(keys.accessKey) : null) ||
      (scope === activeScope ? accessToken : null);

    if (currentToken || storedRefresh) {
      try {
        await apiFetchWithDiagnostics(
          '/api/v1/auth/logout',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(currentToken ? { Authorization: `Bearer ${currentToken}` } : {}),
            },
            body: JSON.stringify({ refreshToken: storedRefresh, portal: scope }),
          },
          3000
        ).catch(() => {});
      } catch {
        // Ignore network errors on logout
      }
    }

    if (typeof window !== 'undefined') {
      localStorage.removeItem(keys.accessKey);
      localStorage.removeItem(keys.refreshKey);
      localStorage.removeItem(keys.userKey);
    }
    if (scope === activeScope) {
      setUser(null);
      setAccessToken(null);
      setAuthError(null);
    }
  };

  const clearSessionState = useCallback(() => {
    const keys = getScopeKeys(activeScope);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(keys.accessKey);
      localStorage.removeItem(keys.refreshKey);
      localStorage.removeItem(keys.userKey);
    }
    setUser(null);
    setAccessToken(null);
  }, [activeScope]);

  const refreshSession = useCallback(async (): Promise<string | null> => {
    if (typeof window === 'undefined') return null;
    const keys = getScopeKeys(activeScope);
    const storedRefresh = localStorage.getItem(keys.refreshKey);
    if (!storedRefresh) {
      clearSessionState();
      return null;
    }

    const tokens = await executeTokenRefresh(storedRefresh, activeScope);
    if (!tokens) {
      clearSessionState();
      return null;
    }

    setAccessToken(tokens.accessToken);
    return tokens.accessToken;
  }, [activeScope, clearSessionState]);

  const authFetch = useCallback(
    async <T = any>(
      endpoint: string,
      options: RequestInit = {},
      timeoutMs = 10000
    ) => {
      const keys = getScopeKeys(activeScope);
      const currentToken =
        (typeof window !== 'undefined' ? localStorage.getItem(keys.accessKey) : null) ||
        accessToken;

      const buildHeaders = (tok: string | null) => {
        const h = new Headers(options.headers || {});
        if (tok && !h.has('Authorization')) {
          h.set('Authorization', `Bearer ${tok}`);
        } else if (tok) {
          h.set('Authorization', `Bearer ${tok}`);
        }
        return h;
      };

      let result = await apiFetchWithDiagnostics<T>(
        endpoint,
        {
          ...options,
          cache: options.cache ?? 'no-store',
          headers: buildHeaders(currentToken),
        },
        timeoutMs
      );

      if (result.status === 401) {
        const newToken = await refreshSession();
        if (newToken) {
          result = await apiFetchWithDiagnostics<T>(
            endpoint,
            {
              ...options,
              cache: options.cache ?? 'no-store',
              headers: buildHeaders(newToken),
            },
            timeoutMs
          );
        }
      }

      return result;
    },
    [accessToken, refreshSession]
  );

  const syncWalletBalance = useCallback(
    (
      walletUpdate:
        | number
        | {
            balance: number;
            winningBalance?: number;
            depositBalance?: number;
            bonusBalance?: number;
          }
    ) => {
      const keys = getScopeKeys(activeScope);
      setUser((prev) => {
        if (!prev) return prev;
        const nextWallet =
          typeof walletUpdate === 'number'
            ? { ...prev.wallet, balance: Number(walletUpdate) }
            : {
                ...prev.wallet,
                balance: Number(walletUpdate.balance),
                ...(walletUpdate.winningBalance !== undefined
                  ? { winningBalance: Number(walletUpdate.winningBalance) }
                  : {}),
                ...(walletUpdate.depositBalance !== undefined
                  ? { depositBalance: Number(walletUpdate.depositBalance) }
                  : {}),
                ...(walletUpdate.bonusBalance !== undefined
                  ? { bonusBalance: Number(walletUpdate.bonusBalance) }
                  : {}),
              };

        const updatedUser: UserProfile = {
          ...prev,
          wallet: nextWallet,
        };
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(keys.userKey, JSON.stringify(updatedUser));
          } catch {
            // Ignore storage errors
          }
        }
        return updatedUser;
      });
    },
    [activeScope]
  );

  const refreshProfile = useCallback(async (): Promise<void> => {
    const keys = getScopeKeys(activeScope);
    const tokenToUse =
      (typeof window !== 'undefined' ? localStorage.getItem(keys.accessKey) : null) ||
      accessToken;
    if (!tokenToUse) return;

    const fresh = await executeProfileFetch(tokenToUse, activeScope);
    if (fresh) {
      setUser(fresh);
      return;
    }

    const newToken = await refreshSession();
    if (newToken) {
      const recovered = await executeProfileFetch(newToken, activeScope);
      if (recovered) {
        setUser(recovered);
      }
    }
  }, [activeScope, accessToken, refreshSession]);

  const lastForegroundRefreshRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !user || !accessToken) return;

    const triggerThrottledRefresh = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastForegroundRefreshRef.current < 10000) return;
      lastForegroundRefreshRef.current = now;
      refreshProfile();
    };

    window.addEventListener('focus', triggerThrottledRefresh);
    document.addEventListener('visibilitychange', triggerThrottledRefresh);
    return () => {
      window.removeEventListener('focus', triggerThrottledRefresh);
      document.removeEventListener('visibilitychange', triggerThrottledRefresh);
    };
  }, [user, accessToken, refreshProfile]);

  const retryAuth = async (): Promise<void> => {
    setIsLoading(true);
    await initAuth();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isLoading,
        authError,
        login,
        register,
        logout,
        refreshProfile,
        syncWalletBalance,
        refreshSession,
        authFetch,
        retryAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
