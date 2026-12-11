'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ExternalLink, Trophy, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { SITE_CONFIG } from '@/config/site';
import { Button } from '@/components/ui/Button';

interface ChampionEntry {
  id: number;
  name: string;
  event: string;
  metric: string;
  withdrawal: number;
}

const CHAMPIONS_POOL: ChampionEntry[] = [
  { id: 1, name: '꧁༺₦Ї₦ℑ₳༻꧂', event: 'BR Per-Kill Bounty #14', metric: '16 Kills', withdrawal: 400 },
  { id: 2, name: 'Sᴋ᭄Sᴀʙɪʀᴮᴼˢˢ', event: 'Clash Squad 4v4 Elite #09', metric: '19 Kills', withdrawal: 600 },
  { id: 3, name: '『sʜʀᴋ』•ᴮᴬᴰʙᴏʏツ', event: 'Bermuda Solo Showdown #22', metric: '14 Kills', withdrawal: 350 },
  { id: 4, name: '亗 Ꭲ ɪ ᴛ ᴀ ɴ 亗', event: 'No Auto Aim Precision Cup', metric: '12 Kills', withdrawal: 500 },
  { id: 5, name: 'ƊᴏㅤσʀㅤƊɪᴇㅤ⓿❸', event: 'Lone Wolf 1v1 Quick Duel', metric: '7 Rounds', withdrawal: 150 },
  { id: 6, name: 'ᎧᎮܔᏞᴇԍᴇɴᴅ☯࿐', event: 'Clock Tower 2v2 Clash', metric: '15 Kills', withdrawal: 450 },
  { id: 7, name: '×͜×ㅤ𝙰𝙻𝙾𝙽𝙴ㅤ𝙱𝙾𝚈', event: 'BR Solo Survival #31', metric: '11 Kills', withdrawal: 300 },
  { id: 8, name: 'ᴬᴷ°᭄ʜᴇʀᴏ࿐', event: 'CS 1v1 Headshot Arena', metric: '7 Rounds', withdrawal: 250 },
];

const VISIBLE_CARDS_COUNT = 4;

export const Community: React.FC = () => {
  // Always maintain 4 visible cards, rotating smoothly through CHAMPIONS_POOL
  const [cards, setCards] = useState<ChampionEntry[]>(() =>
    CHAMPIONS_POOL.slice(0, VISIBLE_CARDS_COUNT)
  );
  const nextIndexRef = useRef<number>(VISIBLE_CARDS_COUNT);

  useEffect(() => {
    let isMounted = true;
    let timerId: NodeJS.Timeout;

    const scheduleNext = () => {
      // Natural 3.5s - 5s live payout interval
      const delay = Math.floor(Math.random() * 1500) + 3500;

      timerId = setTimeout(() => {
        if (!isMounted) return;

        const candidate = CHAMPIONS_POOL[nextIndexRef.current % CHAMPIONS_POOL.length];
        nextIndexRef.current = (nextIndexRef.current + 1) % CHAMPIONS_POOL.length;

        setCards((prev) => [...prev.slice(1), candidate]);
        scheduleNext();
      }, delay);
    };

    scheduleNext();

    return () => {
      isMounted = false;
      clearTimeout(timerId);
    };
  }, []);

  return (
    <section className="py-8 sm:py-12 lg:py-16 bg-void-950 border-t border-void-800 relative">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-center">
          
          {/* LEFT: Official Telegram Community */}
          <div className="lg:col-span-6 bg-gradient-to-br from-void-850 to-void-800 border border-void-600 rounded-xl p-3.5 sm:p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 sm:w-32 h-24 sm:h-32 bg-purple-brand/10 rounded-full blur-2xl pointer-events-none" />
            
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-void-800 border border-purple-brand/40 mb-2 sm:mb-3.5">
              <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-purple-bright" />
              <span className="text-[10px] sm:text-xs font-display font-extrabold uppercase tracking-widest text-purple-bright">
                Community Hub
              </span>
            </div>

            <h3 className="font-display font-black text-base sm:text-xl lg:text-2xl uppercase tracking-tight text-void-100">
              Join Official Void X Arena Telegram
            </h3>

            <p className="mt-1.5 sm:mt-2.5 text-xs sm:text-sm text-void-300 leading-relaxed">
              Get instant Free Fire custom room alerts, live tournament schedules, winner announcements, and direct support updates on Telegram.
            </p>

            <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
              <Button
                asAnchor
                href={SITE_CONFIG.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="primary"
                size="md"
                icon={<ExternalLink className="w-4 h-4" />}
                className="w-full sm:w-auto font-black shadow-purple-sm"
              >
                Join Official Telegram
              </Button>
            </div>
          </div>

          {/* RIGHT: Live Hall of Champions */}
          <div className="lg:col-span-6 bg-void-900 border border-void-600 rounded-xl p-4 sm:p-7">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-void-800">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-purple-bright" />
                <h4 className="font-display font-black text-sm sm:text-base uppercase text-void-100">
                  Recent Arena Champions
                </h4>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[9px] sm:text-[10px] font-display font-bold uppercase tracking-wider text-status-success px-1.5 py-0.5 rounded bg-status-success/10 border border-status-success/30">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-success opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-status-success" />
                </span>
                Verified Payouts
              </span>
            </div>

            <div className="space-y-2 sm:space-y-2.5 overflow-hidden">
              <AnimatePresence initial={false} mode="popLayout">
                {cards.map((champ) => (
                  <motion.div
                    key={champ.id}
                    layout
                    initial={{ opacity: 0, y: 16, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -16, scale: 0.98 }}
                    transition={{
                      layout: { duration: 0.38, ease: [0.16, 1, 0.3, 1] },
                      opacity: { duration: 0.3 },
                      y: { duration: 0.32, ease: [0.16, 1, 0.3, 1] },
                    }}
                    className="flex items-center justify-between p-2.5 sm:p-3 rounded-lg bg-void-800 border border-void-700/60 text-xs hover:border-purple-brand/30 transition-colors"
                  >
                    <div className="min-w-0 max-w-[180px] sm:max-w-[260px] mr-2">
                      <p className="font-display font-black text-void-100 text-xs sm:text-sm truncate">
                        {champ.name}
                      </p>
                      <span className="text-void-300 text-[10px] sm:text-[11px] truncate block">
                        {champ.event} • <strong className="text-void-100">{champ.metric}</strong>
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-display font-black text-purple-highlight text-xs sm:text-sm">
                        ₹{champ.withdrawal.toLocaleString('en-IN')}
                      </span>
                      <span className="block text-[8px] sm:text-[9px] text-status-success font-medium">Credited</span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
