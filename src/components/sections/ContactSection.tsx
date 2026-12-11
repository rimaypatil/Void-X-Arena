'use client';

import React from 'react';
import { MessageSquare, Headphones, Clock, ExternalLink } from 'lucide-react';
import { SITE_CONFIG } from '@/config/site';
import { Button } from '@/components/ui/Button';

const TelegramIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
  </svg>
);

const DiscordIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
  </svg>
);

export const ContactSection: React.FC = () => {
  return (
    <section id="contact" className="py-8 sm:py-12 lg:py-20 bg-void-850 relative">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8 lg:mb-12">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-void-800 border border-void-600 mb-1.5 sm:mb-3">
            <Headphones className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-purple-bright" />
            <span className="text-[10px] sm:text-xs font-display font-extrabold uppercase tracking-widest text-purple-bright">
              Referee & Support Desk
            </span>
          </div>
          <h2 className="font-display font-black text-lg sm:text-2xl lg:text-3xl uppercase tracking-tight text-void-100">
            Tournament Support
          </h2>
          <p className="text-xs sm:text-sm text-void-300 mt-1.5 sm:mt-2">
            Need assistance with a match result, custom room dispute, or organizing a guild scrim? Our team is active 24/7.
          </p>
        </div>

        {/* Support Channels Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 max-w-5xl mx-auto">
          
          {/* Card 1: Official Telegram Channel */}
          <div className="flex flex-col justify-between h-full bg-void-800 border border-void-600 rounded-xl p-5 sm:p-6 hover:border-purple-brand/50 transition-colors shadow-card-dark">
            <div>
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-void-850 border border-void-700 flex items-center justify-center text-sky-400 mb-3 sm:mb-4 shrink-0">
                <TelegramIcon className="w-5 h-5" />
              </div>
              <h3 className="font-display font-black text-sm sm:text-base md:text-lg text-void-100 uppercase tracking-wide">
                Official Telegram Channel
              </h3>
              <p className="text-[11px] sm:text-xs text-void-300 mt-1.5 leading-relaxed">
                Join our official Telegram channel for instant match alerts, room announcements, and direct support updates.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-void-700/60">
              <Button
                asAnchor
                href={SITE_CONFIG.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="primary"
                size="sm"
                className="w-full"
                icon={<TelegramIcon className="w-3.5 h-3.5" />}
              >
                Join Official Telegram
              </Button>
            </div>
          </div>

          {/* Card 2: Official Discord Server */}
          <div className="flex flex-col justify-between h-full bg-void-800 border border-void-600 rounded-xl p-5 sm:p-6 hover:border-[#5865F2]/60 transition-colors shadow-card-dark">
            <div>
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-void-850 border border-void-700 flex items-center justify-center text-[#5865F2] mb-3 sm:mb-4 shrink-0">
                <DiscordIcon className="w-5 h-5" />
              </div>
              <h3 className="font-display font-black text-sm sm:text-base md:text-lg text-void-100 uppercase tracking-wide">
                Official Discord Server
              </h3>
              <p className="text-[11px] sm:text-xs text-void-300 mt-1.5 leading-relaxed">
                Connect with Free Fire squads, find duo/4v4 teammates, report match disputes, and get live voice &amp; ticket support from referees.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-void-700/60">
              <a
                href={SITE_CONFIG.discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg bg-[#5865F2] hover:bg-[#4752C4] text-white text-xs font-display font-bold uppercase tracking-wider transition-colors"
              >
                <DiscordIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Join Discord Server</span>
              </a>
            </div>
          </div>

          {/* Card 3: Fast Response Guarantee */}
          <div className="flex flex-col justify-between h-full bg-void-800 border border-void-600 rounded-xl p-5 sm:p-6 hover:border-purple-brand/50 transition-colors shadow-card-dark">
            <div>
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg bg-void-850 border border-void-700 flex items-center justify-center text-status-success mb-3 sm:mb-4 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="font-display font-black text-sm sm:text-base md:text-lg text-void-100 uppercase tracking-wide">
                Active Match SLA
              </h3>
              <p className="text-[11px] sm:text-xs text-void-300 mt-1.5 leading-relaxed">
                During active tournament fixtures, dispute tickets are resolved with average response time under 15 minutes.
              </p>
              <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-status-success font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse" />
                Referees Active &amp; On Duty
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-void-700/60">
              <Button
                asAnchor
                href="/contact"
                variant="secondary"
                size="sm"
                className="w-full"
                icon={<MessageSquare className="w-3.5 h-3.5 text-purple-bright" />}
              >
                Contact Support Desk
              </Button>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
