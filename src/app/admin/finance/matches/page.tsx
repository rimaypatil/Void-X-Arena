'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Swords,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Search,
  Landmark,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

interface MatchContenderTxn {
  joiningId: string;
  userId: string;
  username: string;
  inGameName: string;
  slotNumber: number;
  amountPaid: number;
  refundedAmount: number;
  prizeWon: number;
  status: string;
  timestamp: string;
}

interface MatchFinanceItem {
  id: string;
  contestId: string;
  title: string;
  category: string;
  status: string;
  matchDate: string;
  matchTime: string;
  entryFee: number;
  totalSlots: number;
  confirmedEntries: number;
  totalJoinings: number;
  grossCollected: number;
  refundedOut: number;
  prizesDistributed: number;
  netMatchRevenue: number;
  transactions: MatchContenderTxn[];
}

export default function AdminFinanceMatchesPage() {
  const { accessToken } = useAuth();
  const [matches, setMatches] = useState<MatchFinanceItem[]>([]);
  const [totals, setTotals] = useState({
    grossCollected: 0,
    refundedOut: 0,
    prizesDistributed: 0,
    netMatchRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);

  const fetchMatchesFinance = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/admin/finance/matches', {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      const json = await res.json();
      if (json.success && json.data) {
        setMatches(json.data.matches || []);
        if (json.data.totals) setTotals(json.data.totals);
      } else {
        setError(json.error?.message || 'Failed to load match collections.');
      }
    } catch {
      setError('Network error while loading match collections.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchMatchesFinance();
  }, [fetchMatchesFinance]);

  const q = searchQuery.trim().toLowerCase();
  const filteredMatches = matches.filter((m) => {
    if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
    if (q && !m.title.toLowerCase().includes(q) && !m.contestId.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-purple-bright font-bold">
            Per-Tournament Financial Audit
          </span>
          <h1 className="text-xl sm:text-2xl font-display font-black text-white uppercase tracking-tight">
            Match Money Entries
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/finance">
            <Button variant="outline" size="sm" icon={<Landmark className="w-3.5 h-3.5" />}>
              Platform Ledger
            </Button>
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchMatchesFinance}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-void-900 border border-void-750">
          <span className="text-[10px] font-display font-bold uppercase text-void-400 block">
            Gross Collected
          </span>
          <span className="text-xl font-mono font-black text-status-success">
            ₹{totals.grossCollected.toFixed(2)}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-void-900 border border-void-750">
          <span className="text-[10px] font-display font-bold uppercase text-void-400 block">
            Refunded Out
          </span>
          <span className="text-xl font-mono font-black text-status-warning">
            ₹{totals.refundedOut.toFixed(2)}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-void-900 border border-void-750">
          <span className="text-[10px] font-display font-bold uppercase text-void-400 block">
            Prizes Distributed
          </span>
          <span className="text-xl font-mono font-black text-purple-bright">
            ₹{totals.prizesDistributed.toFixed(2)}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-void-900 border border-void-750">
          <span className="text-[10px] font-display font-bold uppercase text-void-400 block">
            Net Match Revenue
          </span>
          <span className="text-xl font-mono font-black text-white">
            ₹{totals.netMatchRevenue.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-void-900 border border-void-750 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {['ALL', 'UPCOMING', 'ONGOING', 'RESULTED', 'CANCELLED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-display font-bold uppercase cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-purple-brand text-white'
                  : 'bg-void-800 text-void-300 border border-void-700'
              }`}
            >
              {st === 'RESULTED' ? 'COMPLETED' : st}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-64">
          <label className="block text-[9px] font-display font-bold uppercase text-void-400 mb-1">
            Search Match Title or Contest ID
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
        <div className="p-4 rounded-xl bg-status-danger/10 border border-status-danger/40 text-xs text-status-danger">
          {error}
        </div>
      )}

      {/* Matches Financial Table */}
      <div className="rounded-2xl bg-void-900 border border-void-750 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-void-800 bg-void-950/60 text-[10px] font-display uppercase text-void-400">
                <th className="py-3 px-4">Match</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Entry Fee</th>
                <th className="py-3 px-3 text-right">Entries</th>
                <th className="py-3 px-3 text-right">Collected</th>
                <th className="py-3 px-3 text-right">Refunded</th>
                <th className="py-3 px-3 text-right">Prizes</th>
                <th className="py-3 px-3 text-right">Net Balance</th>
                <th className="py-3 px-4 text-right">Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-void-800">
              {filteredMatches.map((m) => {
                const isExpanded = expandedMatchId === m.id;
                return (
                  <React.Fragment key={m.id}>
                    <tr className="hover:bg-void-850/60">
                      <td className="py-3 px-4">
                        <div className="font-display font-bold text-white">{m.title}</div>
                        <div className="text-[10px] font-mono text-void-400">#{m.contestId}</div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-void-800 border border-void-700 text-[10px] font-display font-bold uppercase text-void-200">
                          {m.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-void-200">
                        ₹{m.entryFee.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-void-200">
                        {m.confirmedEntries} / {m.totalSlots}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-status-success">
                        ₹{m.grossCollected.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-status-warning">
                        ₹{m.refundedOut.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-purple-bright">
                        ₹{m.prizesDistributed.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-black text-white">
                        ₹{m.netMatchRevenue.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setExpandedMatchId(isExpanded ? null : m.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-void-800 border border-void-700 text-[10px] font-display font-bold uppercase text-void-200 hover:text-white cursor-pointer"
                        >
                          <span>{m.transactions.length} Rows</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr>
                        <td colSpan={9} className="bg-void-950/80 p-4 border-t border-void-800">
                          {m.transactions.length === 0 ? (
                            <p className="text-xs text-void-400 text-center py-2">
                              No contender entry transactions recorded for this match.
                            </p>
                          ) : (
                            <div className="rounded-xl border border-void-800 overflow-hidden">
                              <table className="w-full text-left text-[11px]">
                                <thead>
                                  <tr className="bg-void-900 text-void-400 uppercase font-display text-[9px]">
                                    <th className="py-2 px-3">Slot</th>
                                    <th className="py-2 px-3">Contender</th>
                                    <th className="py-2 px-3">IGN</th>
                                    <th className="py-2 px-3">Status</th>
                                    <th className="py-2 px-3 text-right">Paid</th>
                                    <th className="py-2 px-3 text-right">Refunded</th>
                                    <th className="py-2 px-3 text-right">Prize Won</th>
                                    <th className="py-2 px-3 text-right">Joined At</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-void-800/60">
                                  {m.transactions.map((row) => (
                                    <tr key={row.joiningId}>
                                      <td className="py-2 px-3 font-mono font-bold text-purple-bright">
                                        #{row.slotNumber}
                                      </td>
                                      <td className="py-2 px-3 font-bold text-white">
                                        @{row.username}
                                      </td>
                                      <td className="py-2 px-3 text-void-300">{row.inGameName}</td>
                                      <td className="py-2 px-3">
                                        <span className="px-2 py-0.5 rounded bg-void-800 text-[9px] font-mono text-void-200">
                                          {row.status}
                                        </span>
                                      </td>
                                      <td className="py-2 px-3 text-right font-mono text-status-success">
                                        ₹{row.amountPaid.toFixed(2)}
                                      </td>
                                      <td className="py-2 px-3 text-right font-mono text-status-warning">
                                        ₹{row.refundedAmount.toFixed(2)}
                                      </td>
                                      <td className="py-2 px-3 text-right font-mono text-purple-bright">
                                        ₹{row.prizeWon.toFixed(2)}
                                      </td>
                                      <td className="py-2 px-3 text-right font-mono text-[10px] text-void-400">
                                        {new Date(row.timestamp).toLocaleString('en-IN')}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

