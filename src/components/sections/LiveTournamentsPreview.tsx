'use client';

import React from 'react';
import { Download, Trophy, Users, ArrowRight } from 'lucide-react';

interface PreviewLobby {
  id: string;
  category: string;
  title: string;
  entryFee: number;
  prizePool: string;
  perKill?: string;
  joined: number;
  total: number;
  fillPercent: number;
}

const PREVIEW_LOBBIES: PreviewLobby[] = [
  {
    id: 'br-per-kill',
    category: 'BR - PER KILL',
    title: 'Bermuda Per-Kill Bounty',
    entryFee: 20,
    prizePool: '₹1,200',
    perKill: '₹25/Kill',
    joined: 42,
    total: 48,
    fillPercent: 88,
  },
  {
    id: 'cs-1v1',
    category: 'CS - 1V1',
    title: 'Clash Squad 1v1 Showdown',
    entryFee: 30,
    prizePool: '₹55',
    joined: 1,
    total: 2,
    fillPercent: 50,
  },
  {
    id: 'no-auto-aim',
    category: 'NO AUTO AIM',
    title: 'Precision Headshot Cup',
    entryFee: 25,
    prizePool: '₹800',
    joined: 28,
    total: 32,
    fillPercent: 87,
  },
  {
    id: 'lone-wolf-1v1',
    category: 'LONE WOLF - 1V1',
    title: 'Lone Wolf Quick Duel',
    entryFee: 15,
    prizePool: '₹28',
    joined: 1,
    total: 2,
    fillPercent: 50,
  },
];

export const LiveTournamentsPreview: React.FC = () => {
  return (
    <section id="live-lobbies" className="py-8 sm:py-12 lg:py-16 bg-void-900 border-y border-void-800 relative">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-void-800 border border-purple-brand/40 mb-1.5 sm:mb-3">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-success opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-status-success" />
            </span>
            <span className="text-[10px] sm:text-xs font-display font-extrabold uppercase tracking-widest text-purple-bright">
              Active Free Fire Lobbies
            </span>
          </div>

          <h2 className="font-display font-black text-lg sm:text-2xl lg:text-3xl uppercase tracking-tight text-void-100">
            Live Tournaments Preview
          </h2>
          <p className="text-xs sm:text-sm text-void-300 mt-1.5">
            Fast-filling Free Fire &amp; Free Fire MAX rooms with automated Room ID &amp; Password delivery.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {PREVIEW_LOBBIES.map((lobby) => (
            <div
              key={lobby.id}
              className="flex flex-col justify-between rounded-xl bg-void-850 border border-void-700/80 hover:border-purple-brand/60 p-3 sm:p-4 transition-all shadow-card-dark min-w-0"
            >
              <div className="min-w-0">
                {/* Top row: Category + Pulsing LIVE */}
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-purple-brand/15 border border-purple-brand/40 text-purple-bright font-display font-bold uppercase tracking-wider truncate max-w-[65%]">
                    {lobby.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-display font-black uppercase text-status-success bg-status-success/10 border border-status-success/30 px-1.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse" />
                    LIVE
                  </span>
                </div>

                <h3 className="text-xs sm:text-sm font-display font-bold text-void-100 uppercase tracking-wide mt-2 line-clamp-1">
                  {lobby.title}
                </h3>

                {/* Entry & Prize Pool */}
                <div className="mt-2 grid grid-cols-2 gap-1.5 p-2 sm:p-3 rounded-lg bg-void-900/90 border border-void-800">
                  <div className="min-w-0">
                    <span className="text-[9px] sm:text-[10px] font-display uppercase text-void-400 block">
                      ENTRY
                    </span>
                    <span className="text-xs sm:text-sm font-display font-bold text-void-100 font-mono">
                      ₹{lobby.entryFee}
                    </span>
                  </div>
                  <div className="text-right min-w-0">
                    <span className="text-[9px] sm:text-[10px] font-display uppercase text-void-400 flex items-center justify-end gap-0.5 sm:gap-1">
                      <Trophy className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-purple-bright shrink-0" />
                      <span>PRIZE</span>
                    </span>
                    <span className="text-xs sm:text-sm font-display font-bold text-purple-highlight font-mono block">
                      {lobby.prizePool}
                    </span>
                    {lobby.perKill && (
                      <span className="text-[9px] sm:text-[10px] text-emerald-400 font-mono whitespace-nowrap block">
                        ({lobby.perKill})
                      </span>
                    )}
                  </div>
                </div>

                {/* Slot Fill Progress */}
                <div className="mt-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[10px] sm:text-xs text-void-300 font-mono">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Users className="w-3 h-3 text-purple-bright shrink-0" />
                      <span>
                        {lobby.joined}/{lobby.total}
                        <span className="hidden sm:inline"> Joined</span>
                      </span>
                    </span>
                    <span className="text-purple-bright font-bold shrink-0">{lobby.fillPercent}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-void-900 overflow-hidden border border-void-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-purple-brand to-purple-bright"
                      style={{ width: `${lobby.fillPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-void-800">
                <a
                  href="#get-app"
                  className="w-full py-2 px-2 sm:py-2.5 sm:px-3 rounded-lg bg-purple-brand hover:bg-purple-hover text-white text-[10px] sm:text-xs font-display font-bold uppercase tracking-wider whitespace-nowrap inline-flex items-center justify-center gap-1 shadow-purple-sm transition-colors"
                >
                  <Download className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span>DOWNLOAD APP</span>
                  <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
