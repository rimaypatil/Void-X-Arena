'use client';

import React, { useEffect, useState } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Wallet,
  Edit2,
  Trophy,
  Award,
  Skull,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
  DollarSign,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

interface ContenderUser {
  id: string;
  username: string;
  email: string;
  phone: string | null;
  fullName: string | null;
  gameUid: string | null;
  gameName: string | null;
  status: 'ACTIVE' | 'SUSPENDED' | 'BANNED';
  role: string;
  avatarUrl: string | null;
  wallet: {
    balance: number;
    winningBalance: number;
    depositBalance: number;
  };
  confirmedMatchesCount: number;
  booyahs: number;
  podiumFinishes: number;
  verifiedKills: number;
  winRate: number;
  totalEarnings: number;
  createdAt: string;
}

export default function AdminUsersPage() {
  const { accessToken } = useAuth();
  const [users, setUsers] = useState<ContenderUser[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Status Change Modal
  const [statusModalUser, setStatusModalUser] = useState<ContenderUser | null>(null);
  const [newStatus, setNewStatus] = useState<'ACTIVE' | 'SUSPENDED' | 'BANNED'>('ACTIVE');
  const [statusReason, setStatusReason] = useState('');

  // Wallet Adjustment Modal
  const [walletModalUser, setWalletModalUser] = useState<ContenderUser | null>(null);
  const [amountDelta, setAmountDelta] = useState(0);
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  // Kills Modal
  const [killsModalUser, setKillsModalUser] = useState<ContenderUser | null>(null);
  const [killsInput, setKillsInput] = useState<number>(0);
  const [killsReason, setKillsReason] = useState('');
  const [submittingKills, setSubmittingKills] = useState(false);

  // Updating state for inline actions
  const [actionUserId, setActionUserId] = useState<string | null>(null);

  const fetchUsers = async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const url = new URL('/api/v1/admin/users', window.location.origin);
      if (statusFilter !== 'ALL') url.searchParams.set('status', statusFilter);
      if (search.trim()) url.searchParams.set('search', search.trim());

      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = await res.json();
      if (json.success && json.data) {
        setUsers(json.data.users);
      } else {
        setError(json.error?.message || 'Failed to fetch contenders.');
      }
    } catch {
      setError('Unable to reach user service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [accessToken, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers();
  };

  const triggerNotification = (msg: string) => {
    setActionSuccessMsg(msg);
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  // Stat Action: Add Booyah
  const handleAddBooyah = async (u: ContenderUser) => {
    if (!accessToken) return;
    setActionUserId(u.id);
    try {
      const res = await fetch(`/api/v1/admin/users/${u.id}/stats`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          action: 'ADD_BOOYAH',
          reason: `Admin recorded tournament win (+1 Booyah) for ${u.username}`,
        }),
      });
      const json = await res.json();
      if (json.success) {
        triggerNotification(`Recorded +1 Booyah for ${u.username}! New total: ${json.data.booyahs}`);
        await fetchUsers();
      } else {
        alert(json.error?.message || 'Failed to add Booyah.');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionUserId(null);
    }
  };

  // Stat Action: Add Podium Finish
  const handleAddPodium = async (u: ContenderUser) => {
    if (!accessToken) return;
    setActionUserId(u.id);
    try {
      const res = await fetch(`/api/v1/admin/users/${u.id}/stats`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          action: 'ADD_PODIUM',
          reason: `Admin recorded Top-3 finish (+1 Podium) for ${u.username}`,
        }),
      });
      const json = await res.json();
      if (json.success) {
        triggerNotification(`Recorded +1 Podium Finish for ${u.username}! New total: ${json.data.podiumFinishes}`);
        await fetchUsers();
      } else {
        alert(json.error?.message || 'Failed to add Podium finish.');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionUserId(null);
    }
  };

  // Stat Action: Add Verified Kills
  const handleAddVerifiedKillsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!killsModalUser || !accessToken) return;

    if (!Number.isInteger(killsInput) || killsInput < 0) {
      alert('Verified kills must be a valid non-negative integer.');
      return;
    }

    setSubmittingKills(true);
    try {
      const res = await fetch(`/api/v1/admin/users/${killsModalUser.id}/stats`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          action: 'ADD_KILLS',
          killsToAdd: killsInput,
          reason: killsReason || `Admin added ${killsInput} verified kills for ${killsModalUser.username}`,
        }),
      });
      const json = await res.json();
      if (json.success) {
        triggerNotification(`Added +${killsInput} Verified Kills for ${killsModalUser.username}! New total: ${json.data.verifiedKills}`);
        setKillsModalUser(null);
        setKillsInput(0);
        setKillsReason('');
        await fetchUsers();
      } else {
        alert(json.error?.message || 'Failed to add verified kills.');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingKills(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalUser || !accessToken || !statusReason.trim()) return;

    try {
      const res = await fetch(`/api/v1/admin/users/${statusModalUser.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ status: newStatus, reason: statusReason }),
      });
      const json = await res.json();
      if (json.success) {
        triggerNotification(`Updated account status for ${statusModalUser.username} to ${newStatus}.`);
        setStatusModalUser(null);
        setStatusReason('');
        await fetchUsers();
      } else {
        alert(json.error?.message || 'Status update failed.');
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleWalletAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletModalUser || !accessToken || !adjustmentReason.trim()) return;

    setAdjusting(true);
    try {
      const res = await fetch(`/api/v1/admin/users/${walletModalUser.id}/wallet`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ amountDelta: Number(amountDelta), reason: adjustmentReason }),
      });
      const json = await res.json();
      if (json.success) {
        triggerNotification(`Adjusted wallet balance for ${walletModalUser.username} by ₹${amountDelta}.`);
        setWalletModalUser(null);
        setAmountDelta(0);
        setAdjustmentReason('');
        await fetchUsers();
      } else {
        alert(json.error?.message || 'Adjustment failed.');
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-display font-black text-void-100 uppercase tracking-tight">
            Player Statistics & Admin Management
          </h1>
          <p className="text-xs text-void-400 mt-1">
            Search player profiles by Email, Free Fire UID, or IGN. Record Booyahs, Podium Finishes, Verified Kills, and credit wallets with full audit tracking.
          </p>
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-status-success/15 border border-status-success/40 text-xs text-status-success font-display font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-void-900 p-3 rounded-2xl border border-void-700">
        {/* Status Pills */}
        <div className="flex items-center gap-1">
          {['ALL', 'ACTIVE', 'SUSPENDED', 'BANNED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-display font-bold uppercase transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-purple-brand text-white shadow-purple-sm'
                  : 'text-void-300 hover:text-void-100 hover:bg-void-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-3.5 h-3.5 text-void-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Email, Free Fire UID, IGN, Username..."
              className="w-full bg-void-850 border border-void-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-void-100 placeholder-void-500 focus:outline-none focus:border-purple-brand font-sans"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-1.5 bg-void-800 hover:bg-void-750 text-void-200 border border-void-700 rounded-xl text-xs font-display font-bold uppercase"
          >
            Search DB
          </button>
        </form>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-status-error/10 border border-status-error/30 text-xs text-status-error">
          {error}
        </div>
      )}

      {/* Users & Player Statistics Table */}
      <div className="rounded-2xl bg-void-900 border border-void-700/80 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-void-700/80 bg-void-850/60 font-display font-bold text-void-400 uppercase tracking-wider">
                <th className="p-3.5 pl-5">Contender Profile</th>
                <th className="p-3.5">Free Fire Identity</th>
                <th className="p-3.5">Tournament Career Statistics</th>
                <th className="p-3.5">Wallet & Earnings</th>
                <th className="p-3.5 pr-5 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-void-800 font-sans">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-void-400 font-mono">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-bright" />
                    Searching Contender Database...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-void-400 font-mono">
                    No matching player profiles found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-void-850/50 transition-colors">
                    {/* User */}
                    <td className="p-3.5 pl-5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-brand to-purple-deep flex items-center justify-center text-white font-display font-bold text-xs shrink-0">
                          {u.username.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-display font-bold text-void-100 text-sm flex items-center gap-1.5">
                            <span>{u.username}</span>
                            <span className="px-1.5 py-0.2 rounded bg-void-800 text-void-400 text-[9px] font-mono">
                              {u.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-void-400 font-mono truncate">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* FF Identity */}
                    <td className="p-3.5">
                      <div className="font-display font-bold text-purple-bright">
                        {u.gameName || 'IGN Not Set'}
                      </div>
                      <div className="text-[10px] font-mono text-void-300">
                        UID: <strong className="text-void-100">{u.gameUid || 'No UID'}</strong>
                      </div>
                    </td>

                    {/* Player Career Stats */}
                    <td className="p-3.5">
                      <div className="grid grid-cols-3 gap-1.5 text-center min-w-[240px]">
                        <div className="p-1.5 rounded-lg bg-void-950 border border-void-800">
                          <span className="text-[7px] font-display font-bold uppercase text-void-400 block">Matches</span>
                          <span className="font-display font-black text-xs text-void-100">{u.confirmedMatchesCount}</span>
                        </div>

                        <div className="p-1.5 rounded-lg bg-void-950 border border-void-800">
                          <span className="text-[7px] font-display font-bold uppercase text-void-400 block">Booyahs</span>
                          <span className="font-display font-black text-xs text-status-warning">{u.booyahs}</span>
                        </div>

                        <div className="p-1.5 rounded-lg bg-void-950 border border-void-800">
                          <span className="text-[7px] font-display font-bold uppercase text-void-400 block">Podiums</span>
                          <span className="font-display font-black text-xs text-void-200">{u.podiumFinishes}</span>
                        </div>

                        <div className="p-1.5 rounded-lg bg-void-950 border border-void-800">
                          <span className="text-[7px] font-display font-bold uppercase text-void-400 block">Kills</span>
                          <span className="font-display font-black text-xs text-status-danger">{u.verifiedKills}</span>
                        </div>

                        <div className="p-1.5 rounded-lg bg-void-950 border border-void-800">
                          <span className="text-[7px] font-display font-bold uppercase text-void-400 block">Win Rate</span>
                          <span className="font-display font-black text-xs text-purple-bright">{u.winRate}%</span>
                        </div>

                        <div className="p-1.5 rounded-lg bg-void-950 border border-void-800">
                          <span className="text-[7px] font-display font-bold uppercase text-void-400 block">Earnings</span>
                          <span className="font-display font-black text-xs text-status-success">₹{u.totalEarnings}</span>
                        </div>
                      </div>
                    </td>

                    {/* Wallet */}
                    <td className="p-3.5 font-mono text-xs">
                      <div className="text-void-100 font-bold">₹{u.wallet.balance.toLocaleString()}</div>
                      <div className="text-[10px] text-void-400 flex items-center gap-1">
                        <span>Win: <strong className="text-status-gold">₹{u.wallet.winningBalance}</strong></span>
                        <span>•</span>
                        <span>Dep: ₹{u.wallet.depositBalance}</span>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="p-3.5 pr-5 text-right">
                      <div className="flex flex-col gap-1 items-end">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleAddBooyah(u)}
                            disabled={actionUserId === u.id}
                            className="px-2 py-1 bg-status-warning/15 hover:bg-status-warning/25 text-status-warning border border-status-warning/40 rounded-lg text-[10px] font-display font-bold uppercase flex items-center gap-1 transition-colors"
                            title="Record Win (+1 Booyah)"
                          >
                            <Trophy className="w-3 h-3" />
                            <span>+ Booyah</span>
                          </button>

                          <button
                            onClick={() => handleAddPodium(u)}
                            disabled={actionUserId === u.id}
                            className="px-2 py-1 bg-void-800 hover:bg-void-750 text-void-200 border border-void-700 rounded-lg text-[10px] font-display font-bold uppercase flex items-center gap-1 transition-colors"
                            title="Record Top-3 Finish (+1 Podium)"
                          >
                            <Award className="w-3 h-3 text-purple-bright" />
                            <span>+ Podium</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setKillsModalUser(u);
                              setKillsInput(0);
                              setKillsReason('');
                            }}
                            className="px-2 py-1 bg-status-danger/15 hover:bg-status-danger/25 text-status-danger border border-status-danger/40 rounded-lg text-[10px] font-display font-bold uppercase flex items-center gap-1 transition-colors"
                            title="Add Verified Kills"
                          >
                            <Skull className="w-3 h-3" />
                            <span>+ Kills</span>
                          </button>

                          <button
                            onClick={() => {
                              setWalletModalUser(u);
                              setAmountDelta(0);
                              setAdjustmentReason('');
                            }}
                            className="px-2 py-1 bg-status-success/15 hover:bg-status-success/25 text-status-success border border-status-success/40 rounded-lg text-[10px] font-display font-bold uppercase flex items-center gap-1 transition-colors"
                            title="Credit Contender Wallet & Update Total Earnings"
                          >
                            <Wallet className="w-3 h-3" />
                            <span>+ Wallet</span>
                          </button>

                          <button
                            onClick={() => {
                              setStatusModalUser(u);
                              setNewStatus(u.status);
                              setStatusReason('');
                            }}
                            className="p-1 bg-void-800 hover:bg-void-750 text-void-400 rounded-lg transition-colors"
                            title="Change Account Standing"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verified Kills Modal */}
      {killsModalUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full p-6 rounded-2xl bg-void-900 border border-void-700 shadow-2xl">
            <div className="flex items-center gap-2 mb-1">
              <Skull className="w-5 h-5 text-status-danger" />
              <h3 className="text-base font-display font-black text-void-100 uppercase">
                Add Verified Kills: {killsModalUser.username}
              </h3>
            </div>
            <p className="text-xs text-void-400 mb-4">
              Current Kills: <strong className="text-status-danger font-mono">{killsModalUser.verifiedKills}</strong>. Enter the number of verified tournament kills to add.
            </p>

            <form onSubmit={handleAddVerifiedKillsSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                  Kills to Add (Non-negative Integer)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={killsInput}
                  onChange={(e) => setKillsInput(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-void-800 border border-void-700 rounded-xl px-3 py-2 text-xs text-void-100 font-mono font-bold focus:outline-none focus:border-purple-brand"
                />
                <p className="text-[10px] text-void-400 mt-1">
                  New Total Kills will be: <strong className="text-void-100 font-mono">{killsModalUser.verifiedKills + (killsInput >= 0 ? killsInput : 0)}</strong>
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                  Optional Reason / Match Ref
                </label>
                <textarea
                  rows={2}
                  value={killsReason}
                  onChange={(e) => setKillsReason(e.target.value)}
                  placeholder="e.g. Verified 7 kills in Custom Match #104 referee score log..."
                  className="w-full bg-void-800 border border-void-700 rounded-xl p-2.5 text-xs text-void-100 focus:outline-none focus:border-purple-brand"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setKillsModalUser(null)}
                  className="px-4 py-2 bg-void-800 hover:bg-void-750 text-void-300 rounded-xl text-xs font-display font-bold uppercase"
                >
                  Cancel
                </button>
                <Button type="submit" variant="primary" size="sm" disabled={submittingKills}>
                  {submittingKills ? 'Saving...' : 'Add Verified Kills'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Account Status Modal */}
      {statusModalUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full p-6 rounded-2xl bg-void-900 border border-void-700 shadow-2xl">
            <h3 className="text-base font-display font-black text-void-100 uppercase mb-1">
              Update Account Status: {statusModalUser.username}
            </h3>
            <p className="text-xs text-void-400 mb-4">
              Suspended or Banned users are instantly blocked from tournament registrations and authentication.
            </p>

            <form onSubmit={handleUpdateStatus} className="space-y-3">
              <div>
                <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                  Account Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as any)}
                  className="w-full bg-void-800 border border-void-700 rounded-xl px-3 py-2 text-xs text-void-100 focus:outline-none focus:border-purple-brand font-display font-bold uppercase"
                >
                  <option value="ACTIVE">ACTIVE (Normal Access)</option>
                  <option value="SUSPENDED">SUSPENDED (Temporary Hold)</option>
                  <option value="BANNED">BANNED (Permanent Disqualification)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                  Mandatory Audit Reason
                </label>
                <textarea
                  required
                  rows={2}
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="e.g. Suspected emulator usage flagged by referee..."
                  className="w-full bg-void-800 border border-void-700 rounded-xl p-2.5 text-xs text-void-100 focus:outline-none focus:border-purple-brand"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setStatusModalUser(null)}
                  className="px-4 py-2 bg-void-800 hover:bg-void-750 text-void-300 rounded-xl text-xs font-display font-bold uppercase"
                >
                  Cancel
                </button>
                <Button type="submit" variant="primary" size="sm">
                  Save Status
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Wallet Credit / Adjustment Modal */}
      {walletModalUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full p-6 rounded-2xl bg-void-900 border border-void-700 shadow-2xl">
            <h3 className="text-base font-display font-black text-void-100 uppercase mb-1 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-status-success" />
              <span>Credit Wallet & Total Earnings: {walletModalUser.username}</span>
            </h3>
            <p className="text-xs text-void-400 mb-4">
              Generates an immutable ledger transaction. Crediting positive amounts automatically updates both wallet balance and Total Earnings.
            </p>

            <form onSubmit={handleWalletAdjustment} className="space-y-3">
              <div>
                <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                  Amount in ₹ (e.g. 500)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={amountDelta}
                  onChange={(e) => setAmountDelta(parseFloat(e.target.value))}
                  className="w-full bg-void-800 border border-void-700 rounded-xl px-3 py-2 text-xs text-void-100 font-mono font-bold focus:outline-none focus:border-purple-brand"
                />
              </div>

              <div>
                <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                  Explanatory Reason (Mandatory)
                </label>
                <textarea
                  required
                  rows={2}
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  placeholder="e.g. Winner payout for Custom Solo Match #102..."
                  className="w-full bg-void-800 border border-void-700 rounded-xl p-2.5 text-xs text-void-100 focus:outline-none focus:border-purple-brand"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setWalletModalUser(null)}
                  className="px-4 py-2 bg-void-800 hover:bg-void-750 text-void-300 rounded-xl text-xs font-display font-bold uppercase"
                >
                  Cancel
                </button>
                <Button type="submit" variant="primary" size="sm" disabled={adjusting}>
                  {adjusting ? 'Recording Ledger...' : 'Credit Wallet'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
