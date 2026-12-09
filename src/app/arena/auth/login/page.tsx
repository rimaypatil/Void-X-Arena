'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Swords, Lock, User, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { MobileApiTargetBar } from '@/components/mobile/MobileApiTargetBar';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rawRedirect = searchParams.get('redirect') || searchParams.get('returnUrl');
  const portalParam = searchParams.get('portal');
  const safeRedirect =
    rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') && !rawRedirect.startsWith('/\\')
      ? rawRedirect
      : '/arena';
  const targetPortal =
    portalParam === 'admin' || safeRedirect.startsWith('/admin') ? 'ADMIN' : 'PLAYER';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedIdentifier = identifier.trim();
    if (trimmedIdentifier.length < 3) {
      setError('Please enter a valid email address or username (min 3 characters).');
      return;
    }
    if (!password || password.trim().length === 0 || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    setError(null);

    const res = await login(trimmedIdentifier, password, targetPortal);
    setSubmitting(false);

    if (res.success) {
      router.push(safeRedirect);
    } else {
      setError(res.error || 'Authentication failed. Please verify credentials.');
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center py-6 sm:py-12 px-1 max-w-md mx-auto w-full">
      <div className="text-center mb-6">
        <div className="w-20 h-20 mx-auto mb-3 flex items-center justify-center">
          <img
            src="/assets/images/logo/logo-full.png"
            alt="Void X Arena Official Logo"
            className="max-h-20 w-auto object-contain filter drop-shadow-[0_0_12px_rgba(124,58,237,0.5)]"
          />
        </div>
        <h2 className="font-display font-black text-xl text-void-100 uppercase tracking-tight">
          Welcome Back, Contender
        </h2>
        <p className="text-xs text-void-300 mt-1">
          {safeRedirect.startsWith('/admin')
            ? 'Sign in with Marshal credentials to access Control Plane'
            : 'Enter credentials to access active tournament fixtures'}
        </p>
      </div>

      {error && (
        <div className="mb-4 space-y-2">
          <div className="p-3 rounded-xl bg-status-danger/10 border border-status-danger/40 flex items-center gap-2 text-xs text-status-danger">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <MobileApiTargetBar onRetry={() => setError(null)} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
            Email or Username
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-void-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              className="w-full bg-void-900 border border-void-700 rounded-xl py-2.5 pl-9 pr-3 text-xs text-void-100 placeholder-void-500 focus:outline-none focus:border-purple-brand transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-void-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-void-900 border border-void-700 rounded-xl py-2.5 pl-9 pr-3 text-xs text-void-100 placeholder-void-500 focus:outline-none focus:border-purple-brand transition-colors"
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          loading={submitting}
          className="w-full mt-2 shadow-purple-sm"
        >
          {safeRedirect.startsWith('/admin') ? 'Sign In to Control Plane' : 'Sign In'}
        </Button>
      </form>

      <div className="mt-6 text-center text-xs text-void-400">
        New contender?{' '}
        <Link
          href={`/arena/auth/register${rawRedirect ? `?redirect=${encodeURIComponent(rawRedirect)}` : ''}`}
          className="text-purple-bright font-display font-bold hover:underline"
        >
          Create an Account
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center p-8 text-xs font-mono uppercase text-void-400">
          Loading Authentication Terminal...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
