'use client';

import React, { useState } from 'react';
import {
  Mail,
  Clock,
  ShieldAlert,
  Copy,
  Check,
  Send,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SITE_CONFIG } from '@/config/site';

export function ContactClient() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.supportEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanMessage = message.trim();

    if (!cleanName || cleanName.length > 100) {
      setError('Please enter your name (max 100 characters).');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!cleanMessage || cleanMessage.length > 2000) {
      setError('Please enter your message (max 2,000 characters).');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          message: cleanMessage,
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.success) {
        setError(json?.error?.message || 'Unable to send message. Please try again.');
        return;
      }

      setSuccess('Message received! Our support desk will reply to your email shortly.');
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setError('Network error while sending message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 max-w-5xl mx-auto">
      {/* Left Column: Compact Info Stack */}
      <div className="lg:col-span-5 space-y-3.5">
        <div className="p-4 sm:p-5 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-purple-bright">
              <Mail className="w-4 h-4 shrink-0" />
              <h2 className="font-display font-bold text-xs sm:text-sm text-white uppercase tracking-wide">
                Official Support Email
              </h2>
            </div>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-void-900 border border-void-700 hover:border-purple-brand/50 text-[10px] font-display font-bold uppercase text-void-300 hover:text-white transition-colors"
              aria-label="Copy support email"
            >
              {copiedEmail ? (
                <>
                  <Check className="w-3 h-3 text-status-success" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <p className="text-xs sm:text-sm break-words">
            <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-purple-bright underline break-all">
              {SITE_CONFIG.supportEmail}
            </a>
          </p>
          <p className="text-xs text-void-400 leading-relaxed">
            For wallet deposits, withdrawal queries, and match disputes.
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
          <div className="flex items-center gap-2 text-purple-bright">
            <Clock className="w-4 h-4 shrink-0" />
            <h2 className="font-display font-bold text-xs sm:text-sm text-white uppercase tracking-wide">
              Support Hours
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-void-100 font-medium">
            10:00 AM – 10:00 PM IST (Mon – Sun)
          </p>
          <p className="text-xs text-void-400 leading-relaxed">
            Under 15-minute average response during live matches.
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-void-850 border border-void-700/80 space-y-2">
          <div className="flex items-center gap-2 text-purple-bright">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <h2 className="font-display font-bold text-xs sm:text-sm text-white uppercase tracking-wide">
              Grievance &amp; Compliance Officer
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-void-300 break-words">
            Email:{' '}
            <a href={`mailto:${SITE_CONFIG.supportEmail}`} className="text-purple-bright underline break-all">
              {SITE_CONFIG.supportEmail}
            </a>
          </p>
          <p className="text-xs text-void-400 leading-relaxed">
            For data privacy, DPDP requests, and compliance escalations.
          </p>
        </div>
      </div>

      {/* Right Column: Send Us a Message Card */}
      <div className="lg:col-span-7">
        <div className="rounded-2xl border border-purple-500/20 bg-[#0d0a16]/90 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display font-black text-base sm:text-lg text-white uppercase tracking-wide">
              Send a Message
            </h2>
            <p className="text-xs sm:text-sm text-void-300 mt-1">
              Have a question or issue? Send our support desk a direct message below.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-status-danger/10 border border-status-danger/40 flex items-center gap-2 text-xs text-status-danger">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-xl bg-status-success/10 border border-status-success/40 flex items-center gap-2 text-xs text-status-success">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="contact-name"
                className="block text-xs font-display font-bold uppercase text-void-300 mb-1.5"
              >
                Your Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full bg-void-900 border border-void-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-void-500 focus:outline-none focus:border-purple-brand transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-xs font-display font-bold uppercase text-void-300 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-void-900 border border-void-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-void-500 focus:outline-none focus:border-purple-brand transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-xs font-display font-bold uppercase text-void-300 mb-1.5"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                maxLength={2000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your query, deposit/withdrawal issue, or match dispute..."
                className="w-full bg-void-900 border border-void-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-void-500 focus:outline-none focus:border-purple-brand transition-colors resize-y"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={submitting}
              icon={<Send className="w-4 h-4" />}
              className="w-full font-black shadow-purple-sm"
            >
              Send Message
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

