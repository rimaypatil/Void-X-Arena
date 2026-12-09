'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Landmark,
  ArrowDownRight,
  ArrowUpRight,
  Wallet,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Swords,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

interface FinanceSummaryData {
  inflow: {
    totalDeposits: number;
    totalEntryFeesCollected: number;
  };
  outflow: {
    totalRefunds: number;
    totalPrizesSettled: number;
    totalWithdrawals: number;
    totalMoneyOut: number;
  };
  leftover: {
    totalUserWalletLiability: number;
    totalDepositBalance: number;
    totalWinningBalance: number;
    totalBonusBalance: number;
    walletCount: number;
    netPlatformMargin: number;
    expectedLiability: number;
    reconciliationDelta: number;
    isReconciled: boolean;
  };
  masterLedger: Array<{
    id: string;
    userId: string;
    username: string;
    email: string;
    type: string;
    amount: number;
    balanceBefore: number;
    balanceAfter: number;
    referenceType: string;
    referenceId: string | null;
    status: string;
    description: string;
    createdAt: string;
  }>;
}

type LedgerTypeFilter =
  | 'ALL'
  | 'DEPOSIT'
  | 'TOURNAMENT_ENTRY'
  | 'REFUND'
  | 'PRIZE_WIN'
  | 'WITHDRAWAL'
  | 'ADJUSTMENT';

