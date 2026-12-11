import React from 'react';
import Link from 'next/link';
import { SITE_CONFIG } from '@/config/site';
import { ShieldCheck, Flame, ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-void-999 border-t border-void-600 pt-8 sm:pt-14 pb-6 sm:pb-10 text-void-300">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-5 gap-5 sm:gap-8 pb-6 sm:pb-10 border-b border-void-800">
          
          {/* Brand Column */}
          <div className="col-span-2 lg:col-span-2 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <img
                src="/assets/images/logo/logo-mark.png"
                alt="Void X Arena Logo"
                className="h-7 w-auto object-contain shrink-0"
              />
              <span className="font-display font-black text-base sm:text-lg tracking-wider text-void-100">
                VOID <span className="text-purple-brand">X</span> ARENA
              </span>
            </div>
            
            <p className="text-xs text-void-300 max-w-sm leading-relaxed">
              The premier competitive esports arena for Free Fire champions. Verified custom rooms, instant automated room pass distribution, and transparent skill rewards.
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="inline-flex items-center gap-1 text-[11px] text-void-200 bg-void-800 px-2 py-0.5 rounded border border-void-600">
                <ShieldCheck className="w-3 h-3 text-status-success" />
                Anti-Cheat Protected
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-void-200 bg-void-800 px-2 py-0.5 rounded border border-void-600">
                <Flame className="w-3 h-3 text-purple-bright" />
                Instant Room Pass
              </span>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex flex-col gap-2">
            <h4 className="text-[11px] font-display font-bold uppercase tracking-wider text-void-100 mb-1">
              Navigation
            </h4>
            <ul className="flex flex-col gap-1 text-[11px] sm:text-xs">
              <li>
                <a href="/#hero" className="py-1 inline-block hover:text-purple-highlight transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="/#free-fire" className="py-1 inline-block hover:text-purple-highlight transition-colors">
                  Free Fire
                </a>
              </li>
              <li>
                <a href="/#game-modes" className="py-1 inline-block hover:text-purple-highlight transition-colors">
                  Game Modes
                </a>
              </li>
              <li>
                <a href="/#how-it-works" className="py-1 inline-block hover:text-purple-highlight transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="/#why-us" className="py-1 inline-block hover:text-purple-highlight transition-colors">
                  Why Void X
                </a>
              </li>
            </ul>
          </div>

          {/* Community */}
          <div className="flex flex-col gap-2">
            <h4 className="text-[11px] font-display font-bold uppercase tracking-wider text-void-100 mb-1">
              Community
            </h4>
            <ul className="flex flex-col gap-1.5 text-xs">
              <li>
                <a
                  href={SITE_CONFIG.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-purple-highlight transition-colors inline-flex items-center gap-1 py-1"
                >
                  Telegram <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                </a>
              </li>
              <li>
                <a
                  href={SITE_CONFIG.discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-purple-highlight transition-colors inline-flex items-center gap-1 py-1"
                >
                  Discord <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                </a>
              </li>
              <li>
                <a href="/#contact" className="py-1 inline-block hover:text-purple-highlight transition-colors">
                  Referee Desk
                </a>
              </li>
            </ul>
          </div>

          {/* Legal / Compliance */}
          <div className="flex flex-col gap-2">
            <h4 className="text-[11px] sm:text-xs font-display font-bold uppercase tracking-wider text-void-100 mb-1">
              Legal &amp; Compliance
            </h4>
            <ul className="flex flex-col gap-1 text-[11px] sm:text-xs">
              <li>
                <Link href="/terms" className="py-1 inline-block hover:text-purple-highlight transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="py-1 inline-block hover:text-purple-highlight transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="py-1 inline-block hover:text-purple-highlight transition-colors">
                  Refund &amp; Cancellation Policy
                </Link>
              </li>
              <li>
                <Link href="/fair-play" className="py-1 inline-block hover:text-purple-highlight transition-colors">
                  Fair Play Policy
                </Link>
              </li>
              <li>
                <Link href="/contact" className="py-1 inline-block hover:text-purple-highlight transition-colors">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-5 sm:pt-6 flex items-center justify-center text-[11px] sm:text-xs text-void-300">
          <p className="text-center font-medium text-void-300">
            © 2026 Void X Arena. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};
