'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Hero } from '@/components/sections/Hero';
import { FreeFireArena } from '@/components/sections/FreeFireArena';
import { GameModes } from '@/components/sections/GameModes';
import { HowItWorks } from '@/components/sections/HowItWorks';
import { WhyUs } from '@/components/sections/WhyUs';
import { StatsCounter } from '@/components/sections/StatsCounter';
import { AppShowcase } from '@/components/sections/AppShowcase';
import { Community } from '@/components/sections/Community';
import { FAQSection } from '@/components/sections/FAQSection';
import { ContactSection } from '@/components/sections/ContactSection';
import { Footer } from '@/components/layout/Footer';

export default function HomePage() {
  const router = useRouter();
  const [isCapacitorApp, setIsCapacitorApp] = useState<boolean>(false);
  const [checking, setChecking] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cap = (window as any)?.Capacitor;
      const isNative = !!(
        cap?.isNativePlatform?.() ||
        cap ||
        (window.location.protocol === 'file:' || (window.location.origin.includes('localhost') && !window.location.port))
      );

      if (isNative) {
        setIsCapacitorApp(true);
        router.replace('/arena');
      } else {
        setChecking(false);
      }
    }
  }, [router]);

  // Prevent flash of landing website inside the native mobile APK
  if (checking || isCapacitorApp) {
    return <div className="min-h-screen bg-void-950" />;
  }

  return (
    <main className="min-h-screen bg-void-900 text-void-100 flex flex-col relative overflow-hidden">
      {/* Sticky Header */}
      <Navbar />

      {/* Main Content Sections */}
      <div className="flex-1 flex flex-col">
        <Hero />
        <FreeFireArena />
        <GameModes />
        <HowItWorks />
        <WhyUs />
        <StatsCounter />
        <AppShowcase />
        <Community />
        <FAQSection />
        <ContactSection />
      </div>

      {/* Footer */}
      <Footer />
    </main>
  );
}

