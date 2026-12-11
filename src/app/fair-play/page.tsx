import React from 'react';
import type { Metadata } from 'next';
import { LegalPageLayout } from '@/components/layout/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Fair Play & Anti-Cheat Policy | Void X Arena',
  description: 'Competitive integrity, anti-cheat rules, and match dispute guidelines for Void X Arena.',
};

export default function FairPlayPage() {
  return (
    <LegalPageLayout
      badge="Competitive Integrity"
      title="Fair Play & Anti-Cheat Policy"
      subtitle="Zero-tolerance enforcement protecting every legitimate mobile contender in Void X Arena."
      lastUpdated="December 2026"
    >
      <section className="p-3.5 sm:p-6 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
        <h2 className="font-display font-bold text-base sm:text-lg text-white uppercase">
          1. Prohibited Software, Hardware &amp; Modifications
        </h2>
        <ul className="list-disc pl-4 space-y-1.5 text-xs sm:text-sm text-void-300 leading-relaxed">
          <li>
            <strong className="text-void-100">Unauthorized Emulators:</strong> PC emulators, keyboard/mouse adapters, and external trigger scripts are strictly prohibited in Mobile-Only matches.
          </li>
          <li>
            <strong className="text-void-100">Hacks, Scripts &amp; GFX Tools:</strong> Aim-bots, wallhacks, antenna configs, speed/damage mods, modified APKs, macro scripts, and unauthorized third-party GFX tools result in immediate match disqualification and a permanent platform ban.
          </li>
        </ul>
      </section>

      <section className="p-3.5 sm:p-6 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
        <h2 className="font-display font-bold text-base sm:text-lg text-white uppercase">
          2. Teaming &amp; Account Sharing
        </h2>
        <p className="text-xs sm:text-sm text-void-300 leading-relaxed">
          Cross-teaming (players or squads collaborating in Solo or opposing slots), match-fixing, stream-sniping, and account sharing (allowing another person to play on your registered UID) are strictly forbidden. Violators forfeit all match prizes and face permanent account termination.
        </p>
      </section>

      <section className="p-3.5 sm:p-6 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
        <h2 className="font-display font-bold text-base sm:text-lg text-white uppercase">
          3. 30-Minute Post-Match Dispute Window
        </h2>
        <p className="text-xs sm:text-sm text-void-300 leading-relaxed">
          Players who suspect unfair play, teaming, or scoring discrepancies must submit a dispute ticket with unedited end-match screenshots or screen-recording evidence within <strong className="text-void-100">30 minutes</strong> of match completion. Prize payouts may be held briefly during referee review until verification is finalized.
        </p>
      </section>
    </LegalPageLayout>
  );
}

