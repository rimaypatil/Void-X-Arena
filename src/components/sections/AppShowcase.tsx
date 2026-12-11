'use client';

import React, { useState } from 'react';
import { Download, Bell, Apple, Flame, Swords, Wallet, Trophy, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ApkInstallGuideModal } from '@/components/ApkInstallGuideModal';

const MOCKUP_ARENAS = [
  {
    name: 'MY ARENAS',
    tag: 'JOINED',
    img: '/assets/images/categories/all-arenas.jpg',
    tint: 'from-purple-900/45 via-transparent to-black/85',
    featured: true,
  },
  {
    name: 'BR - SOLO',
    tag: 'SOLO',
    img: '/assets/images/categories/br-solo.jpg',
    tint: 'from-indigo-950/35 via-transparent to-black/85',
  },
  {
    name: 'BR - PER KILL',
    tag: 'BOUNTY',
    img: '/assets/images/categories/br-perkill.jpg',
    tint: 'from-rose-950/40 via-transparent to-black/85',
  },
  {
    name: 'NO AUTO AIM',
    tag: 'PRECISION',
    img: '/assets/images/categories/no-auto-aim.jpg',
    tint: 'from-violet-950/40 via-transparent to-black/85',
  },
  {
    name: 'CS - 1V1',
    tag: '1V1',
    img: '/assets/images/categories/cs-1v1.jpg',
    tint: 'from-purple-950/35 via-transparent to-black/85',
  },
  {
    name: 'CS - 2V2',
    tag: '2V2',
    img: '/assets/images/categories/cs-2v2.jpg',
    tint: 'from-indigo-900/40 via-transparent to-black/85',
  },
  {
    name: 'CS - 4V4',
    tag: '4V4',
    img: '/assets/images/categories/cs-4v4.jpg',
    tint: 'from-fuchsia-950/35 via-transparent to-black/85',
  },
  {
    name: 'LONE WOLF - 1V1',
    tag: '1V1',
    img: '/assets/images/categories/lone-1v1.jpg',
    tint: 'from-purple-950/45 via-transparent to-black/85',
  },
  {
    name: 'LONE WOLF - 2V2',
    tag: '2V2',
    img: '/assets/images/categories/lone-2v2.jpg',
    tint: 'from-pink-950/40 via-transparent to-black/85',
  },
];

