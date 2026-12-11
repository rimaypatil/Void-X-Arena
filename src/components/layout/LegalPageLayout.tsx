import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Footer } from '@/components/layout/Footer';

interface LegalPageLayoutProps {
  badge: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  children: React.ReactNode;
}

export function LegalPageLayout({
  badge,
  title,
  subtitle,
  lastUpdated,
  children,
}: LegalPageLayoutProps) {
  return (
    <div className="min-h-screen bg-void-900 text-void-100 flex flex-col">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 bg-void-950/90 backdrop-blur-md border-b border-void-700/80">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-3 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase text-void-200 hover:text-purple-bright transition-colors py-1"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back to Home</span>
          </Link>

          <Link
            href="/#get-app"
            className="px-3 py-1.5 rounded-lg bg-purple-brand/20 border border-purple-brand/50 text-[11px] sm:text-xs font-display font-bold uppercase text-purple-bright hover:bg-purple-brand/30 transition-colors"
          >
            Get App
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 py-5 sm:py-8 space-y-4 sm:space-y-5">
        <div className="p-3.5 sm:p-5 rounded-2xl bg-gradient-to-br from-void-850 via-void-900 to-void-950 border border-purple-brand/40 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-brand/15 border border-purple-brand/40 text-[11px] sm:text-xs font-display font-bold uppercase text-purple-bright">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>{badge}</span>
          </div>
          <h1 className="font-display font-black text-xl sm:text-3xl text-white uppercase tracking-tight leading-tight">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-void-300 leading-relaxed">{subtitle}</p>
          <p className="text-[11px] sm:text-xs font-mono text-void-400">
            Last Updated: {lastUpdated}
          </p>
        </div>

        <div className="space-y-4 sm:space-y-5">{children}</div>
      </main>

      <Footer />
    </div>
  );
}

