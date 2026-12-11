'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { getApiUrl } from '@/lib/api/config';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Wallet,
  ArrowDownRight,
  ArrowUpRight,
  ShieldCheck,
  History,
  AlertCircle,
  RefreshCw,
  Trophy,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

interface WalletData {
  balance: number;
  winningBalance: number;
  depositBalance: number;
  bonusBalance: number;
  currency: string;
}

interface WalletTransactionItem {
  id: string;
  type: 'DEPOSIT' | 'TOURNAMENT_ENTRY' | 'PRIZE_WIN' | 'REFUND' | 'WITHDRAWAL' | 'ADJUSTMENT';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  referenceType: string;
  referenceId: string | null;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  description: string;
  createdAt: string;
}

function ArenaWalletContent() {
  const { user, accessToken, isLoading, authFetch, syncWalletBalance } = useAuth();
  const searchParams = useSearchParams();
  const reason = searchParams.get('reason');
  const requiredAmount = Number(searchParams.get('required') || 0);
  const shortfallAmount = Number(searchParams.get('shortfall') || 0);
  const redirectTarget = searchParams.get('redirect') || '/arena/wallet';
  const suggestedTopup = Math.max(10, Math.ceil(shortfallAmount > 0 ? shortfallAmount : requiredAmount > 0 ? requiredAmount : 10));

  const [activeTab, setActiveTab] = useState<'ALL' | 'ENTRIES' | 'WINNINGS' | 'REFUNDS'>('ALL');
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<WalletTransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWalletData = async () => {
    if (isLoading) return;
    if (!accessToken) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [walletRes, txnRes] = await Promise.all([
        authFetch<{ success: boolean; data?: WalletData }>('/api/v1/wallet', { method: 'GET' }),
        authFetch<{ success: boolean; data?: { transactions?: WalletTransactionItem[] } }>(
          `/api/v1/wallet/transactions?filter=${activeTab}`,
          { method: 'GET' }
        ),
      ]);

      if (walletRes.ok && walletRes.data?.success && walletRes.data.data) {
        setWallet(walletRes.data.data);
        syncWalletBalance(walletRes.data.data);
      }
      if (txnRes.ok && txnRes.data?.success && Array.isArray(txnRes.data.data?.transactions)) {
        setTransactions(txnRes.data.data.transactions);
      }
    } catch {
      setError('Failed to connect to wallet ledger.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoading) {
      fetchWalletData();
    }
  }, [isLoading, accessToken, activeTab]);

  if (!user) {
    return (
      <div className="p-8 sm:p-12 rounded-2xl bg-void-850 border border-void-700 text-center my-auto max-w-md mx-auto w-full">
        <Wallet className="w-12 h-12 text-purple-bright mx-auto mb-3 opacity-80" />
        <h3 className="font-display font-black text-base sm:text-lg text-void-100 uppercase tracking-tight">
          Sign In to Access Contender Wallet
        </h3>
        <p className="text-xs text-void-300 mt-1.5 mb-5 max-w-xs mx-auto leading-relaxed">
          Manage your tournament balances, track instant UPI deposits, and claim verified prize pool withdrawals.
        </p>
        <Button asAnchor href="/arena/auth/login" variant="primary" size="md" className="w-full">
          Sign In to Wallet
        </Button>
      </div>
    );
  }

  const balance = wallet?.balance ?? 0;
  const winnings = wallet?.winningBalance ?? 0;
  const deposits = wallet?.depositBalance ?? 0;
  const bonus = wallet?.bonusBalance ?? 0;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {reason === 'insufficient_balance' && (
        <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-status-danger/15 via-void-850 to-void-900 border border-status-danger/50 shadow-card-dark flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-status-danger shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <h3 className="font-display font-black text-xs sm:text-sm text-white uppercase">
                Insufficient Wallet Balance
              </h3>
              <p className="text-xs text-void-200 leading-relaxed">
                Please add money ({shortfallAmount > 0 ? `₹${shortfallAmount.toFixed(0)} more needed` : 'top up wallet'}) to join this tournament.
              </p>
            </div>
          </div>

          <Link
            href={`/arena/payments/checkout?amount=${suggestedTopup}&redirect=${encodeURIComponent(redirectTarget)}`}
            className="shrink-0"
          >
            <Button variant="primary" size="md" className="w-full sm:w-auto text-xs font-black uppercase shadow-purple-sm">
              Add Money (₹{suggestedTopup})
            </Button>
          </Link>
        </div>
      )}

      {/* Wallet Balance Hero Card */}
      <div className="rounded-2xl p-4 sm:p-6 bg-gradient-to-br from-void-800 via-void-850 to-void-900 border border-purple-brand/50 shadow-purple-sm">
        <div className="md:grid md:grid-cols-12 md:gap-6 md:items-center">
          {/* Left side: Main balance & action buttons */}
          <div className="md:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-xs font-display font-bold uppercase tracking-wider text-void-400">
                Total Spendable Contender Balance
              </span>
              <div className="flex items-center gap-1 text-[9px] font-display font-bold text-status-success bg-status-success/15 px-2 py-0.5 rounded-full border border-status-success/30">
                <ShieldCheck className="w-3 h-3" />
                <span>LEDGER SECURED</span>
              </div>
            </div>

            <p className="text-2xl sm:text-4xl font-display font-black text-purple-highlight break-words">
              ₹{balance.toFixed(2)}
            </p>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button
                asAnchor
                href="/arena/payments/checkout"
                variant="primary"
                size="md"
                icon={<ArrowDownRight className="w-4 h-4" />}
                className="w-full text-xs sm:text-sm font-bold shadow-purple-sm"
              >
                Add Funds (UPI)
              </Button>

              <Button
                asAnchor
                href="/arena/wallet/withdraw"
                variant="secondary"
                size="md"
                icon={<ArrowUpRight className="w-4 h-4" />}
                className="w-full text-xs sm:text-sm font-bold"
              >
                Withdraw Cash
              </Button>
            </div>
          </div>

          {/* Right side: Sub-Balances Breakdown */}
          <div className="md:col-span-5 grid grid-cols-2 md:grid-cols-1 gap-2.5 mt-4 md:mt-0 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-void-750 md:pl-6 text-xs">
            <div className="p-3 rounded-xl bg-void-900/80 border border-void-700/60">
              <span className="text-[9px] sm:text-[10px] font-display font-bold uppercase text-void-400 block">
                Winning Cash
              </span>
              <p className="font-display font-black text-base sm:text-lg text-status-success mt-0.5 font-mono">
                ₹{winnings.toFixed(2)}
              </p>
              <span className="text-[8px] sm:text-[9px] text-void-400">Withdrawable via UPI</span>
            </div>

            <div className="p-3 rounded-xl bg-void-900/80 border border-void-700/60">
              <span className="text-[9px] sm:text-[10px] font-display font-bold uppercase text-void-400 block">
                Deposit Cash
              </span>
              <p className="font-display font-black text-base sm:text-lg text-void-100 mt-0.5 font-mono">
                ₹{deposits.toFixed(2)}
              </p>
              <span className="text-[8px] sm:text-[9px] text-void-400">Match entry fees only</span>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction History Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-display font-black uppercase tracking-wider text-void-100 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-purple-bright" />
            <span>Authoritative Ledger</span>
          </h3>
          <button
            onClick={fetchWalletData}
            className="text-[10px] text-void-400 hover:text-white flex items-center gap-1"
          >
            <RefreshCw className={`w-2.5 h-2.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync</span>
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 pb-1 overflow-x-auto no-scrollbar">
          {(['ALL', 'ENTRIES', 'WINNINGS', 'REFUNDS'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-2.5 py-1 rounded-md text-[10px] font-display font-bold uppercase tracking-wider transition-all whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-purple-brand text-white shadow-purple-sm'
                  : 'bg-void-800 text-void-300 border border-void-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Loading Skeleton */}
        {loading && transactions.length === 0 && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-3 rounded-xl bg-void-850 border border-void-750 animate-pulse h-16" />
            ))}
          </div>
        )}

        {/* Empty Transactions */}
        {!loading && transactions.length === 0 && (
          <div className="p-6 rounded-xl bg-void-850 border border-void-750 text-center">
            <History className="w-8 h-8 text-void-500 mx-auto mb-2 opacity-50" />
            <p className="text-xs font-display font-bold uppercase text-void-300">
              No ledger entries in this category
            </p>
            <span className="text-[10px] text-void-500 mt-0.5 block">
              Every tournament entry, prize win, and gateway refund creates an auditable record here.
            </span>
          </div>
        )}

        {/* Ledger Transaction List */}
        <div className="space-y-2">
          {transactions.map((txn) => {
            const isCredit = txn.type === 'DEPOSIT' || txn.type === 'PRIZE_WIN' || txn.type === 'REFUND';
            const isAdjustmentPositive = txn.type === 'ADJUSTMENT' && txn.balanceAfter >= txn.balanceBefore;

            let icon = <ArrowUpRight className="w-4 h-4" />;
            let iconBg = 'bg-status-danger/15 border-status-danger/30 text-status-danger';

            if (txn.type === 'DEPOSIT') {
              icon = <ArrowDownRight className="w-4 h-4 text-status-success" />;
              iconBg = 'bg-status-success/15 border-status-success/30 text-status-success';
            } else if (txn.type === 'PRIZE_WIN') {
              icon = <Trophy className="w-4 h-4 text-status-success" />;
              iconBg = 'bg-status-success/15 border-status-success/30 text-status-success';
            } else if (txn.type === 'REFUND') {
              icon = <RotateCcw className="w-4 h-4 text-purple-bright" />;
              iconBg = 'bg-purple-brand/20 border-purple-brand/40 text-purple-bright';
            } else if (txn.type === 'ADJUSTMENT') {
              icon = <SlidersHorizontal className="w-4 h-4 text-status-warning" />;
              iconBg = 'bg-status-warning/15 border-status-warning/30 text-status-warning';
            }

            return (
              <div
                key={txn.id}
                className="p-3 rounded-xl bg-void-850 border border-void-700/80 flex items-center justify-between text-xs shadow-card-dark"
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${iconBg}`}>
                    {icon}
                  </div>
                  <div>
                    <p className="font-display font-bold text-void-100 text-[11px] leading-snug">
                      {txn.description}
                    </p>
                    <span className="text-[9px] text-void-400 font-mono block mt-0.5">
                      {new Date(txn.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      • Bal: ₹{txn.balanceAfter.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p
                    className={`font-display font-black text-xs font-mono ${
                      isCredit || isAdjustmentPositive ? 'text-status-success' : 'text-status-danger'
                    }`}
                  >
                    {isCredit || isAdjustmentPositive ? '+' : '-'}₹{Math.abs(Number(txn.amount)).toFixed(2)}
                  </p>
                  <span className="text-[8px] text-status-success font-display font-bold uppercase tracking-wider block mt-0.5">
                    {txn.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function ArenaWalletPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-void-300 font-display uppercase animate-pulse">
          Loading Contender Wallet...
        </div>
      }
    >
      <ArenaWalletContent />
    </Suspense>
  );
}