export const AppShowcase: React.FC = () => {
  const [showInstallModal, setShowInstallModal] = useState(false);
  return (
    <section id="get-app" className="py-8 sm:py-12 lg:py-20 bg-void-850 relative overflow-hidden">
      <div className="absolute top-1/2 right-5 sm:right-10 -translate-y-1/2 w-[250px] sm:w-[450px] h-[250px] sm:h-[450px] bg-purple-brand/10 rounded-full blur-[90px] sm:blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          
          {/* LEFT COLUMN: App Features, Download APK Action, QR Code */}
          <div className="lg:col-span-7 flex flex-col items-start">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-void-800 border border-purple-brand/40 shadow-purple-sm mb-2 sm:mb-3.5">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-purple-brand" />
              <span className="text-[10px] sm:text-xs font-display font-extrabold uppercase tracking-widest text-purple-bright">
                Mobile Tournament Client
              </span>
            </div>

            <h2 className="font-display font-black text-lg sm:text-2xl lg:text-3xl uppercase tracking-tight text-void-100 leading-tight">
              The Arena,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-brand via-purple-bright to-purple-highlight">
                In Your Pocket.
              </span>
            </h2>

            <p className="mt-2 sm:mt-3.5 text-xs sm:text-sm md:text-base text-void-300 max-w-xl leading-relaxed">
              Experience fast Free Fire tournament registrations, automated room ID push notifications, and verified wallet settlements in the official Void X Arena Android app.
            </p>

            {/* App Action & Notification Stack */}
            <div className="mt-4 sm:mt-6 flex flex-col items-stretch gap-2.5 sm:gap-3 w-full sm:w-auto">
              {/* Push Room Alerts Notification Card */}
              <div className="flex items-start gap-2.5 p-2.5 sm:p-3 rounded-lg bg-void-800 border border-void-600 w-full">
                <div className="p-1.5 rounded bg-purple-brand/15 text-purple-bright shrink-0">
                  <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-xs uppercase text-void-100">
                    Push Room Alerts
                  </h4>
                  <p className="text-[10px] sm:text-[11px] text-void-300 mt-0.5">
                    Room credentials sent 15m before drop.
                  </p>
                </div>
              </div>

              <Button
                type="button"
                onClick={() => setShowInstallModal(true)}
                variant="primary"
                size="md"
                icon={<Download className="w-4 h-4" />}
                iconPosition="left"
                className="w-full sm:w-auto"
              >
                Download Android (APK)
              </Button>

              <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-void-800 border border-void-600 text-void-300 text-xs font-display font-semibold justify-center">
                <Apple className="w-3.5 h-3.5 opacity-60" />
                <span>iOS TestFlight (Coming Soon)</span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Scaled Responsive Mobile Phone Vector Frame */}
          <div className="lg:col-span-5 flex justify-center mt-4 lg:mt-0">
            <div className="relative w-full max-w-[240px] sm:max-w-[275px] lg:max-w-[300px] aspect-[9/18.5] bg-void-999 rounded-[32px] sm:rounded-[40px] p-2 sm:p-2.5 shadow-2xl border-3 sm:border-4 border-void-700 shadow-purple-sm">
              {/* Phone Speaker Notch */}
              <div className="absolute top-3 sm:top-3.5 left-1/2 -translate-x-1/2 w-16 sm:w-20 h-3 sm:h-3.5 bg-void-900 rounded-full z-30 flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-void-999 mr-1.5" />
                <div className="w-1 h-1 rounded-full bg-purple-brand/60" />
              </div>

              {/* Internal Screen Content */}
              <div className="relative w-full h-full bg-void-950 rounded-[26px] sm:rounded-[32px] overflow-hidden border border-void-800 flex flex-col pt-6 sm:pt-7 pb-2 sm:pb-2.5 px-2 sm:px-2.5 text-void-100 select-none">
                
                {/* Top Header Bar */}
                <div className="flex items-center justify-between pb-1.5 border-b border-void-800/90 shrink-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <img
                      src="/assets/images/logo/logo-mark.png"
                      alt="Void X Arena"
                      className="h-4 w-auto object-contain shrink-0"
                    />
                    <div className="min-w-0 leading-none">
                      <span className="font-display font-black text-[9px] sm:text-[10px] tracking-wider text-white block truncate">
                        VOID <span className="text-purple-brand">X</span> ARENA
                      </span>
                      <span className="inline-flex items-center gap-1 text-[6.5px] sm:text-[7px] text-status-success font-display font-bold uppercase mt-0.5">
                        <span className="w-1 h-1 rounded-full bg-status-success inline-block" />
                        LOBBIES LIVE
                      </span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-purple-brand text-white text-[7px] sm:text-[7.5px] font-display font-black uppercase tracking-wider shrink-0">
                    SIGN IN
                  </span>
                </div>

                {/* Featured Hero Banner Card */}
                <div className="relative mt-2 rounded-xl overflow-hidden border border-purple-brand/50 shrink-0">
                  <img
                    src="/assets/images/freefire/esports.jpg"
                    alt="Free Fire Daily Cups"
                    className="absolute inset-0 w-full h-full object-cover opacity-55"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-void-950 via-void-950/75 to-purple-brand/20" />
                  <div className="relative p-2 sm:p-2.5">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-purple-brand/90 text-white text-[6.5px] sm:text-[7px] font-display font-black uppercase tracking-wider">
                      🔥 SEASON 1 REGISTRATION
                    </span>
                    <p className="font-display font-black text-[10px] sm:text-xs text-white uppercase tracking-tight mt-1 leading-tight">
                      FREE FIRE DAILY CUPS
                    </p>
                    <p className="text-[7px] sm:text-[8px] text-void-300 leading-snug mt-0.5 line-clamp-2">
                      Automated custom rooms, instant slot locking, and verified payouts.
                    </p>
                    <div className="flex items-center justify-end gap-1 mt-1">
                      <span className="w-2.5 h-1 rounded-full bg-purple-bright" />
                      <span className="w-1 h-1 rounded-full bg-void-600" />
                      <span className="w-1 h-1 rounded-full bg-void-600" />
                    </div>
                  </div>
                </div>

                {/* Category Section Header */}
                <div className="mt-2 mb-1.5 flex items-center justify-between gap-1 shrink-0">
                  <div className="flex items-center gap-1 min-w-0">
                    <Flame className="w-2.5 h-2.5 text-purple-bright shrink-0" />
                    <span className="text-[7px] sm:text-[7.5px] font-display font-black uppercase text-void-200 truncate">
                      SELECT TOURNAMENT CATEGORY
                    </span>
                  </div>
                  <span className="px-1.5 py-0.5 rounded-full border border-purple-brand/50 bg-purple-brand/10 text-[6px] sm:text-[6.5px] font-display font-bold text-purple-bright uppercase shrink-0">
                    9 OFFICIAL ARENAS
                  </span>
                </div>

                {/* 3x3 Compact Arena Category Grid */}
                <div className="grid grid-cols-3 gap-1 sm:gap-1.5 flex-1 min-h-0">
                  {MOCKUP_ARENAS.map((arena) => (
                    <div
                      key={arena.name}
                      className={`relative rounded-lg overflow-hidden border bg-gradient-to-br from-purple-950/80 via-void-900 to-void-950 flex flex-col justify-between p-1 ${
                        arena.featured
                          ? 'border-purple-brand/80 shadow-purple-sm'
                          : 'border-void-700/80'
                      }`}
                    >
                      <img
                        src={arena.img}
                        alt={arena.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                        className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
                      />
                      <div className={`absolute inset-0 bg-gradient-to-b ${arena.tint}`} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
                      <div className="relative flex justify-end">
                        <span
                          className={`px-1 py-0.2 rounded text-[5.5px] sm:text-[6px] font-display font-black uppercase ${
                            arena.featured
                              ? 'bg-purple-brand text-white'
                              : 'bg-void-900/90 text-purple-bright border border-purple-brand/30'
                          }`}
                        >
                          {arena.tag}
                        </span>
                      </div>
                      <span className="relative font-display font-black text-[6.5px] sm:text-[7px] text-white uppercase leading-tight truncate drop-shadow">
                        {arena.name}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Bottom App Navigation Bar */}
                <div className="mt-1.5 pt-1.5 border-t border-void-800 grid grid-cols-4 gap-1 text-[6.5px] sm:text-[7px] font-display uppercase shrink-0">
                  <div className="flex flex-col items-center text-purple-bright font-black relative">
                    <Swords className="w-3 h-3 mb-0.5" />
                    <span>MATCHES</span>
                    <span className="w-1 h-1 rounded-full bg-purple-bright mt-0.5" />
                  </div>
                  <div className="flex flex-col items-center text-void-400">
                    <Wallet className="w-3 h-3 mb-0.5" />
                    <span>WALLET</span>
                  </div>
                  <div className="flex flex-col items-center text-void-400">
                    <Trophy className="w-3 h-3 mb-0.5" />
                    <span>RESULTS</span>
                  </div>
                  <div className="flex flex-col items-center text-void-400">
                    <User className="w-3 h-3 mb-0.5" />
                    <span>PROFILE</span>
                  </div>
                </div>

              </div>
            </div>
          </div>

        </div>
      </div>
      <ApkInstallGuideModal open={showInstallModal} onClose={() => setShowInstallModal(false)} />
    </section>
  );
};
