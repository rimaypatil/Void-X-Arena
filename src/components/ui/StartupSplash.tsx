'use client';

import React, { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { SplashScreen } from '@capacitor/splash-screen';

const HARD_SAFETY_TIMEOUT_MS = 1500; // Hard safety exit bound
const ANIMATION_DURATION_MS = 1000; // Normal visual entrance duration
const FADE_OUT_DURATION_MS = 300; // Fade-out transition duration (1.0s + 0.3s = 1.3s sequence)

export const StartupSplash: React.FC = () => {
  // Start false so SSR & web browser hydration render nothing
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [isFadingOut, setIsFadingOut] = useState<boolean>(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  const safetyTimerRef = useRef<NodeJS.Timeout | null>(null);
  const transitionTimerRef = useRef<NodeJS.Timeout | null>(null);
  const dismissTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 0. Authoritative Native Capacitor Platform Check: NEVER run on web browsers
    const cap = (window as any)?.Capacitor;
    const isNativeApp = Boolean(cap?.isNativePlatform?.());

    if (!isNativeApp) {
      // Web browser (desktop, mobile web, or responsive viewport): Return immediately
      setIsVisible(false);
      return;
    }

    // Always dismiss native Android splash container immediately on native app load
    try {
      SplashScreen.hide().catch(() => {});
    } catch {
      // Silently ignore if plugin call fails
    }

    // 1. Session check: Run web splash animation only once on cold app start
    try {
      if (window.sessionStorage) {
        const hasPlayed = sessionStorage.getItem('vxa_splash_shown');
        if (hasPlayed) {
          setIsVisible(false);
          return;
        }
        sessionStorage.setItem('vxa_splash_shown', 'true');
      }
    } catch {
      // Fallback if sessionStorage is unavailable
    }

    // 2. Check prefers-reduced-motion
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      setPrefersReducedMotion(true);
      setIsVisible(false);
      return;
    }

    // Native app confirmed: Enable splash visibility
    setIsVisible(true);

    // 3. Double requestAnimationFrame: Hide native Android splash ONLY AFTER web frame is painted
    let raf1: number | null = null;
    let raf2: number | null = null;

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        try {
          SplashScreen.hide().catch(() => {});
        } catch {
          // Silently ignore if plugin call fails
        }
      });
    });

    // 4. Trigger dismissal sequence after 1000ms
    const triggerDismissal = () => {
      setIsFadingOut(true);
      dismissTimerRef.current = setTimeout(() => {
        setIsVisible(false);
      }, FADE_OUT_DURATION_MS);
    };

    transitionTimerRef.current = setTimeout(() => {
      triggerDismissal();
    }, ANIMATION_DURATION_MS);

    // 5. HARD SAFETY TIMEOUT: Ensure complete unmount at 1500ms max
    safetyTimerRef.current = setTimeout(() => {
      setIsVisible(false);
    }, HARD_SAFETY_TIMEOUT_MS);

    // Cleanup timers & animation frames on unmount
    return () => {
      if (raf1 !== null) cancelAnimationFrame(raf1);
      if (raf2 !== null) cancelAnimationFrame(raf2);
      if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      role="presentation"
      aria-hidden="true"
      className={`fixed inset-0 z-[99999] bg-[#08080D] flex flex-col items-center justify-center select-none overflow-hidden ${
        isFadingOut ? 'opacity-0 transition-opacity duration-300 ease-out pointer-events-none' : 'opacity-100 pointer-events-auto'
      }`}
    >
      {/* Background Ambient Glow */}
      <div
        className={`absolute w-[280px] sm:w-[380px] h-[280px] sm:h-[380px] rounded-full bg-purple-brand/20 blur-[90px] sm:blur-[120px] pointer-events-none transition-all duration-700 ${
          prefersReducedMotion ? 'opacity-30' : 'animate-pulse'
        }`}
      />

      {/* Main Branded Logo Assembly */}
      <div className="relative z-10 flex flex-col items-center gap-4 p-6 text-center">
        {/* Emblem Wrapper */}
        <div className="relative flex items-center justify-center">
          {/* Subtle Energy Aura Ring */}
          {!prefersReducedMotion && (
            <div className="absolute inset-0 rounded-full bg-purple-brand/30 blur-md scale-110 animate-ping opacity-25" />
          )}

          {/* Official Emblem Image */}
          <div className="relative w-20 h-20 sm:w-24 sm:h-24">
            <Image
              src="/assets/images/logo/logo-mark.png"
              alt="Void X Arena Emblem"
              fill
              priority
              sizes="(max-width: 768px) 96px, 112px"
              className={`object-contain filter drop-shadow-[0_0_20px_rgba(139,92,246,0.55)] ${
                prefersReducedMotion
                  ? 'opacity-100'
                  : 'transition-all duration-500 ease-out scale-100'
              }`}
            />
          </div>
        </div>

        {/* Wordmark & Subtitle Reveal */}
        <div className="flex flex-col items-center gap-1">
          <h1 className="font-display font-black text-xl sm:text-2xl tracking-widest text-void-100 uppercase">
            VOID <span className="text-purple-brand drop-shadow-[0_0_8px_rgba(139,92,246,0.8)]">X</span> ARENA
          </h1>
          <p className="text-[10px] sm:text-xs font-display font-bold uppercase tracking-[0.25em] text-purple-bright/90">
            Esports Tournament Platform
          </p>
        </div>
      </div>
    </div>
  );
};
