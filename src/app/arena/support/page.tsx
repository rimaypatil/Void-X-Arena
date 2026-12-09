'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  HelpCircle,
  AlertCircle,
  MessageSquare,
  Mail,
  ExternalLink,
  ChevronRight,
  Gamepad2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getApiUrl } from '@/lib/api/config';
import { Button } from '@/components/ui/Button';

interface SupportTicket {
  id: string;
  ticketId: string;
  category: string;
  description: string;
  matchId: string | null;
  tournamentId: string | null;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';
  createdAt: string;
}

export default function SupportPage() {
  const router = useRouter();
  const { user, accessToken } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);

  const whatsappUrl = process.env.NEXT_PUBLIC_WHATSAPP_URL;
  const discordUrl = process.env.NEXT_PUBLIC_DISCORD_URL;
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@voidxarena.gg';

  const fetchTickets = async () => {
    if (!accessToken) {
      setLoadingTickets(false);
      return;
    }

    try {
      const res = await fetch(getApiUrl('/api/v1/support/tickets'), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = await res.json();
      if (json.success && json.data?.tickets) {
        setTickets(json.data.tickets);
      }
    } catch {
      // Fallback
    } finally {
      setLoadingTickets(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [accessToken]);

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      router.push('/arena/profile');
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5 pb-16 md:pb-12">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-void-800 sticky top-0 bg-void-950/95 backdrop-blur-md z-30 pt-1">
        <button
          onClick={handleBack}
          className="px-3 py-1.5 rounded-xl bg-void-850 hover:bg-void-800 text-void-200 border border-void-750 transition-colors flex items-center gap-1.5 text-xs font-display font-bold uppercase shrink-0 shadow-sm cursor-pointer"
          aria-label="Back to Profile"
        >
          <ArrowLeft className="w-4 h-4 text-purple-bright" />
          <span>Back</span>
        </button>

        <h1 className="font-display font-black text-sm sm:text-base text-void-100 uppercase tracking-tight text-right truncate">
          Help & Room ID Support
        </h1>
      </div>

      {/* Subtitle Card */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-void-800 via-void-850 to-void-900 border border-purple-brand/40 shadow-purple-sm space-y-1">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-purple-bright shrink-0" />
          <h2 className="font-display font-black text-sm uppercase tracking-wider text-void-100">
            CONTENDER SUPPORT CENTER
          </h2>
        </div>
        <p className="text-xs text-void-300 font-sans">
          Need help, contender? We&apos;re here to help resolve your match, Room ID, wallet, or payment queries.
        </p>
      </div>

      {/* Quick Room ID Highlight Card */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-brand/20 via-void-850 to-void-900 border-2 border-purple-brand/60 shadow-purple-md space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-purple-bright" />
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              ROOM ID / MATCH SUPPORT
            </h3>
          </div>
          <span className="text-[9px] font-display font-bold uppercase text-purple-bright bg-purple-brand/30 px-2 py-0.5 rounded border border-purple-brand/50">
            HIGH PRIORITY
          </span>
        </div>
        <p className="text-xs text-void-300 leading-relaxed font-sans">
          Didn&apos;t receive your Free Fire Room ID / Password or can&apos;t access your registered match?
        </p>
        <Link
          href="/arena/support/report?category=ROOM_ID"
          className="w-full py-2.5 px-4 rounded-xl bg-purple-brand hover:bg-purple-accent text-white font-display font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-purple-sm transition-all"
        >
          <span>Report Room ID Issue</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Primary Support Options Grid (4 Cards) */}
      <div className="space-y-3">
        <h3 className="text-xs font-display font-black uppercase tracking-wider text-void-300 px-1">
          SUPPORT CHANNELS & OPTIONS
        </h3>

        {/* Option 1: Report an Issue */}
        <div className="p-4 rounded-2xl bg-void-850 border border-purple-brand/50 hover:border-purple-brand transition-all space-y-2 shadow-card-dark">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-purple-bright">
              <AlertCircle className="w-4 h-4" />
              <h4 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
                1. REPORT AN ISSUE
              </h4>
            </div>
            <span className="text-[9px] font-display font-bold uppercase text-status-success bg-status-success/15 px-2 py-0.5 rounded border border-status-success/30">
              RECOMMENDED
            </span>
          </div>
          <p className="text-xs text-void-300 font-sans">
            Having a problem with a match, Room ID, payment, wallet, account, or tournament? Submit a ticket directly to management.
          </p>
          <Link
            href="/arena/support/report"
            className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase text-purple-bright hover:text-white pt-1 transition-colors"
          >
            <span>Report Issue</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Option 2: WhatsApp Support */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 space-y-2 shadow-card-dark">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-400">
              <MessageSquare className="w-4 h-4" />
              <h4 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
                2. WHATSAPP SUPPORT
              </h4>
            </div>
          </div>
          <p className="text-xs text-void-300 font-sans">
            Chat directly with our official support team on WhatsApp for real-time assistance.
          </p>
          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase text-emerald-400 hover:text-emerald-300 pt-1 transition-colors"
            >
              <span>Chat on WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span className="text-xs text-void-400 italic block pt-1">
              WhatsApp support is currently unconfigured.
            </span>
          )}
        </div>

        {/* Option 3: Discord Support */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 space-y-2 shadow-card-dark">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-indigo-400">
              <MessageSquare className="w-4 h-4" />
              <h4 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
                3. DISCORD SUPPORT
              </h4>
            </div>
          </div>
          <p className="text-xs text-void-300 font-sans">
            Join our official Discord community for support, announcements, and match assistance.
          </p>
          {discordUrl ? (
            <a
              href={discordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase text-indigo-400 hover:text-indigo-300 pt-1 transition-colors"
            >
              <span>Join Discord</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span className="text-xs text-void-400 italic block pt-1">
              Discord support is currently unavailable.
            </span>
          )}
        </div>

        {/* Option 4: Email Support */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 space-y-2 shadow-card-dark">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sky-400">
              <Mail className="w-4 h-4" />
              <h4 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
                4. EMAIL SUPPORT
              </h4>
            </div>
          </div>
          <p className="text-xs text-void-300 font-sans">
            Contact our support team by email for account, payment, tournament, or technical issues.
          </p>
          <a
            href={`mailto:${supportEmail}`}
            className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase text-sky-400 hover:text-sky-300 pt-1 transition-colors"
          >
            <span>Email Support ({supportEmail})</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* User Support History Section */}
      <div className="p-4 rounded-2xl bg-void-850 border border-void-750 space-y-3 shadow-card-dark">
        <div className="flex items-center justify-between border-b border-void-800 pb-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-purple-bright" />
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              MY SUPPORT REQUESTS
            </h3>
          </div>
          <button
            onClick={fetchTickets}
            className="text-[10px] font-display font-bold text-void-400 hover:text-purple-bright flex items-center gap-1 uppercase"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Refresh</span>
          </button>
        </div>

        {!user ? (
          <div className="text-center py-4 text-xs text-void-400">
            Please sign in to view your submitted support tickets.
          </div>
        ) : loadingTickets ? (
          <div className="text-center py-6 text-xs text-void-400 font-display animate-pulse">
            Loading your support history...
          </div>
        ) : tickets.length === 0 ? (
          <div className="text-center py-6 text-xs text-void-400 font-sans space-y-2">
            <ShieldCheck className="w-8 h-8 text-void-600 mx-auto" />
            <p>You have not submitted any support requests yet.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {tickets.map((ticket) => {
              const statusColors = {
                OPEN: 'bg-status-gold/15 text-status-gold border-status-gold/30',
                IN_REVIEW: 'bg-purple-brand/20 text-purple-bright border-purple-brand/40',
                RESOLVED: 'bg-status-success/15 text-status-success border-status-success/30',
                CLOSED: 'bg-void-750 text-void-300 border-void-650',
              };

              return (
                <div
                  key={ticket.id}
                  className="p-3 rounded-xl bg-void-900 border border-void-750 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display font-mono font-bold text-xs text-void-100">
                      {ticket.ticketId}
                    </span>
                    <span
                      className={`text-[9px] font-display font-bold uppercase px-2 py-0.5 rounded border ${
                        statusColors[ticket.status] || statusColors.OPEN
                      }`}
                    >
                      {ticket.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-void-400 font-display">
                    <span className="uppercase font-bold text-purple-bright">
                      {ticket.category.replace('_', ' ')}
                    </span>
                    <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                  </div>

                  <p className="text-xs text-void-300 font-sans line-clamp-2">
                    {ticket.description}
                  </p>

                  {(ticket.matchId || ticket.tournamentId) && (
                    <div className="text-[10px] font-mono text-void-400 pt-1 flex items-center gap-2">
                      {ticket.matchId && <span>Match: {ticket.matchId}</span>}
                      {ticket.tournamentId && <span>Tournament: {ticket.tournamentId}</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
