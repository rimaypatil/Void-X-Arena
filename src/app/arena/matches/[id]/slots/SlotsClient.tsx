'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Users,
  ShieldCheck,
  Gamepad2,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { getApiUrl } from '@/lib/api/config';
import { resolveMatchId, getMatchDetailHref, getMatchSlotsHref } from '@/lib/utils/matchRouting';

interface SlotItem {
  id: string;
  slotNumber: number;
  teamNumber: number;
  position: number;
  status: 'AVAILABLE' | 'RESERVED' | 'OCCUPIED';
  isMine?: boolean;
  inGameName?: string | null;
  teamName?: string | null;
}

export default function SlotsClient({ params }: { params?: { id?: string } }) {
  const router = useRouter();
  const { user, accessToken, refreshProfile, authFetch } = useAuth();

  // Dynamically resolve actual match ID from URL query params, path, or params prop
  const [matchId, setMatchId] = useState<string>(() => resolveMatchId(params?.id));

  useEffect(() => {
    const resolved = resolveMatchId(params?.id);
    if (resolved) {
      setMatchId(resolved);
    }
  }, [params?.id]);

  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [teamType, setTeamType] = useState<'SOLO' | 'DUO' | 'SQUAD'>('SQUAD');
  const [entryFee, setEntryFee] = useState<number | null>(null);
  const [matchTitle, setMatchTitle] = useState<string>('');
  const [totalSlotsCount, setTotalSlotsCount] = useState<number>(0);
  const [selectedSlot, setSelectedSlot] = useState<SlotItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [reserving, setReserving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinedSuccess, setJoinedSuccess] = useState<{
    slotNumber: number;
    teamNumber: number;
    matchTitle: string;
    entryFee: number;
  } | null>(null);

  const [inGameName, setInGameName] = useState('');
  const [inGameId, setInGameId] = useState('');
  const [teamName, setTeamName] = useState('');
  const isTeamMatch = teamType === 'DUO' || teamType === 'SQUAD';

  useEffect(() => {
    if (user) {
      setInGameName(user.gameName || user.username || '');
      setInGameId(user.gameUid || '');
    }
  }, [user]);

  const fetchSlots = async () => {
    if (!matchId) return;
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {};
      if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;

      const res = await fetch(getApiUrl(`/api/v1/matches/${matchId}/slots`), { headers, cache: 'no-store' });
      const json = await res.json();
      if (json.success && json.data) {
        setSlots(json.data.slots);
        if (json.data.teamType) {
          setTeamType(json.data.teamType);
        }
        if (typeof json.data.entryFee === 'number') {
          setEntryFee(json.data.entryFee);
        }
        if (json.data.matchTitle) {
          setMatchTitle(json.data.matchTitle);
        }
        if (typeof json.data.totalSlots === 'number') {
          setTotalSlotsCount(json.data.totalSlots);
        } else if (Array.isArray(json.data.slots)) {
          setTotalSlotsCount(json.data.slots.length);
        }
      } else {
        setError(json.error?.message || 'Failed to load slot grid.');
      }
    } catch {
      setError('Network error fetching slots.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, [matchId, accessToken]);

  useEffect(() => {
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        fetchSlots();
      }
    };
    window.addEventListener('focus', fetchSlots);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', fetchSlots);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [matchId, accessToken]);

  const handleConfirmJoin = async () => {
    if (!user || !accessToken) {
      router.push(`/arena/auth/login?redirect=${encodeURIComponent(getMatchSlotsHref(matchId))}`);
      return;
    }

    if (!selectedSlot) {
      setError('Please select an available slot.');
      return;
    }

    if (!inGameName.trim() || !inGameId.trim()) {
      setError('Free Fire IGN and Game UID are required for tournament registration.');
      return;
    }

    if (isTeamMatch && !teamName.trim()) {
      setError('Team Name is required for Duo and Squad tournaments.');
      return;
    }

    setReserving(true);
    setError(null);

    try {
      const res = await authFetch<any>(
        `/api/v1/matches/${matchId}/join`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slotNumber: selectedSlot.slotNumber,
            inGameName: inGameName.trim(),
            inGameId: inGameId.trim(),
            ...(isTeamMatch ? { teamName: teamName.trim() } : {}),
          }),
        },
        10000
      );

      const json = res.data || {};

      if (
        res.status === 402 ||
        json.code === 'INSUFFICIENT_BALANCE' ||
        json.error?.code === 'INSUFFICIENT_BALANCE'
      ) {
        const required = Number(json.requiredAmount ?? json.error?.requiredAmount ?? entryFee ?? 0);
        const shortfall = Number(json.shortfall ?? json.error?.shortfall ?? required);
        router.push(
          `/arena/wallet?reason=insufficient_balance&required=${required}&shortfall=${shortfall}&redirect=${encodeURIComponent(
            getMatchSlotsHref(matchId)
          )}`
        );
        return;
      }

      if (!res.ok || !json.success || !json.data) {
        setError(res.error || json.error?.message || 'Unable to join match.');
        setReserving(false);
        fetchSlots();
        return;
      }

      const confirmedSlot = json.data.joining?.slotNumber ?? selectedSlot.slotNumber;
      const confirmedTeam = json.data.joining?.teamNumber ?? selectedSlot.teamNumber;
      const confirmedTitle = json.data.match?.title || matchTitle || 'Tournament Match';
      const confirmedFee = Number(json.data.match?.entryFee ?? entryFee ?? 0);

      setSelectedSlot(null);
      setJoinedSuccess({
        slotNumber: confirmedSlot,
        teamNumber: confirmedTeam,
        matchTitle: confirmedTitle,
        entryFee: confirmedFee,
      });

      await Promise.all([refreshProfile(), fetchSlots()]);
      setReserving(false);
    } catch (err: any) {
      setError(err.message || 'An error occurred while joining the match.');
      setReserving(false);
    }
  };

  // Group slots by teamNumber
  const teamsMap = new Map<number, SlotItem[]>();
  slots.forEach((s) => {
    if (!teamsMap.has(s.teamNumber)) teamsMap.set(s.teamNumber, []);
    teamsMap.get(s.teamNumber)!.push(s);
  });
  const teams = Array.from(teamsMap.entries()).sort((a, b) => a[0] - b[0]);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-5 pb-16 md:pb-12">
      {/* Top Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="p-2 rounded-xl bg-void-850 border border-void-700 text-void-300 hover:text-white transition-colors cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <span className="text-[9px] font-display font-extrabold uppercase text-purple-bright tracking-wider">
            Match Slot Allocation
          </span>
          <h2 className="font-display font-black text-sm sm:text-base text-void-100 uppercase">
            {teamType === 'SOLO'
              ? 'Select Your Solo Slot'
              : `Select Your Team Slot (${teamType})`}
          </h2>
        </div>
      </div>

      {/* Status Legend & Live Remaining Counter */}
      <div className="p-3 rounded-xl bg-void-900 border border-void-800 space-y-2">
        {slots.length > 0 && (
          <div className="flex items-center justify-between text-[10px] sm:text-xs font-display font-bold border-b border-void-800 pb-2">
            <span className="text-void-300 uppercase tracking-wider">Live Slot Availability</span>
            <span className="text-purple-bright font-mono font-black">
              {slots.filter((s) => s.status === 'AVAILABLE').length} of {totalSlotsCount || slots.length} Slots Available
            </span>
          </div>
        )}
        <div className="flex items-center justify-around text-[10px] sm:text-xs font-display font-bold">
          <div className="flex items-center gap-1.5 text-void-300">
            <span className="w-3 h-3 rounded bg-void-800 border border-void-600" />
            <span>Available</span>
          </div>
          <div className="flex items-center gap-1.5 text-status-warning">
            <span className="w-3 h-3 rounded bg-status-warning/20 border border-status-warning" />
            <span>Reserved</span>
          </div>
          <div className="flex items-center gap-1.5 text-status-danger">
            <span className="w-3 h-3 rounded bg-status-danger/20 border border-status-danger/50" />
            <span>Occupied</span>
          </div>
          <div className="flex items-center gap-1.5 text-purple-bright">
            <span className="w-3 h-3 rounded bg-purple-brand border border-purple-bright" />
            <span>Selected</span>
          </div>
        </div>
      </div>

      {joinedSuccess && (
        <div className="p-5 rounded-2xl bg-gradient-to-br from-status-success/15 via-void-850 to-void-900 border border-status-success/50 shadow-purple-sm space-y-3.5 max-w-xl mx-auto w-full">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-status-success shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-display font-black text-sm sm:text-base text-white uppercase">
                Successfully Joined Match!
              </h3>
              <p className="text-xs text-void-200 leading-relaxed">
                Slot <span className="font-mono font-bold text-status-success">#{joinedSuccess.slotNumber}</span>{' '}
                (Team #{joinedSuccess.teamNumber}) is confirmed for{' '}
                <span className="font-bold text-white">{joinedSuccess.matchTitle}</span>.
                {joinedSuccess.entryFee > 0 ? ` ₹${joinedSuccess.entryFee} deducted from your wallet.` : ''}
              </p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-status-danger/10 border border-status-danger/40 flex items-center gap-2 text-xs text-status-danger">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Slots Grid */}
      {loading ? (
        <div className="p-16 text-center text-xs text-void-400">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-bright" />
          <span>Loading live tournament slot grid...</span>
        </div>
      ) : teamType === 'SOLO' ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
          {slots.map((slot) => {
            const isAvailable = slot.status === 'AVAILABLE';
            const isSelected = selectedSlot?.id === slot.id;

            return (
              <button
                key={slot.id}
                type="button"
                disabled={!isAvailable}
                onClick={() => setSelectedSlot(slot)}
                className={`p-3 rounded-xl text-center transition-all border flex flex-col items-center justify-center ${
                  isSelected
                    ? 'bg-purple-brand text-white border-purple-bright shadow-purple-sm scale-105 cursor-pointer'
                    : isAvailable
                    ? 'bg-void-850 hover:bg-void-800 text-void-200 border-void-750 hover:border-purple-brand/60 cursor-pointer'
                    : slot.status === 'RESERVED'
                    ? 'bg-status-warning/10 text-status-warning border-status-warning/30 cursor-not-allowed opacity-75'
                    : 'bg-status-danger/10 text-status-danger/80 border-status-danger/30 cursor-not-allowed opacity-65'
                }`}
              >
                <span className="text-[9px] font-display font-extrabold uppercase tracking-wider opacity-80">
                  {isAvailable ? 'SLOT' : slot.status === 'RESERVED' ? 'RESERVED' : 'TAKEN'}
                </span>
                <span className="text-sm font-mono font-black mt-0.5">
                  #{slot.slotNumber}
                </span>
                {!isAvailable && slot.inGameName && (
                  <span className="text-[8px] font-display font-bold truncate max-w-full mt-0.5 text-void-300">
                    {slot.inGameName}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {slots.map((slot) => {
            const isAvailable = slot.status === 'AVAILABLE';
            const isSelected = selectedSlot?.id === slot.id;
            const takenLabel = slot.teamName || slot.inGameName || 'Booked';

            return (
              <button
                key={slot.id}
                type="button"
                disabled={!isAvailable}
                onClick={() => setSelectedSlot(slot)}
                className={`p-4 rounded-2xl text-left transition-all border flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-purple-brand/25 text-white border-purple-bright shadow-purple-sm scale-[1.01] cursor-pointer'
                    : isAvailable
                    ? 'bg-void-850 hover:bg-void-800 text-void-200 border-void-750 hover:border-purple-brand/60 cursor-pointer'
                    : slot.status === 'RESERVED'
                    ? 'bg-status-warning/10 text-status-warning border-status-warning/30 cursor-not-allowed opacity-75'
                    : 'bg-status-danger/10 text-status-danger/80 border-status-danger/30 cursor-not-allowed opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <div>
                    <span className="font-display font-black text-sm text-white block">
                      TEAM SLOT #{slot.slotNumber}
                    </span>
                    <span className="text-[10px] font-mono text-purple-bright uppercase">
                      {teamType === 'SQUAD' ? 'SQUAD • 4 PLAYERS' : 'DUO • 2 PLAYERS'}
                    </span>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[9px] font-display font-black uppercase ${
                      isSelected
                        ? 'bg-purple-brand text-white'
                        : isAvailable
                        ? 'bg-status-success/15 text-status-success border border-status-success/40'
                        : slot.status === 'RESERVED'
                        ? 'bg-status-warning/20 text-status-warning border border-status-warning/40'
                        : 'bg-status-danger/20 text-status-danger border border-status-danger/40'
                    }`}
                  >
                    {isSelected
                      ? 'SELECTED'
                      : isAvailable
                      ? 'AVAILABLE'
                      : slot.status === 'RESERVED'
                      ? 'RESERVED'
                      : 'TAKEN'}
                  </span>
                </div>

                {!isAvailable && (
                  <div className="text-[11px] font-display font-bold text-void-200 truncate pt-1 border-t border-void-800 w-full">
                    TAKEN — {takenLabel}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Contender IGN & Game UID Verification Input Card */}
      {selectedSlot && (
        <div className="p-5 rounded-2xl bg-gradient-to-br from-void-850 to-void-900 border border-purple-brand/60 shadow-purple-sm space-y-3.5 max-w-xl mx-auto w-full">
          <div className="flex items-center justify-between border-b border-void-800 pb-2">
            <span className="text-xs font-display font-black uppercase text-void-100">
              {isTeamMatch
                ? `Selected: Team Slot #${selectedSlot.slotNumber}`
                : `Selected: Slot #${selectedSlot.slotNumber}`}
            </span>
            <span className="text-[10px] text-status-success font-bold font-display">READY</span>
          </div>

          {isTeamMatch && (
            <div className="p-2.5 rounded-xl bg-purple-brand/10 border border-purple-brand/30 text-[11px] text-purple-highlight font-display font-bold">
              Team Leader books 1 Team Slot for the entire {teamType === 'SQUAD' ? 'squad' : 'duo'} (
              {entryFee === 0 ? 'FREE' : `₹${entryFee ?? 0} total entry`}).
            </div>
          )}

          <div className="space-y-2.5 text-xs">
            {isTeamMatch && (
              <div>
                <label className="block text-[10px] font-display font-bold uppercase text-void-300 mb-1">
                  Team Name *
                </label>
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full bg-void-900 border border-void-700 rounded-xl py-2 px-3 text-xs text-void-100 focus:outline-none focus:border-purple-brand"
                />
              </div>
            )}

            <div>
              <label className="block text-[10px] font-display font-bold uppercase text-void-300 mb-1">
                {isTeamMatch
                  ? 'Team Leader (Player 1) In-Game Name (IGN) *'
                  : 'Free Fire In-Game Name (IGN) *'}
              </label>
              <input
                type="text"
                value={inGameName}
                onChange={(e) => setInGameName(e.target.value)}
                className="w-full bg-void-900 border border-void-700 rounded-xl py-2 px-3 text-xs text-void-100 focus:outline-none focus:border-purple-brand"
              />
            </div>

            <div>
              <label className="block text-[10px] font-display font-bold uppercase text-void-300 mb-1">
                {isTeamMatch ? 'Team Leader (Player 1) Game UID *' : 'Free Fire Game UID *'}
              </label>
              <input
                type="text"
                value={inGameId}
                onChange={(e) => setInGameId(e.target.value)}
                className="w-full bg-void-900 border border-void-700 rounded-xl py-2 px-3 text-xs text-void-100 focus:outline-none focus:border-purple-brand"
              />
            </div>
          </div>

          <Button
            variant="primary"
            size="md"
            loading={reserving}
            onClick={handleConfirmJoin}
            className="w-full shadow-purple-sm text-xs font-black uppercase"
          >
            {entryFee === 0
              ? 'CONFIRM & JOIN MATCH (FREE)'
              : entryFee !== null
              ? `CONFIRM & JOIN MATCH (₹${entryFee})`
              : 'CONFIRM & JOIN MATCH'}
          </Button>
        </div>
      )}
    </div>
  );
}
