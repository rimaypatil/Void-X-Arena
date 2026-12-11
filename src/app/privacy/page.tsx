import React from 'react';
import type { Metadata } from 'next';
import { LegalPageLayout } from '@/components/layout/LegalPageLayout';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'Privacy Policy | Void X Arena',
  description: 'Privacy Policy and Digital Personal Data Protection (DPDP) Act compliance for Void X Arena.',
};

export default function PrivacyPage() {
  return (
    <LegalPageLayout
      badge="DPDP Act Compliant"
      title="Privacy Policy"
      subtitle="How Void X Arena collects, protects, and processes your personal and tournament data."
      lastUpdated="December 2026"
    >
      <section className="p-3.5 sm:p-6 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
        <h2 className="font-display font-bold text-base sm:text-lg text-white uppercase">
          1. Information We Collect
        </h2>
        <ul className="list-disc pl-4 space-y-1.5 text-xs sm:text-sm text-void-300 leading-relaxed">
          <li>
            <strong className="text-void-100">Account &amp; Identity Data:</strong> Email address, username, phone number (if provided), and encrypted authentication credentials.
          </li>
          <li>
            <strong className="text-void-100">Esports Profile Data:</strong> Free Fire (including Free Fire MAX) numeric UID, In-Game Name (IGN), tournament slot bookings, match results, kill counts, and dispute screenshots.
          </li>
          <li>
            <strong className="text-void-100">Payout &amp; Transaction Data:</strong> Account holder name, UPI ID (VPA) submitted for prize withdrawals, and transaction reference IDs.
          </li>
        </ul>
      </section>

      <section className="p-3.5 sm:p-6 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
        <h2 className="font-display font-bold text-base sm:text-lg text-white uppercase">
          2. Purpose of Processing &amp; Payment Security
        </h2>
        <p className="text-xs sm:text-sm text-void-300 leading-relaxed">
          Your data is used strictly to authenticate your account, verify tournament eligibility, deliver custom Room ID &amp; Password credentials, settle verified prize payouts via UPI, prevent fraud/cheating, and comply with Indian statutory obligations.
        </p>
        <p className="text-xs sm:text-sm text-void-300 leading-relaxed">
          All UPI deposits are processed through authorized payment gateway rails. Void X Arena <strong className="text-void-100">never collects, accesses, or stores</strong> your UPI PIN, bank passwords, or debit/credit card details.
        </p>
      </section>

      <section className="p-3.5 sm:p-6 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
        <h2 className="font-display font-bold text-base sm:text-lg text-white uppercase">
          3. Your Rights Under the DPDP Act, 2023
        </h2>
        <ul className="list-disc pl-4 space-y-1.5 text-xs sm:text-sm text-void-300 leading-relaxed">
          <li>Right to access a summary of your personal data and processing activities.</li>
          <li>Right to correction and updating of inaccurate or incomplete profile details.</li>
          <li>Right to request erasure of your account and personal data, subject to mandatory financial and tax record retention laws.</li>
          <li>Right to grievance redressal through our designated Grievance Officer.</li>
        </ul>
      </section>

      <section className="p-3.5 sm:p-6 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
        <h2 className="font-display font-bold text-base sm:text-lg text-white uppercase">
          4. Grievance Officer
        </h2>
        <p className="text-xs sm:text-sm text-void-300 leading-relaxed break-words">
          For data access, correction, deletion requests, or privacy concerns, contact our Grievance Officer at{' '}
          <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-purple-bright underline break-all">
            {SITE_CONFIG.supportEmail}
          </a>{' '}
          (Subject: &quot;DPDP Privacy Request&quot;). Requests are acknowledged within 24 hours and resolved within 15 business days.
        </p>
      </section>
    </LegalPageLayout>
  );
}

