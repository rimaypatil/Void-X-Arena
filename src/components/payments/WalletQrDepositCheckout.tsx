'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  QrCode,
  Smartphone,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { apiFetchWithDiagnostics } from '@/lib/api/config';

const QUICK_AMOUNTS = [10, 20, 50, 100, 250];
const MIN_AMOUNT = 10;
const MAX_AMOUNT = 10000;

interface QrOrderData {
  txnId: string;
  amount: number;
  qrImage: string;
  upiIntentUrl: string;
  expiresAt: string;
  provider: string;
  reused: boolean;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function WalletQrDepositCheckout() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, accessToken, refreshProfile } = useAuth();

  const initialAmountParam = Number(searchParams.get('amount') || '');
  const redirectTarget = searchParams.get('redirect') || '/arena/wallet';

  const [step, setStep] = useState<'SELECT' | 'QR' | 'SUCCESS' | 'EXPIRED'>('SELECT');
  const [amountInput, setAmountInput] = useState<string>(
    Number.isFinite(initialAmountParam) && initialAmountParam >= MIN_AMOUNT
      ? String(initialAmountParam)
      : '50'
  );
  const [generating, setGenerating] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [qrOrder, setQrOrder] = useState<QrOrderData | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(180);
  const [newBalance, setNewBalance] = useState<number | null>(null);

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimers = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopTimers();
  }, [stopTimers]);

  // Countdown timer during QR step
  useEffect(() => {
    if (step !== 'QR' || !qrOrder?.expiresAt) return;

    const updateRemaining = () => {
      const diffSec = Math.ceil((new Date(qrOrder.expiresAt).getTime() - Date.now()) / 1000);
      if (diffSec <= 0) {
        setSecondsLeft(0);
        stopTimers();
        setStep('EXPIRED');
      } else {
        setSecondsLeft(diffSec);
      }
    };

    updateRemaining();
    timerRef.current = setInterval(updateRemaining, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [step, qrOrder?.expiresAt, stopTimers]);

  // Poll /api/v1/payments/status every 3 seconds during QR step
  useEffect(() => {
    if (step !== 'QR' || !qrOrder?.txnId || !accessToken) return;

    const pollStatus = async () => {
      const res = await apiFetchWithDiagnostics<{
        success: boolean;
        data?: {
          status: 'PENDING' | 'SUCCESS' | 'EXPIRED' | 'FAILED';
          amount: number;
          newBalance?: number;
        };
      }>(
        `/api/v1/payments/status?txnId=${encodeURIComponent(qrOrder.txnId)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${accessToken}` },
        },
        6000
      );

      if (!res.ok || !res.data?.success || !res.data.data) return;

      const status = res.data.data.status;
      if (status === 'SUCCESS') {
        stopTimers();
        setNewBalance(res.data.data.newBalance ?? null);
        setStep('SUCCESS');
        refreshProfile().catch(() => {});
      } else if (status === 'EXPIRED' || status === 'FAILED') {
        stopTimers();
        setStep('EXPIRED');
      }
    };

    pollingRef.current = setInterval(pollStatus, 3000);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [step, qrOrder?.txnId, accessToken, stopTimers, refreshProfile]);

  // Auto-redirect after success
  useEffect(() => {
    if (step !== 'SUCCESS') return;
    const t = setTimeout(() => {
      router.push(redirectTarget);
    }, 2500);
    return () => clearTimeout(t);
  }, [step, router, redirectTarget]);

  const handleGenerateQr = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!accessToken) {
      router.push('/arena/auth/login?redirect=/arena/payments/checkout');
      return;
    }

    const parsedAmount = Number(amountInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount < MIN_AMOUNT || parsedAmount > MAX_AMOUNT) {
      setError(`Please enter a valid deposit amount between ₹${MIN_AMOUNT} and ₹${MAX_AMOUNT.toLocaleString('en-IN')}.`);
      return;
    }

    setGenerating(true);
    setError(null);

    try {
      const res = await apiFetchWithDiagnostics<{
        success: boolean;
        data?: QrOrderData;
        error?: { message?: string };
      }>(
        '/api/v1/payments/create-qr',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ amount: parsedAmount }),
        },
        10000
      );

      if (res.ok && res.data?.success && res.data.data) {
        setQrOrder(res.data.data);
        setStep('QR');
      } else {
        setError(res.error || res.data?.error?.message || 'Unable to generate payment QR. Please try again.');
      }
    } catch (err: any) {
      setError(err?.message || 'Network error generating payment QR.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSimulateMockPayment = async () => {
    if (!qrOrder?.txnId || !accessToken) return;
    setSimulating(true);
    setError(null);
    try {
      const res = await apiFetchWithDiagnostics<{
        success: boolean;
        data?: { status: string; newBalance?: number };
        error?: { message?: string };
      }>(
        '/api/v1/payments/mock-confirm',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ txnId: qrOrder.txnId }),
        },
        8000
      );

      if (!res.ok || !res.data?.success) {
        setError(res.error || res.data?.error?.message || 'Mock confirmation failed.');
      }
      // Note: polling (or immediate check) will flip UI to SUCCESS; let's also flip immediately if returned
      if (res.ok && res.data?.data?.status === 'SUCCESS') {
        stopTimers();
        setNewBalance(res.data.data.newBalance ?? null);
        setStep('SUCCESS');
        refreshProfile().catch(() => {});
      }
    } finally {
      setSimulating(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-8 px-4">
        <div className="p-6 rounded-2xl bg-void-850 border border-void-700 text-center space-y-4 shadow-card-dark">
          <QrCode className="w-10 h-10 text-purple-bright mx-auto" />
          <h2 className="font-display font-black text-base text-void-100 uppercase">
            Sign In to Add Wallet Funds
          </h2>
          <p className="text-xs text-void-300">
            Authenticate your contender account to generate a verified UPI deposit QR code.
          </p>
          <Button
            asAnchor
            href="/arena/auth/login?redirect=/arena/payments/checkout"
            variant="primary"
            size="md"
            className="w-full"
          >
            Sign In to Continue
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto py-4 space-y-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            stopTimers();
            if (step === 'QR' || step === 'EXPIRED') {
              setStep('SELECT');
            } else {
              router.push('/arena/wallet');
            }
          }}
          className="inline-flex items-center gap-1.5 text-xs font-display font-bold uppercase text-void-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-purple-bright" />
          <span>{step === 'QR' || step === 'EXPIRED' ? 'Change Amount' : 'Back to Wallet'}</span>
        </button>

        <span className="inline-flex items-center gap-1 text-[10px] font-display font-extrabold uppercase tracking-wider text-status-success bg-status-success/10 px-2.5 py-1 rounded-full border border-status-success/30">
          <ShieldCheck className="w-3 h-3" />
          <span>Instant UPI QR</span>
        </span>
      </div>

      {/* STEP 1: AMOUNT SELECTION */}
      {step === 'SELECT' && (
        <form
          onSubmit={handleGenerateQr}
          className="p-5 sm:p-6 rounded-2xl bg-void-850 border border-purple-brand/40 shadow-purple-sm space-y-5"
        >
          <div className="text-center space-y-1">
            <h1 className="font-display font-black text-lg text-void-100 uppercase tracking-tight">
              Add Funds via UPI QR
            </h1>
            <p className="text-xs text-void-300">
              Zero platform fee. Wallet credits automatically once paid.
            </p>
          </div>

          {/* Quick-Select Pills */}
          <div className="space-y-2">
            <span className="text-[10px] font-display font-bold uppercase tracking-wider text-void-400 block">
              Quick Select
            </span>
            <div className="grid grid-cols-5 gap-2">
              {QUICK_AMOUNTS.map((amt) => {
                const isSelected = Number(amountInput) === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setAmountInput(String(amt));
                      setError(null);
                    }}
                    className={`py-2 rounded-xl font-display font-black text-xs border transition-all active:scale-95 ${
                      isSelected
                        ? 'bg-purple-brand text-white border-purple-bright shadow-purple-sm'
                        : 'bg-void-900 text-void-200 border-void-700 hover:border-purple-brand/60'
                    }`}
                  >
                    ₹{amt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Amount Input */}
          <div className="space-y-1.5">
            <label
              htmlFor="deposit-amount"
              className="text-[10px] font-display font-bold uppercase tracking-wider text-void-400 block"
            >
              Or Enter Custom Amount (Min ₹{MIN_AMOUNT} — Max ₹{MAX_AMOUNT.toLocaleString('en-IN')})
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-display font-black text-base text-purple-bright">
                ₹
              </span>
              <input
                id="deposit-amount"
                type="number"
                min={MIN_AMOUNT}
                max={MAX_AMOUNT}
                step="1"
                required
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setError(null);
                }}
                className="w-full bg-void-900 border border-void-700 focus:border-purple-brand rounded-xl pl-8 pr-4 py-3 text-base font-display font-black text-white focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-status-danger/10 border border-status-danger/40 flex items-start gap-2 text-xs text-status-danger">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={generating}
            icon={generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
            className="w-full text-xs sm:text-sm font-black shadow-purple-sm"
          >
            {generating ? 'Generating Dynamic QR...' : 'Generate Payment QR'}
          </Button>
        </form>
      )}

      {/* STEP 2: LIVE DYNAMIC QR CARD */}
      {step === 'QR' && qrOrder && (
        <div className="space-y-3">
          <div className="p-5 rounded-2xl bg-void-850 border border-purple-brand/50 shadow-purple-sm space-y-4">
            {/* Header Row: TXN Badge + Countdown */}
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-md bg-void-900 border border-void-700 font-mono text-[10px] font-bold text-void-200 truncate max-w-[190px]">
                {qrOrder.txnId}
              </span>

              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-xs font-black border ${
                  secondsLeft <= 30
                    ? 'bg-status-danger/15 text-status-danger border-status-danger/40'
                    : 'bg-purple-brand/15 text-purple-bright border-purple-brand/40'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{formatCountdown(secondsLeft)}</span>
              </div>
            </div>

            {/* Amount Display */}
            <div className="text-center">
              <span className="text-[10px] font-display font-bold uppercase tracking-wider text-void-400">
                Exact Payable Amount
              </span>
              <p className="font-display font-black text-3xl text-white mt-0.5">
                ₹{qrOrder.amount.toFixed(2)}
              </p>
              {qrOrder.reused && (
                <span className="inline-block mt-1 text-[9px] font-display font-bold uppercase tracking-wider text-purple-highlight bg-purple-brand/15 px-2 py-0.5 rounded-full border border-purple-brand/30">
                  Active QR Resumed
                </span>
              )}
            </div>

            {/* QR Code Box */}
            <div className="flex justify-center">
              <div className="p-3 bg-white rounded-2xl shadow-lg border-4 border-purple-brand/30">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrOrder.qrImage}
                  alt={`UPI QR for ₹${qrOrder.amount.toFixed(2)}`}
                  className="w-52 h-52 sm:w-56 sm:h-56 object-contain"
                />
              </div>
            </div>

            {/* UPI App Deep Link */}
            {qrOrder.upiIntentUrl && (
              <a
                href={qrOrder.upiIntentUrl}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-purple-brand hover:bg-purple-hover active:scale-[0.98] text-white font-display font-black text-xs uppercase tracking-wider shadow-purple-sm border border-purple-bright/40 transition-all"
              >
                <Smartphone className="w-4 h-4" />
                <span>Pay via UPI App</span>
              </a>
            )}

            {/* Live Autodetection Status Bar */}
            <div className="p-3 rounded-xl bg-void-900/90 border border-void-750 flex items-center justify-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-success opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-status-success" />
              </span>
              <span className="text-xs font-display font-bold text-void-200 tracking-wide">
                Autodetecting payment...
              </span>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-status-danger/10 border border-status-danger/40 flex items-center gap-2 text-xs text-status-danger">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Dev Test Simulator Button (only visible in MOCK mode) */}
          {qrOrder.provider === 'MOCK' && (
            <div className="p-3.5 rounded-xl bg-void-900/80 border border-dashed border-purple-brand/40 text-center space-y-2">
              <span className="text-[10px] font-display font-bold uppercase tracking-wider text-purple-bright flex items-center justify-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Local Dev Mode (MOCK Provider)</span>
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={simulating}
                onClick={handleSimulateMockPayment}
                className="w-full text-xs font-bold"
              >
                {simulating ? 'Crediting Wallet...' : 'Simulate Payment (Dev Test)'}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* STEP 3: INSTANT SUCCESS CONFIRMATION */}
      {step === 'SUCCESS' && (
        <div className="p-6 rounded-2xl bg-void-850 border border-status-success/50 text-center space-y-4 shadow-card-dark">
          <div className="w-14 h-14 rounded-full bg-status-success/15 border border-status-success/40 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-status-success" />
          </div>
          <div>
            <h2 className="font-display font-black text-lg text-void-100 uppercase">
              Wallet Credited!
            </h2>
            <p className="text-xs text-void-300 mt-1">
              ₹{(qrOrder?.amount || 0).toFixed(2)} has been added to your Void X Arena deposit wallet.
            </p>
            {newBalance !== null && (
              <p className="mt-3 text-xl font-display font-black text-status-success font-mono">
                New Balance: ₹{newBalance.toFixed(2)}
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="primary"
            size="md"
            icon={<ArrowRight className="w-4 h-4" />}
            onClick={() => router.push(redirectTarget)}
            className="w-full text-xs font-black shadow-purple-sm"
          >
            Continue to Wallet
          </Button>
        </div>
      )}

      {/* EXPIRED / FAILED STATE */}
      {step === 'EXPIRED' && (
        <div className="p-6 rounded-2xl bg-void-850 border border-status-danger/50 text-center space-y-4 shadow-card-dark">
          <div className="w-14 h-14 rounded-full bg-status-danger/15 border border-status-danger/40 flex items-center justify-center mx-auto">
            <XCircle className="w-8 h-8 text-status-danger" />
          </div>
          <div>
            <h2 className="font-display font-black text-base text-void-100 uppercase">
              Payment QR Expired
            </h2>
            <p className="text-xs text-void-300 mt-1">
              This 3-minute UPI QR session has expired. Generate a fresh QR code to complete your deposit.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            size="md"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={() => {
              setQrOrder(null);
              setError(null);
              setStep('SELECT');
            }}
            className="w-full text-xs font-black shadow-purple-sm"
          >
            Generate New QR
          </Button>
        </div>
      )}
    </div>
  );
}

