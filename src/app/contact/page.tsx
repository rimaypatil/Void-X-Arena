import React from 'react';
import type { Metadata } from 'next';
import { LegalPageLayout } from '@/components/layout/LegalPageLayout';
import { ContactClient } from './ContactClient';

export const metadata: Metadata = {
  title: 'Contact Us | Void X Arena',
  description: 'Official support desk, Grievance Officer, and direct message form for Void X Arena.',
};

export default function ContactPage() {
  return (
    <LegalPageLayout
      badge="Official Support Desk"
      title="Contact Us"
      subtitle="Reach our tournament referees, wallet support team, or Grievance Officer."
      lastUpdated="December 2026"
    >
      <ContactClient />
    </LegalPageLayout>
  );
}
