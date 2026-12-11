import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPageLayout } from '@/components/layout/LegalPageLayout';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Terms & Conditions | Void X Arena',
  description:
    'Terms and Conditions for skill-based Free Fire esports tournaments on Void X Arena.',
};

export default function TermsPage() {
  return (
    <LegalPageLayout
      badge="Legal Agreement"
      title="Terms & Conditions"
      subtitle="Clear, essential rules for participating in skill-based Free Fire (and Free Fire MAX) tournaments on Void X Arena."
      lastUpdated="December 2026"
    >
      <div className="rounded-xl border border-white/10 bg-[#0d0a16]/90 p-4 sm:p-6 space-y-4">
        <section>
          <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wide mb-1">
            1. Acceptance of Terms
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            By using the Void X Arena website or Android app, you agree to these Terms. Void X Arena is a skill-based Garena Free Fire (and Free Fire MAX) tournament platform; if you disagree, please stop using the service.
          </p>
        </section>

        <section>
          <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wide mb-1">
            2. Age &amp; Eligibility
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Players must be at least 13 years old to participate, and anyone under 18 requires parental or legal guardian consent. You are responsible for ensuring participation is permitted under your local laws.
          </p>
        </section>

        <section>
          <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wide mb-1">
            3. Account Security
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Only one account per player and Free Fire UID is allowed. You are responsible for securing your login credentials and all activity on your account.
          </p>
        </section>

        <section>
          <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wide mb-1">
            4. Tournament Rules &amp; Wallet
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Participants must follow lobby schedules, UID rules, and our{' '}
            <Link href="/fair-play" className="text-purple-bright underline">
              Fair Play Policy
            </Link>
            , or risk disqualification and prize forfeiture. Applicable taxes (such as TDS on net winnings where required by law) and platform fees apply.
          </p>
        </section>

        <section>
          <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wide mb-1">
            5. Content &amp; Media Rights
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Void X Arena may feature your in-game name, match stats, and submitted gameplay clips for leaderboards and promotional showcases.
          </p>
        </section>

        <section>
          <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wide mb-1">
            6. Prohibited Activities
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Hacks, scripts, unauthorized emulators in mobile lobbies, bug exploits, and teaming are strictly prohibited and result in a permanent ban.
          </p>
        </section>

        <section>
          <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wide mb-1">
            7. Limitation of Liability
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Services are provided &quot;as-is&quot;; Void X Arena is not liable for device issues, internet lag, game server downtime, or indirect losses from match participation.
          </p>
        </section>

        <section>
          <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wide mb-1">
            8. Changes to Terms
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            We may update these Terms at any time, and continued use of Void X Arena constitutes acceptance of the revised Terms.
          </p>
        </section>

        <section>
          <h2 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wide mb-1">
            9. Contact Us
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed break-words">
            For questions, disputes, or support, reach us at{' '}
            <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-purple-bright underline break-all">
              {SITE_CONFIG.supportEmail}
            </a>{' '}
            or via our{' '}
            <Link href="/contact" className="text-purple-bright underline">
              /contact
            </Link>{' '}
            page.
          </p>
        </section>
      </div>
    </LegalPageLayout>
  );
}
