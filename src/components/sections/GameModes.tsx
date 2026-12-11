'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { gameModesData } from '@/data/gameModes';
import { Crosshair, Swords, UserCheck, Zap, ShieldAlert, Trophy, Users, Target, ArrowRight } from 'lucide-react';

export const GameModes: React.FC = () => {
  const getModeIcon = (iconName: string) => {
    switch (iconName) {
      case 'Crosshair':
        return <Crosshair className="w-4 h-4 text-purple-bright" />;
      case 'Swords':
        return <Swords className="w-4 h-4 text-purple-highlight" />;
      case 'UserCheck':
        return <UserCheck className="w-4 h-4 text-purple-bright" />;
      case 'Zap':
        return <Zap className="w-4 h-4 text-purple-blue" />;
      case 'ShieldAlert':
        return <ShieldAlert className="w-4 h-4 text-purple-soft" />;
      case 'Trophy':
        return <Trophy className="w-4 h-4 text-purple-bright" />;
      default:
        return <Target className="w-4 h-4 text-purple-bright" />;
    }
  };

  return (
    <section id="game-modes" className="py-8 sm:py-12 lg:py-20 bg-void-850 relative">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8 lg:mb-12">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-void-800 border border-void-600 mb-1.5 sm:mb-3">
            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-purple-brand" />
            <span className="text-[10px] sm:text-xs font-display font-extrabold uppercase tracking-widest text-purple-bright">
              Competitive Formats
            </span>
          </div>
          <h2 className="font-display font-black text-lg sm:text-2xl lg:text-3xl uppercase tracking-tight text-void-100">
            Tournament Game Modes
          </h2>
          <p className="text-xs sm:text-sm text-void-300 mt-1.5 sm:mt-2">
            Diverse competitive formats tailored for solo clutchers and coordinated 4-man squads.
          </p>
        </div>

        {/* 8 Free Fire Arenas Grid (4 rows x 2 cols mobile, 2 rows x 4 cols desktop) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {gameModesData.map((mode, index) => {
            const isFeatured = index === 0;
            return (
              <a key={mode.id} href="#get-app" className="group block h-full min-w-0">
                <motion.div
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.18 }}
                  className={`relative h-full flex flex-col justify-between rounded-xl p-3 sm:p-4 border transition-all duration-200 ${
                    isFeatured
                      ? 'bg-gradient-to-b from-void-800 to-void-700 border-purple-brand/50 shadow-purple-sm'
                      : 'bg-void-800 border-void-600 group-hover:border-purple-brand/50'
                  }`}
                >
                  <div className="min-w-0">
                    {/* Compact Top Row: Icon + Single Mobile Pill */}
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-void-850 border border-void-700 flex items-center justify-center shrink-0">
                        {getModeIcon(mode.iconName)}
                      </div>
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isFeatured ? (
                          <>
                            <span className="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-purple-brand text-white font-display font-black uppercase tracking-wider whitespace-nowrap">
                              FEATURED
                            </span>
                            <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-full bg-void-900 border border-void-700 text-purple-bright font-display font-bold uppercase tracking-wider whitespace-nowrap">
                              {mode.featuredStat}
                            </span>
                          </>
                        ) : (
                          <span className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded-full bg-void-900 border border-void-700 text-purple-bright font-display font-bold uppercase tracking-wider truncate">
                            {mode.featuredStat}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Mode Title & Subtitle */}
                    <h3 className="text-xs sm:text-base font-display font-bold text-void-100 uppercase tracking-wide mt-2 truncate group-hover:text-purple-highlight transition-colors">
                      {mode.title}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] text-purple-400 font-display font-semibold truncate">
                      {mode.tagline}
                    </p>

                    <p className="text-[11px] sm:text-xs text-zinc-400 leading-snug line-clamp-2 mt-1">
                      {mode.description}
                    </p>
                  </div>

                  {/* Compact Bottom Metadata Row */}
                  <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] text-zinc-400">
                    <div className="flex items-center gap-1 min-w-0">
                      <Users className="w-3 h-3 text-purple-bright shrink-0" />
                      <span className="truncate">{mode.teamSize}</span>
                    </div>
                    <span className="inline-flex items-center gap-0.5 sm:gap-1 font-display font-bold text-purple-bright group-hover:text-purple-highlight transition-colors shrink-0 whitespace-nowrap">
                      <span>Get App</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </motion.div>
              </a>
            );
          })}
        </div>

      </div>
    </section>
  );
};