export default function AdminFinancePage() {
  const { accessToken } = useAuth();
  const [data, setData] = useState<FinanceSummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<LedgerTypeFilter>('ALL');

  const fetchSummary = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/admin/finance/summary', {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      } else {
        setError(json.error?.message || 'Failed to load financial summary.');
      }
    } catch {
      setError('Network error while loading financial summary.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const filteredLedger = (data?.masterLedger || []).filter((item) =>
    typeFilter === 'ALL' ? true : item.type === typeFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-purple-bright font-bold">
            Authoritative Platform Accounting
          </span>
          <h1 className="text-xl sm:text-2xl font-display font-black text-white uppercase tracking-tight">
            Financial Ledger & Reconciliation
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/finance/matches">
            <Button variant="outline" size="sm" icon={<Swords className="w-3.5 h-3.5" />}>
              Match Collections
            </Button>
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchSummary}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-status-danger/10 border border-status-danger/40 text-xs text-status-danger">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* 3 Prominent Accounting Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Total Money In */}
            <div className="p-5 rounded-2xl bg-void-900 border border-status-success/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-display font-extrabold uppercase tracking-wider text-status-success">
                  Total Money In (Inflow)
                </span>
                <ArrowDownRight className="w-4 h-4 text-status-success" />
              </div>
              <p className="text-2xl sm:text-3xl font-display font-black text-white font-mono">
                ₹{data.inflow.totalDeposits.toFixed(2)}
              </p>
              <div className="space-y-1 pt-2 border-t border-void-800 text-xs">
                <div className="flex justify-between text-void-300">
                  <span>Verified UPI Deposits</span>
                  <span className="font-mono font-bold text-white">
                    ₹{data.inflow.totalDeposits.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-void-300">
                  <span>Match Entry Fees Collected</span>
                  <span className="font-mono font-bold text-purple-bright">
                    ₹{data.inflow.totalEntryFeesCollected.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Total Money Gone */}
            <div className="p-5 rounded-2xl bg-void-900 border border-status-warning/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-display font-extrabold uppercase tracking-wider text-status-warning">
                  Total Money Gone (Outflow)
                </span>
                <ArrowUpRight className="w-4 h-4 text-status-warning" />
              </div>
              <p className="text-2xl sm:text-3xl font-display font-black text-white font-mono">
                ₹{data.outflow.totalMoneyOut.toFixed(2)}
              </p>
              <div className="space-y-1 pt-2 border-t border-void-800 text-xs">
                <div className="flex justify-between text-void-300">
                  <span>Match Cancellation Refunds</span>
                  <span className="font-mono font-bold text-white">
                    ₹{data.outflow.totalRefunds.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-void-300">
                  <span>Prizes Settled to Winners</span>
                  <span className="font-mono font-bold text-white">
                    ₹{data.outflow.totalPrizesSettled.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-void-300">
                  <span>User Withdrawals Paid</span>
                  <span className="font-mono font-bold text-white">
                    ₹{data.outflow.totalWithdrawals.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Left Money & Net Margin */}
            <div className="p-5 rounded-2xl bg-void-900 border border-purple-brand/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-display font-extrabold uppercase tracking-wider text-purple-bright">
                  Left Money & Net Margin
                </span>
                {data.leftover.isReconciled ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-success/15 border border-status-success/40 text-status-success text-[10px] font-display font-black">
                    <CheckCircle2 className="w-3 h-3" />
                    RECONCILED ✓
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-status-danger/15 border border-status-danger/40 text-status-danger text-[10px] font-display font-black">
                    <AlertTriangle className="w-3 h-3" />
                    DELTA ₹{data.leftover.reconciliationDelta.toFixed(2)}
                  </span>
                )}
              </div>
              <p className="text-2xl sm:text-3xl font-display font-black text-purple-highlight font-mono">
                ₹{data.leftover.totalUserWalletLiability.toFixed(2)}
              </p>
              <div className="space-y-1 pt-2 border-t border-void-800 text-xs">
                <div className="flex justify-between text-void-300">
                  <span>Held User Wallet Liability</span>
                  <span className="font-mono font-bold text-white">
                    ₹{data.leftover.totalUserWalletLiability.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-void-300">
                  <span>Net Platform Margin</span>
                  <span
                    className={`font-mono font-bold ${
                      data.leftover.netPlatformMargin >= 0 ? 'text-status-success' : 'text-status-danger'
                    }`}
                  >
                    ₹{data.leftover.netPlatformMargin.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* User Wallet Liability Breakdown */}
          <div className="p-4 sm:p-5 rounded-2xl bg-void-900 border border-void-750 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <span className="text-[10px] font-display font-bold uppercase text-void-400 block">
                Total Wallets
              </span>
              <span className="text-lg font-mono font-black text-white">
                {data.leftover.walletCount}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-display font-bold uppercase text-void-400 block">
                Deposit Balances
              </span>
              <span className="text-lg font-mono font-black text-white">
                ₹{data.leftover.totalDepositBalance.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-display font-bold uppercase text-void-400 block">
                Winning Balances
              </span>
              <span className="text-lg font-mono font-black text-status-success">
                ₹{data.leftover.totalWinningBalance.toFixed(2)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-display font-bold uppercase text-void-400 block">
                Bonus Balances
              </span>
              <span className="text-lg font-mono font-black text-purple-bright">
                ₹{data.leftover.totalBonusBalance.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Master Money Ledger */}
          <div className="p-4 sm:p-5 rounded-2xl bg-void-900 border border-void-750 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-purple-bright" />
                <h2 className="text-sm font-display font-black uppercase text-white">
                  Master Money Ledger ({filteredLedger.length})
                </h2>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    'ALL',
                    'DEPOSIT',
                    'TOURNAMENT_ENTRY',
                    'REFUND',
                    'PRIZE_WIN',
                    'WITHDRAWAL',
                    'ADJUSTMENT',
                  ] as LedgerTypeFilter[]
                ).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTypeFilter(t)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-display font-bold uppercase whitespace-nowrap cursor-pointer ${
                      typeFilter === t
                        ? 'bg-purple-brand text-white'
                        : 'bg-void-800 text-void-300 border border-void-700'
                    }`}
                  >
                    {t.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-void-800 text-[10px] font-display uppercase text-void-400">
                    <th className="py-2.5 pr-3">User</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Description / Reference</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3 text-right">Balance After</th>
                    <th className="py-2.5 pl-3 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-void-800/70">
                  {filteredLedger.map((txn) => {
                    const isPositive =
                      txn.type === 'DEPOSIT' ||
                      txn.type === 'REFUND' ||
                      txn.type === 'PRIZE_WIN' ||
                      (txn.type === 'ADJUSTMENT' && txn.amount > 0);
                    return (
                      <tr key={txn.id} className="hover:bg-void-850/60">
                        <td className="py-2.5 pr-3">
                          <span className="font-display font-bold text-white block">
                            @{txn.username}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded bg-void-800 border border-void-700 text-[10px] font-mono text-void-200">
                            {txn.type}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-void-200 max-w-xs truncate">
                          {txn.description}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-bold ${
                            isPositive ? 'text-status-success' : 'text-status-danger'
                          }`}
                        >
                          {isPositive ? '+' : '-'}₹{Math.abs(txn.amount).toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-void-300">
                          ₹{txn.balanceAfter.toFixed(2)}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono text-[10px] text-void-400 whitespace-nowrap">
                          {new Date(txn.createdAt).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

