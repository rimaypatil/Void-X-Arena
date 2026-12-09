'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  HelpCircle,
  Search,
  Filter,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  User as UserIcon,
  Gamepad2,
  Mail,
  ShieldAlert,
  Save,
  X,
  ChevronRight,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getApiUrl } from '@/lib/api/config';
import { Button } from '@/components/ui/Button';

interface AdminSupportTicket {
  id: string;
  ticketId: string;
  category: string;
  description: string;
  matchId: string | null;
  tournamentId: string | null;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED';
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  player: {
    id: string;
    email: string;
    username: string;
    fullName: string | null;
    avatarId: string;
    gameUid: string | null;
    gameName: string | null;
  };
}

export default function AdminSupportPage() {
  const { accessToken } = useAuth();

  const [tickets, setTickets] = useState<AdminSupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Selected Ticket Modal State
  const [selectedTicket, setSelectedTicket] = useState<AdminSupportTicket | null>(null);
  const [editStatus, setEditStatus] = useState<'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'CLOSED'>('OPEN');
  const [editNotes, setEditNotes] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const fetchTickets = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);

    try {
      const queryParams = new URLSearchParams();
      if (searchQuery.trim()) queryParams.set('q', searchQuery.trim());
      if (statusFilter !== 'ALL') queryParams.set('status', statusFilter);
      if (categoryFilter !== 'ALL') queryParams.set('category', categoryFilter);

      const res = await fetch(getApiUrl(`/api/v1/admin/support/tickets?${queryParams.toString()}`), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const json = await res.json();
      if (json.success && json.data?.tickets) {
        setTickets(json.data.tickets);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  }, [accessToken, searchQuery, statusFilter, categoryFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTickets();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchTickets]);

  const handleInspectTicket = (ticket: AdminSupportTicket) => {
    setSelectedTicket(ticket);
    setEditStatus(ticket.status);
    setEditNotes(ticket.adminNotes || '');
    setUpdateSuccess(null);
    setUpdateError(null);
  };

  const handleUpdateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !accessToken) return;

    setIsUpdating(true);
    setUpdateSuccess(null);
    setUpdateError(null);

    try {
      const res = await fetch(getApiUrl(`/api/v1/admin/support/tickets/${selectedTicket.id}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          status: editStatus,
          adminNotes: editNotes.trim(),
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setUpdateSuccess('Support ticket updated successfully!');
        fetchTickets();
        setTimeout(() => {
          setSelectedTicket(null);
        }, 1200);
      } else {
        setUpdateError(json?.error?.message || 'Failed to update ticket status.');
      }
    } catch (err: any) {
      setUpdateError(err.message || 'Server error updating support ticket.');
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'OPEN':
        return 'bg-status-gold/15 text-status-gold border-status-gold/30';
      case 'IN_REVIEW':
        return 'bg-purple-brand/20 text-purple-bright border-purple-brand/40';
      case 'RESOLVED':
        return 'bg-status-success/15 text-status-success border-status-success/30';
      case 'CLOSED':
        return 'bg-void-750 text-void-300 border-void-650';
      default:
        return 'bg-void-800 text-void-300 border-void-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-void-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-purple-bright" />
            <h1 className="font-display font-black text-xl text-void-100 uppercase tracking-tight">
              Support & Tickets Operations
            </h1>
          </div>
          <p className="text-xs text-void-300 font-sans mt-1">
            Authoritative Control Plane for reviewing contender support issues, Room ID claims, and payment queries.
          </p>
        </div>

        <button
          onClick={() => fetchTickets()}
          className="px-3.5 py-2 rounded-xl bg-void-850 hover:bg-void-800 border border-void-750 text-xs font-display font-bold uppercase tracking-wider text-void-200 flex items-center gap-2 self-start md:self-auto transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5 text-purple-bright" />
          <span>Refresh Tickets</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-2xl bg-void-900 border border-void-750 space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-void-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-void-950 border border-void-750 rounded-xl pl-10 pr-3.5 py-2 text-xs text-void-100 placeholder:text-void-500 font-sans focus:outline-none focus:border-purple-brand"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <Filter className="w-4 h-4 text-void-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-void-950 border border-void-750 rounded-xl px-3 py-2 text-xs text-void-100 font-display font-bold uppercase focus:outline-none focus:border-purple-brand"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">OPEN</option>
              <option value="IN_REVIEW">IN REVIEW</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="CLOSED">CLOSED</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-void-950 border border-void-750 rounded-xl px-3 py-2 text-xs text-void-100 font-display font-bold uppercase focus:outline-none focus:border-purple-brand"
            >
              <option value="ALL">All Categories</option>
              <option value="ROOM_ID">Room ID / Access</option>
              <option value="MATCH_ISSUE">Match Issue</option>
              <option value="PAYMENT_ISSUE">Payment Issue</option>
              <option value="WALLET_ISSUE">Wallet / Withdrawal</option>
              <option value="TOURNAMENT_ISSUE">Tournament Issue</option>
              <option value="ACCOUNT_ISSUE">Account Issue</option>
              <option value="TECHNICAL_PROBLEM">Technical Problem</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tickets List Table */}
      <div className="rounded-2xl bg-void-900 border border-void-750 overflow-hidden shadow-card-dark">
        {loading ? (
          <div className="p-8 text-center text-xs text-void-400 font-display uppercase tracking-wider animate-pulse">
            Querying authoritative support tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center text-xs text-void-400 font-sans space-y-2">
            <HelpCircle className="w-10 h-10 text-void-600 mx-auto" />
            <p>No support requests found matching your query criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-void-800 bg-void-850/80 text-[10px] font-display font-black uppercase text-void-400 tracking-wider">
                  <th className="p-3.5">Ticket ID</th>
                  <th className="p-3.5">Contender / Player</th>
                  <th className="p-3.5">Free Fire UID & IGN</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Match / Tourney</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Submitted</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-void-800/60 text-xs font-sans">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-void-850/50 transition-colors">
                    <td className="p-3.5 font-mono font-bold text-void-100 whitespace-nowrap">
                      {t.ticketId}
                    </td>

                    <td className="p-3.5">
                      <div className="font-display font-bold text-void-100">{t.player.username}</div>
                      <div className="text-[11px] text-void-400 font-sans">{t.player.email}</div>
                    </td>

                    <td className="p-3.5">
                      <div className="font-display font-bold text-purple-bright">
                        {t.player.gameName || 'Not Set'}
                      </div>
                      <div className="text-[11px] font-mono text-void-400">
                        {t.player.gameUid || 'No UID'}
                      </div>
                    </td>

                    <td className="p-3.5">
                      <span className="font-display font-bold text-[10px] uppercase text-void-200 px-2 py-0.5 rounded bg-void-800 border border-void-700">
                        {t.category.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="p-3.5 font-mono text-[11px] text-void-300">
                      {t.matchId ? <div>M: {t.matchId}</div> : null}
                      {t.tournamentId ? <div>T: {t.tournamentId}</div> : null}
                      {!t.matchId && !t.tournamentId ? <span className="text-void-500">—</span> : null}
                    </td>

                    <td className="p-3.5 whitespace-nowrap">
                      <span
                        className={`text-[9px] font-display font-bold uppercase px-2 py-0.5 rounded border ${getStatusBadgeClass(
                          t.status
                        )}`}
                      >
                        {t.status.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="p-3.5 text-void-400 text-[11px] whitespace-nowrap">
                      {new Date(t.createdAt).toLocaleString()}
                    </td>

                    <td className="p-3.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleInspectTicket(t)}
                        className="px-3 py-1.5 rounded-xl bg-purple-brand/20 hover:bg-purple-brand/40 border border-purple-brand/40 text-purple-bright text-xs font-display font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-1"
                      >
                        <span>Manage</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspect Ticket & Manage Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full p-6 rounded-2xl bg-void-900 border border-void-700 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-void-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-black text-base text-void-100 uppercase">
                    TICKET {selectedTicket.ticketId}
                  </h3>
                  <span
                    className={`text-[9px] font-display font-bold uppercase px-2 py-0.5 rounded border ${getStatusBadgeClass(
                      selectedTicket.status
                    )}`}
                  >
                    {selectedTicket.status.replace('_', ' ')}
                  </span>
                </div>
                <span className="text-[10px] text-void-400 font-mono">
                  Submitted on {new Date(selectedTicket.createdAt).toLocaleString()}
                </span>
              </div>

              <button
                onClick={() => setSelectedTicket(null)}
                className="p-1.5 rounded-lg bg-void-800 text-void-400 hover:text-void-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Alert Messages */}
            {updateError && (
              <div className="p-3 rounded-xl bg-status-error/15 border border-status-error/40 text-xs text-status-error flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{updateError}</span>
              </div>
            )}

            {updateSuccess && (
              <div className="p-3 rounded-xl bg-status-success/15 border border-status-success/40 text-xs text-status-success font-display font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{updateSuccess}</span>
              </div>
            )}

            {/* Contender Real Identity Card */}
            <div className="p-3.5 rounded-xl bg-void-850 border border-void-750 space-y-2 text-xs">
              <span className="text-[9px] font-display font-bold uppercase text-purple-bright block tracking-wider">
                CONTENDER REAL DATABASE RECORD
              </span>

              <div className="grid grid-cols-2 gap-2 font-sans">
                <div>
                  <span className="text-void-400 block text-[10px] font-display uppercase">Username</span>
                  <span className="font-display font-bold text-void-100">{selectedTicket.player.username}</span>
                </div>

                <div>
                  <span className="text-void-400 block text-[10px] font-display uppercase">Email</span>
                  <span className="text-void-200">{selectedTicket.player.email}</span>
                </div>

                <div>
                  <span className="text-void-400 block text-[10px] font-display uppercase">Free Fire IGN</span>
                  <span className="font-display font-bold text-purple-bright">
                    {selectedTicket.player.gameName || 'Not Set'}
                  </span>
                </div>

                <div>
                  <span className="text-void-400 block text-[10px] font-display uppercase">Free Fire UID</span>
                  <span className="font-mono text-void-100">{selectedTicket.player.gameUid || 'No UID'}</span>
                </div>
              </div>
            </div>

            {/* Category & References */}
            <div className="p-3.5 rounded-xl bg-void-850 border border-void-750 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-display uppercase text-void-400">Issue Category</span>
                <span className="font-display font-bold text-void-100 uppercase">
                  {selectedTicket.category.replace('_', ' ')}
                </span>
              </div>

              {(selectedTicket.matchId || selectedTicket.tournamentId) && (
                <div className="pt-1.5 border-t border-void-800 flex items-center justify-between font-mono text-[11px] text-purple-bright">
                  {selectedTicket.matchId && <span>Match ID: {selectedTicket.matchId}</span>}
                  {selectedTicket.tournamentId && <span>Tournament ID: {selectedTicket.tournamentId}</span>}
                </div>
              )}
            </div>

            {/* Player Submitted Description */}
            <div className="p-3.5 rounded-xl bg-void-950 border border-void-750 space-y-1">
              <span className="text-[10px] font-display font-bold uppercase text-void-400 block">
                PLAYER DESCRIPTION
              </span>
              <p className="text-xs text-void-200 font-sans leading-relaxed whitespace-pre-wrap">
                {selectedTicket.description}
              </p>
            </div>

            {/* Admin Management Form */}
            <form onSubmit={handleUpdateTicket} className="space-y-4 pt-2 border-t border-void-800">
              <div>
                <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                  UPDATE TICKET STATUS
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as any)}
                  className="w-full bg-void-950 border border-void-750 rounded-xl px-3.5 py-2 text-xs text-void-100 font-display font-bold uppercase focus:outline-none focus:border-purple-brand"
                >
                  <option value="OPEN">OPEN (Awaiting Action)</option>
                  <option value="IN_REVIEW">IN REVIEW (Under Investigation)</option>
                  <option value="RESOLVED">RESOLVED (Issue Solved)</option>
                  <option value="CLOSED">CLOSED (Case Closed)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                  INTERNAL ADMIN NOTES (Private Management Log)
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full bg-void-950 border border-void-750 rounded-xl px-3.5 py-2 text-xs text-void-100 font-sans focus:outline-none focus:border-purple-brand resize-none"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="flex-1 py-2.5 bg-void-800 hover:bg-void-750 text-void-300 rounded-xl text-xs font-display font-bold uppercase"
                >
                  Cancel
                </button>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isUpdating}
                  icon={<Save className="w-4 h-4" />}
                  className="flex-1 uppercase text-xs"
                >
                  {isUpdating ? 'Saving...' : 'Save Ticket Status'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
