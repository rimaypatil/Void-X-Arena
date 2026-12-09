'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  RefreshCw,
  Search,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

interface AdminWithdrawalItem {
  id: string;
  accountHolderName: string;
  upiId: string;
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminFeedback: string | null;
  processedAt: string | null;
  createdAt: string;
  user: {
    id: string;
    username: string;
    email: string;
    phone: string | null;
    walletBalance: number;
    winningBalance: number;
  };
}

export default function AdminWithdrawalsPage() {
  const { accessToken } = useAuth();
  const [requests, setRequests] = useState<AdminWithdrawalItem[]>([]);
  const [summary, setSummary] = useState({
    pendingCount: 0,
    pendingAmount: 0,
    approvedCount: 0,
    approvedAmount: 0,
    rejectedCount: 0,
    rejectedAmount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('PENDING');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectFeedback, setRejectFeedback] = useState('');
  const [approveNotes, setApproveNotes] = useState<Record<string, string>>({});

  const fetchWithdrawals = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/admin/withdrawals', {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      const json = await res.json();
      if (json.success && json.data) {
        setRequests(json.data.requests || []);
        if (json.data.summary) setSummary(json.data.summary);
      } else {
        setError(json.error?.message || 'Failed to load withdrawal requests.');
      }
    } catch {
      setError('Network error loading withdrawal requests.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchWithdrawals();
  }, [fetchWithdrawals]);

  const handleDecision = async (
    requestId: string,
    action: 'APPROVE' | 'REJECT',
    feedback?: string
  ) => {
    if (!accessToken) return;
    if (action === 'REJECT' && !(feedback || '').trim()) {
      setError('Please enter rejection feedback before refunding.');
      return;
    }

    setProcessingId(requestId);
    setError(null);
    try {
      const res = await fetch(`/api/v1/admin/withdrawals/${requestId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ action, feedback }),
      });
      const json = await res.json();
      if (json.success) {
        setRejectingId(null);
        setRejectFeedback('');
        await fetchWithdrawals();
      } else {
        setError(json.error?.message || 'Action failed.');
      }
    } catch {
      setError('Network error processing withdrawal.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCopyUpi = (id: string, upi: string) => {
    navigator.clipboard.writeText(upi);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const q = searchQuery.trim().toLowerCase();
  const filtered = requests.filter((r) => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    if (
      q &&
      !r.user.username.toLowerCase().includes(q) &&
      !r.user.email.toLowerCase().includes(q) &&
      !r.upiId.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-purple-bright font-bold">
            UPI Payout Queue
          </span>
          <h1 className="text-xl sm:text-2xl font-display font-black text-white uppercase tracking-tight">
            Withdrawal Requests
          </h1>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={fetchWithdrawals}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
        >
          Refresh
        </Button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-void-900 border border-status-warning/40">
          <span className="text-[10px] font-display font-bold uppercase text-status-warning block">
            Pending Payouts ({summary.pendingCount})
          </span>
          <span className="text-xl font-mono font-black text-white">
            ₹{summary.pendingAmount.toFixed(2)}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-void-900 border border-status-success/40">
          <span className="text-[10px] font-display font-bold uppercase text-status-success block">
            Approved / Paid ({summary.approvedCount})
          </span>
          <span className="text-xl font-mono font-black text-white">
            ₹{summary.approvedAmount.toFixed(2)}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-void-900 border border-status-danger/40">
          <span className="text-[10px] font-display font-bold uppercase text-status-danger block">
            Rejected & Refunded ({summary.rejectedCount})
          </span>
          <span className="text-xl font-mono font-black text-white">
            ₹{summary.rejectedAmount.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="p-4 rounded-2xl bg-void-900 border border-void-750 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-display font-bold uppercase cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-purple-brand text-white'
                  : 'bg-void-800 text-void-300 border border-void-700'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-64">
          <label className="block text-[9px] font-display font-bold uppercase text-void-400 mb-1">
            Search Username, Email or UPI ID
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-void-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-void-950 border border-void-700 rounded-lg py-1.5 pl-8 pr-3 text-xs text-white focus:outline-none focus:border-purple-brand"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-status-danger/10 border border-status-danger/40 flex items-center gap-2 text-xs text-status-danger">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Requests List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="p-10 rounded-2xl bg-void-900 border border-void-750 text-center text-xs text-void-400">
            No withdrawal requests match the selected filter.
          </div>
        ) : (
          filtered.map((req) => (
            <div
              key={req.id}
              className="p-4 sm:p-5 rounded-2xl bg-void-900 border border-void-750 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display font-black text-sm text-white">
                      @{req.user.username}
                    </span>
                    <span className="text-[11px] text-void-400">{req.user.email}</span>
                    {req.user.phone && (
                      <span className="text-[11px] font-mono text-void-400">
                        • {req.user.phone}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="text-void-300">
                      Holder: <strong className="text-white">{req.accountHolderName}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyUpi(req.id, req.upiId)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-void-850 border border-purple-brand/40 text-purple-bright font-mono text-xs font-bold cursor-pointer"
                    >
                      <span>{req.upiId}</span>
                      {copiedId === req.id ? (
                        <Check className="w-3 h-3 text-status-success" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                  <span className="text-[10px] font-mono text-void-500 block">
                    Requested: {new Date(req.createdAt).toLocaleString('en-IN')} • Current Wallet: ₹
                    {req.user.walletBalance.toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center gap-3 sm:text-right">
                  <div>
                    <span className="text-xl font-mono font-black text-white block">
                      ₹{req.amount.toFixed(2)}
                    </span>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-display font-black uppercase ${
                        req.status === 'APPROVED'
                          ? 'bg-status-success/15 text-status-success border border-status-success/40'
                          : req.status === 'REJECTED'
                          ? 'bg-status-danger/15 text-status-danger border border-status-danger/40'
                          : 'bg-status-warning/15 text-status-warning border border-status-warning/40'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                </div>
              </div>

              {req.adminFeedback && req.status !== 'PENDING' && (
                <div className="p-2.5 rounded-xl bg-void-950 border border-void-800 text-xs text-void-200">
                  <strong className="text-void-400 uppercase text-[10px] mr-1.5">
                    Admin Feedback:
                  </strong>
                  {req.adminFeedback}
                </div>
              )}

              {req.status === 'PENDING' && (
                <div className="pt-3 border-t border-void-800 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                    <div className="flex-1">
                      <label className="block text-[9px] font-display font-bold uppercase text-void-400 mb-1">
                        Optional UTR / Payout Reference Note
                      </label>
                      <input
                        type="text"
                        value={approveNotes[req.id] || ''}
                        onChange={(e) =>
                          setApproveNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        className="w-full bg-void-950 border border-void-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-status-success"
                      />
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        loading={processingId === req.id}
                        icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        onClick={() => handleDecision(req.id, 'APPROVE', approveNotes[req.id])}
                        className="text-xs font-black uppercase"
                      >
                        Mark Paid / Approve
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={processingId === req.id}
                        icon={<XCircle className="w-3.5 h-3.5 text-status-danger" />}
                        onClick={() => {
                          setRejectingId(rejectingId === req.id ? null : req.id);
                          setRejectFeedback('');
                        }}
                        className="text-xs font-black uppercase text-status-danger border-status-danger/40"
                      >
                        Reject & Refund
                      </Button>
                    </div>
                  </div>

                  {rejectingId === req.id && (
                    <div className="p-3 rounded-xl bg-status-danger/10 border border-status-danger/30 space-y-2">
                      <label className="block text-[10px] font-display font-bold uppercase text-status-danger">
                        Rejection Feedback (Required — Sent to User & Credited Back)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={rejectFeedback}
                          onChange={(e) => setRejectFeedback(e.target.value)}
                          className="flex-1 bg-void-950 border border-status-danger/40 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-status-danger"
                        />
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          loading={processingId === req.id}
                          onClick={() => handleDecision(req.id, 'REJECT', rejectFeedback)}
                          className="bg-status-danger hover:bg-status-danger/90 text-white text-xs font-black uppercase"
                        >
                          Confirm Reject & Refund ₹{req.amount.toFixed(0)}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

