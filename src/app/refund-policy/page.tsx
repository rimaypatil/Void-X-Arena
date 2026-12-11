import React from 'react';
import type { Metadata } from 'next';
import { LegalPageLayout } from '@/components/layout/LegalPageLayout';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy | Void X Arena',
  description: 'Tournament entry refund, cancellation, and UPI deposit reversal policy for Void X Arena.',
};

export default function RefundPolicyPage() {
  return (
    <LegalPageLayout
      badge="Payment & Wallet Policy"
      title="Refund & Cancellation Policy"
      subtitle="Transparent rules for tournament slot cancellations, organizer refunds, and failed UPI deposits."
      lastUpdated="December 2026"
    >
      <section className="p-3.5 sm:p-6 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
        <h2 className="font-display font-bold text-base sm:text-lg text-white uppercase">
          1. Confirmed Tournament Slots (Non-Refundable)
        </h2>
        <p className="text-xs sm:text-sm text-void-300 leading-relaxed">
          Once a player books a tournament slot and the entry fee is deducted, the slot is locked exclusively for that player/team. Entry fees are <strong className="text-void-100">non-refundable</strong> once a tournament slot is confirmed and the match Room ID/Password schedule is active. Failure to join the custom room on time or disqualification for rule violations does not qualify for a refund.
        </p>
      </section>

      <section className="p-3.5 sm:p-6 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
        <h2 className="font-display font-bold text-base sm:text-lg text-white uppercase">
          2. Organizer Cancellations &amp; Postponements (100% Auto-Refund)
        </h2>
        <p className="text-xs sm:text-sm text-void-300 leading-relaxed">
          If Void X Arena cancels or postpones a tournament due to insufficient slot participation, game server downtime, or technical issues, <strong className="text-void-100">100% of the entry fee</strong> is automatically refunded to every registered contender&apos;s Void X Arena wallet within <strong className="text-void-100">24 hours</strong> of cancellation.
        </p>
      </section>

      <section className="p-3.5 sm:p-6 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
        <h2 className="font-display font-bold text-base sm:text-lg text-white uppercase">
          3. Failed or Debited UPI Deposit Reversals
        </h2>
        <p className="text-xs sm:text-sm text-void-300 leading-relaxed">
          In rare cases where your bank account is debited during a UPI QR deposit but the transaction fails or times out before crediting your Void X Arena wallet, the debited amount is automatically reversed by your issuing bank and UPI rails within <strong className="text-void-100">5–7 business days</strong>.
        </p>
        <p className="text-xs sm:text-sm text-void-300 leading-relaxed break-words">
          If a reversal is delayed beyond 7 business days, please raise a ticket via Support or email{' '}
          <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-purple-bright underline break-all">
            {SITE_CONFIG.supportEmail}
          </a>{' '}
          with your UTR / Transaction Reference ID.
        </p>
      </section>
    </LegalPageLayout>
  );
}

