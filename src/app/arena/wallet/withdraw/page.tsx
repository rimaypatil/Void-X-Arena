'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  RefreshCw,
  Wallet,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

interface WithdrawalItem {
  id: string;
  accountHolderName: string;
  upiId: string;
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminFeedback: string | null;
  processedAt: string | null;
  createdAt: string;
}

export default function WithdrawPage() {
  const { user, accessToken, isLoading, authFetch, syncWalletBalance } = useAuth();

  const [winningBalance, setWinningBalance] = useState<number>(user?.wallet?.winningBalance ?? 0);
  const [requests, setRequests] = useState<WithdrawalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [accountHolderName, setAccountHolderName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [amountInput, setAmountInput] = useState('');

  useEffect(() => {
    if (user) {
      setAccountHolderName((prev) => prev || user.fullName || user.username || '');
    }
  }, [user]);

  const fetchWithdrawals = useCallback(async () => {
    if (isLoading) return;
    if (!accessToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await authFetch<{
        success: boolean;
        data?: {
          wallet?: {
            balance: number;
            winningBalance: number;
            depositBalance: number;
            bonusBalance: number;
          };
          requests?: WithdrawalItem[];
        };
      }>('/api/v1/wallet/withdraw', { method: 'GET' }, 10000);

      if (res.ok && res.data?.success && res.data.data) {
        if (res.data.data.wallet) {
          setWinningBalance(res.data.data.wallet.winningBalance);
          syncWalletBalance(res.data.data.wallet);
        }
        if (Array.isArray(res.data.data.requests)) {
          setRequests(res.data.data.requests);
        }
      }
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  }, [isLoading, accessToken, authFetch, syncWalletBalance]);

  useEffect(() => {
    fetchWithdrawals();
  }, [fetchWithdrawals]);

  const parsedAmount = Number(amountInput);
  const isAmountValid =
    Number.isFinite(parsedAmount) && parsedAmount >= 10 && parsedAmount <= winningBalance;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!accountHolderName.trim()) {
      setError('Account holder name is required.');
      return;
    }
    if (!/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(upiId.trim())) {
      setError('Please enter a valid UPI ID.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount < 10) {
      setError('Minimum withdrawal amount is ₹10.');
      return;
    }
    if (parsedAmount > winningBalance) {
      setError('Amount exceeds your available Winning Cash balance.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch<{
        success: boolean;
        data?: {
          wallet?: {
            balance: number;
            winningBalance: number;
            depositBalance: number;
            bonusBalance: number;
          };
        };
        error?: { message?: string };
      }>(
        '/api/v1/wallet/withdraw',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accountHolderName: accountHolderName.trim(),
            upiId: upiId.trim(),
            amount: parsedAmount,
          }),
        },
        10000
      );

      if (res.ok && res.data?.success) {
        if (res.data.data?.wallet) {
          setWinningBalance(res.data.data.wallet.winningBalance);
          syncWalletBalance(res.data.data.wallet);
        }
        setSuccessMsg(
          `Withdrawal request for ₹${parsedAmount.toFixed(2)} to ${upiId.trim()} submitted!`
        );
        setAmountInput('');
        await fetchWithdrawals();
      } else {
        setError(res.error || res.data?.error?.message || 'Withdrawal request failed.');
      }
    } catch (err: any) {
      setError(err?.message || 'Network error submitting withdrawal.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isLoading && !user) {
    return (
      <div className="p-8 rounded-2xl bg-void-850 border border-void-700 text-center max-w-md mx-auto">
        <Wallet className="w-10 h-10 text-purple-bright mx-auto mb-3" />
        <h2 className="font-display font-black text-base text-white uppercase">
          Sign In Required
        </h2>
        <p className="text-xs text-void-300 mt-1 mb-4">
          Sign in to withdraw your verified Winning Cash via UPI.
        </p>
        <Button asAnchor href="/arena/auth/login?redirect=/arena/wallet/withdraw" variant="primary" size="md" className="w-full">
          Sign In
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5 pb-16 px-3.5 sm:px-0">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Link
          href="/arena/wallet"
          className="inline-flex items-center gap-1.5 text-xs font-display font-bold text-void-300 hover:text-white px-2.5 py-1.5 rounded-lg bg-void-850 border border-void-750"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-purple-bright" />
          <span>Back to Wallet</span>
        </Link>

        <button
          type="button"
          onClick={fetchWithdrawals}
          className="p-2 rounded-lg bg-void-850 border border-void-750 text-void-300 hover:text-white cursor-pointer"
          aria-label="Refresh withdrawals"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Withdrawable Balance Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-void-800 via-void-850 to-void-900 border border-status-success/40 shadow-card-dark flex items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-display font-bold uppercase tracking-wider text-void-400 block">
            Withdrawable Winning Cash
          </span>
          <p className="text-2xl sm:text-3xl font-display font-black text-status-success font-mono mt-0.5">
            ₹{winningBalance.toFixed(2)}
          </p>
          <span className="text-[10px] text-void-400 block mt-0.5">
            Only Winning Cash can be withdrawn via UPI (Min ₹10)
          </span>
        </div>
        <ArrowUpRight className="w-8 h-8 text-status-success/60 shrink-0" />
      </div>

      {/* Withdrawal Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 sm:p-5 rounded-2xl bg-void-850 border border-void-750 space-y-4 shadow-card-dark"
      >
        <h1 className="font-display font-black text-sm uppercase tracking-wider text-white border-b border-void-800 pb-2.5">
          Request UPI Payout
        </h1>

        {error && (
          <div className="p-3 rounded-xl bg-status-danger/10 border border-status-danger/40 flex items-center gap-2 text-xs text-status-danger">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-xl bg-status-success/10 border border-status-success/40 flex items-center gap-2 text-xs text-status-success">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-[10px] font-display font-bold uppercase text-void-300 mb-1">
              Username / Account Holder Name *
            </label>
            <input
              type="text"
              required
              value={accountHolderName}
              onChange={(e) => setAccountHolderName(e.target.value)}
              className="w-full bg-void-950 border border-void-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-purple-brand"
            />
          </div>

          <div>
            <label className="block text-[10px] font-display font-bold uppercase text-void-300 mb-1">
              UPI ID *
            </label>
            <input
              type="text"
              required
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              className="w-full bg-void-950 border border-void-700 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-purple-brand"
            />
            <span className="text-[10px] text-void-400 block mt-1">
              Helper: enter your active UPI handle (e.g. player@okaxis or 9876543210@ybl)
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[10px] font-display font-bold uppercase text-void-300">
                Withdrawal Amount (₹) *
              </label>
              <div className="flex items-center gap-1.5">
                {[100, 500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={winningBalance < preset}
                    onClick={() => setAmountInput(String(preset))}
                    className="px-2 py-0.5 rounded bg-void-800 border border-void-700 text-[10px] font-mono font-bold text-void-200 hover:border-purple-brand cursor-pointer disabled:opacity-40"
                  >
                    ₹{preset}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={winningBalance < 10}
                  onClick={() => setAmountInput(String(Math.floor(winningBalance)))}
                  className="px-2 py-0.5 rounded bg-purple-brand/20 border border-purple-brand/40 text-[10px] font-mono font-bold text-purple-bright cursor-pointer disabled:opacity-40"
                >
                  MAX
                </button>
              </div>
            </div>
            <input
              type="number"
              required
              min={10}
              step="0.01"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="w-full bg-void-950 border border-void-700 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-purple-brand"
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          disabled={!isAmountValid || submitting}
          className="w-full text-xs font-black uppercase shadow-purple-sm"
        >
          Submit Withdrawal Request
        </Button>
      </form>

      {/* Recent Withdrawal Requests */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-display font-black uppercase tracking-wider text-void-100">
          Recent Withdrawal Requests ({requests.length})
        </h2>

        {requests.length === 0 ? (
          <div className="p-6 rounded-xl bg-void-850 border border-void-750 text-center text-xs text-void-400">
            No withdrawal requests submitted yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {requests.map((req) => (
              <div
                key={req.id}
                className="p-3.5 rounded-xl bg-void-850 border border-void-750 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-xs text-white block truncate">
                      {req.upiId}
                    </span>
                    <span className="text-[10px] text-void-400 block">
                      {req.accountHolderName} • {new Date(req.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-mono font-black text-sm text-white block">
                      ₹{req.amount.toFixed(2)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-display font-black uppercase ${
                        req.status === 'APPROVED'
                          ? 'bg-status-success/15 text-status-success border border-status-success/40'
                          : req.status === 'REJECTED'
                          ? 'bg-status-danger/15 text-status-danger border border-status-danger/40'
                          : 'bg-status-warning/15 text-status-warning border border-status-warning/40'
                      }`}
                    >
                      {req.status === 'APPROVED' && <CheckCircle2 className="w-2.5 h-2.5" />}
                      {req.status === 'REJECTED' && <XCircle className="w-2.5 h-2.5" />}
                      {req.status === 'PENDING' && <Clock className="w-2.5 h-2.5" />}
                      <span>{req.status}</span>
                    </span>
                  </div>
                </div>

                {req.adminFeedback && (
                  <div
                    className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 ${
                      req.status === 'REJECTED'
                        ? 'bg-status-danger/10 border-status-danger/30 text-status-danger'
                        : 'bg-status-success/10 border-status-success/30 text-status-success'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-display font-bold uppercase text-[9px] block">
                        Admin Feedback
                      </span>
                      <span className="text-void-100">{req.adminFeedback}</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

