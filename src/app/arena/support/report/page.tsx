'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Send,
  Loader2,
  Gamepad2,
  FileText,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getApiUrl } from '@/lib/api/config';
import { Button } from '@/components/ui/Button';

const CATEGORIES = [
  { label: 'Room ID / Room Access', value: 'ROOM_ID' },
  { label: 'Match Issue', value: 'MATCH_ISSUE' },
  { label: 'Payment Issue', value: 'PAYMENT_ISSUE' },
  { label: 'Wallet / Withdrawal', value: 'WALLET_ISSUE' },
  { label: 'Tournament Issue', value: 'TOURNAMENT_ISSUE' },
  { label: 'Account Issue', value: 'ACCOUNT_ISSUE' },
  { label: 'Technical Problem', value: 'TECHNICAL_PROBLEM' },
  { label: 'Other', value: 'OTHER' },
];

function ReportIssueContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, accessToken } = useAuth();

  const [category, setCategory] = useState('ROOM_ID');
  const [description, setDescription] = useState('');
  const [matchId, setMatchId] = useState('');
  const [tournamentId, setTournamentId] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<{
    id: string;
    ticketId: string;
  } | null>(null);

  // Pre-fill from URL query params if available
  useEffect(() => {
    const catParam = searchParams?.get('category');
    const matchParam = searchParams?.get('matchId');
    const tourneyParam = searchParams?.get('tournamentId');

    if (catParam) {
      const match = CATEGORIES.find((c) => c.value === catParam.toUpperCase());
      if (match) setCategory(match.value);
    }
    if (matchParam) setMatchId(matchParam);
    if (tourneyParam) setTournamentId(tourneyParam);
  }, [searchParams]);

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      router.push('/arena/support');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;

    if (!description.trim() || description.trim().length < 5) {
      setErrorMessage('Please describe your issue in detail (at least 5 characters).');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch(getApiUrl('/api/v1/support/tickets'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          category,
          description: description.trim(),
          matchId: matchId.trim() || null,
          tournamentId: tournamentId.trim() || null,
        }),
      });

      const json = await res.json().catch(() => null);

      if (res.status === 401) {
        setErrorMessage('Authentication required. Please sign in to submit a ticket.');
        return;
      }
      if (res.status === 403) {
        setErrorMessage('You do not have permission to perform this action.');
        return;
      }
      if (res.status === 422) {
        setErrorMessage(json?.error?.message || 'Please check the information entered.');
        return;
      }
      if (res.status === 429) {
        setErrorMessage('Too many requests. Please wait a moment before trying again.');
        return;
      }
      if (res.status >= 500) {
        setErrorMessage('Unable to submit your request right now due to a server error.');
        return;
      }

      if (res.ok && json?.success && json?.data?.ticket) {
        setSubmittedTicket({
          id: json.data.ticket.id,
          ticketId: json.data.ticket.ticketId,
        });
      } else {
        setErrorMessage(json?.error?.message || 'Failed to submit report. Please try again.');
      }
    } catch (err: any) {
      setErrorMessage('Unable to connect to server. Please check your network connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="p-6 rounded-2xl bg-void-850 border border-void-700 text-center my-auto max-w-lg mx-auto">
        <UserIcon className="w-12 h-12 text-purple-bright mx-auto mb-3 opacity-80" />
        <h3 className="font-display font-black text-base text-void-100 uppercase tracking-tight">
          Authentication Required
        </h3>
        <p className="text-xs text-void-300 mt-1.5 mb-5 max-w-xs mx-auto leading-relaxed">
          Please log in to your contender account to submit a support ticket to management.
        </p>
        <Button asAnchor href="/arena/auth/login" variant="primary" size="md" className="w-full">
          Sign In
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-12 max-w-lg mx-auto min-h-screen">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-void-800 sticky top-0 bg-void-950/95 backdrop-blur-md z-30 pt-1">
        <button
          onClick={handleBack}
          className="px-3 py-1.5 rounded-xl bg-void-850 hover:bg-void-800 text-void-200 border border-void-750 transition-colors flex items-center gap-1.5 text-xs font-display font-bold uppercase shrink-0 shadow-sm"
          aria-label="Back to Support"
        >
          <ArrowLeft className="w-4 h-4 text-purple-bright" />
          <span>Back</span>
        </button>

        <h1 className="font-display font-black text-sm sm:text-base text-void-100 uppercase tracking-tight text-right truncate">
          Report An Issue
        </h1>
      </div>

      {/* Success Confirmation State */}
      {submittedTicket ? (
        <div className="p-6 rounded-2xl bg-gradient-to-br from-void-850 via-void-900 to-status-success/15 border border-status-success/40 shadow-card-dark text-center space-y-4 my-6">
          <div className="w-16 h-16 rounded-full bg-status-success/20 border-2 border-status-success flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-9 h-9 text-status-success" />
          </div>

          <div className="space-y-1">
            <h2 className="font-display font-black text-lg text-void-100 uppercase tracking-tight">
              ✓ ISSUE SUBMITTED
            </h2>
            <p className="text-xs text-void-300 font-sans max-w-xs mx-auto leading-relaxed">
              Your support request has been successfully submitted. Our management team will review it.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-void-950 border border-void-750 inline-block font-mono text-xs text-void-100 font-bold">
            Issue ID: <span className="text-purple-bright">{submittedTicket.ticketId}</span>
          </div>

          <Button
            onClick={() => router.push('/arena/support')}
            variant="primary"
            size="md"
            className="w-full uppercase text-xs"
          >
            Back to Support
          </Button>
        </div>
      ) : (
        /* Report Form */
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-status-error/15 border border-status-error/40 text-xs text-status-error flex items-center gap-2 animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0 text-status-error" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* User Account Context Banner (Read-only User Info) */}
          <div className="p-3.5 rounded-xl bg-void-850 border border-void-750 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <UserIcon className="w-4 h-4 text-purple-bright shrink-0" />
              <div className="min-w-0">
                <span className="text-[9px] font-display uppercase tracking-wider text-void-400 block">
                  Reporting As Contender
                </span>
                <span className="font-display font-bold text-void-100 truncate block">
                  {user.username} ({user.email})
                </span>
              </div>
            </div>
            <span className="text-[9px] font-display font-bold uppercase text-purple-bright bg-purple-brand/15 px-2 py-0.5 rounded border border-purple-brand/30">
              FF UID: {user.gameUid || 'Not Set'}
            </span>
          </div>

          {/* Issue Category Select */}
          <div className="p-4 rounded-2xl bg-void-850 border border-void-750 space-y-2 shadow-card-dark">
            <label className="block text-xs font-display font-bold uppercase tracking-wider text-void-200">
              SELECT ISSUE TYPE <span className="text-status-danger">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-void-900 border border-void-700 rounded-xl px-3.5 py-2.5 text-xs text-void-100 font-sans focus:outline-none focus:border-purple-brand"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Issue Description Textarea */}
          <div className="p-4 rounded-2xl bg-void-850 border border-void-750 space-y-2 shadow-card-dark">
            <label className="block text-xs font-display font-bold uppercase tracking-wider text-void-200">
              WHAT HAPPENED? <span className="text-status-danger">*</span>
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-void-900 border border-void-700 rounded-xl px-3.5 py-2.5 text-xs text-void-100 font-sans focus:outline-none focus:border-purple-brand resize-none"
            />
          </div>

          {/* Optional Match / Tournament Reference IDs */}
          <div className="p-4 rounded-2xl bg-void-850 border border-void-750 space-y-3 shadow-card-dark">
            <div className="flex items-center gap-2 border-b border-void-800 pb-2">
              <Gamepad2 className="w-4 h-4 text-purple-bright" />
              <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
                Match / Tournament Reference (Optional)
              </h3>
            </div>

            <div>
              <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                Match ID
              </label>
              <input
                type="text"
                value={matchId}
                onChange={(e) => setMatchId(e.target.value)}
                className="w-full bg-void-900 border border-void-700 rounded-xl px-3.5 py-2 text-xs text-void-100 font-mono focus:outline-none focus:border-purple-brand"
              />
            </div>

            <div>
              <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                Tournament ID
              </label>
              <input
                type="text"
                value={tournamentId}
                onChange={(e) => setTournamentId(e.target.value)}
                className="w-full bg-void-900 border border-void-700 rounded-xl px-3.5 py-2 text-xs text-void-100 font-mono focus:outline-none focus:border-purple-brand"
              />
            </div>
          </div>

          {/* Form Action Submit Button */}
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={isSubmitting}
            className="w-full uppercase text-xs tracking-wider"
            icon={isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          >
            {isSubmitting ? 'SUBMITTING...' : 'Submit Support Request'}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function ReportIssuePage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-12 text-center text-xs text-void-400">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-bright" />
          <span>Loading Support Form...</span>
        </div>
      }
    >
      <ReportIssueContent />
    </React.Suspense>
  );
}
