'use client';

import '@/app/globals.css';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { ShieldAlert, Lock, RefreshCw, AlertTriangle, LogOut, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, isLoading, authError, retryAuth, logout } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [hasTimedOut, setHasTimedOut] = useState(false);

  // Fallback timeout guard: if loading takes longer than 6 seconds, reveal retry UI
  useEffect(() => {
    if (!isLoading) {
      setHasTimedOut(false);
      return;
    }

    const timer = setTimeout(() => {
      setHasTimedOut(true);
    }, 6000);

    return () => clearTimeout(timer);
  }, [isLoading]);

  // Clean redirection for unauthenticated visitors
  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/arena/auth/login?redirect=/admin&portal=admin');
    }
  }, [isLoading, user, router]);

  // 1. Loading state with finite timeout protection
  if (isLoading) {
    if (hasTimedOut) {
      return (
        <div className="min-h-screen bg-void-950 flex items-center justify-center p-4">
          <div className="max-w-md w-full p-8 rounded-2xl bg-void-900 border border-status-warning/40 text-center shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-xl bg-status-warning/10 border border-status-warning/30 flex items-center justify-center mx-auto text-status-warning">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-display font-black text-void-100 uppercase tracking-tight">
                Authentication Timeout
              </h2>
              <p className="text-xs text-void-300 mt-2 leading-relaxed">
                Verification of your Marshal administrative session timed out. This may indicate a temporary network drop or expired session.
              </p>
              {authError && (
                <p className="text-[11px] font-mono text-status-warning/90 mt-2 bg-void-950/60 p-2 rounded border border-status-warning/20">
                  {authError}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2.5 pt-2">
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  setHasTimedOut(false);
                  retryAuth();
                }}
                className="w-full flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry Session Verification</span>
              </Button>
              <Button
                asAnchor
                href="/arena/auth/login?redirect=/admin"
                variant="outline"
                size="md"
                className="w-full"
              >
                Sign In with Credentials
              </Button>
              <Button asAnchor href="/" variant="ghost" size="sm" className="w-full text-void-400">
                Return to Public Site
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-void-950 flex flex-col items-center justify-center text-void-300">
        <div className="w-10 h-10 border-2 border-purple-brand border-t-transparent rounded-full animate-spin mb-4 shadow-purple-sm" />
        <p className="text-xs font-mono uppercase tracking-wider text-void-300 font-bold">
          Authenticating Marshal Session...
        </p>
        <span className="text-[10px] text-void-500 font-mono mt-1">
          Verifying cryptographic credentials with Void X Ledger
        </span>
      </div>
    );
  }

  // 2. Unauthenticated: Display fallback card while redirection takes place
  if (!user) {
    return (
      <div className="min-h-screen bg-void-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-2xl bg-void-900 border border-void-700 text-center shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-void-800 border border-purple-brand/50 flex items-center justify-center mx-auto mb-4 text-purple-bright shadow-purple-sm">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-display font-black text-void-100 uppercase tracking-tight">
            Administrator Authentication Required
          </h2>
          <p className="text-xs text-void-300 mt-2 mb-6 leading-relaxed">
            The Void X Arena Control Plane requires verified Marshal credentials. Redirecting to sign-in terminal...
          </p>
          <div className="flex flex-col gap-2.5">
            <Button
              asAnchor
              href="/arena/auth/login?redirect=/admin"
              variant="primary"
              size="md"
              className="w-full"
            >
              Sign In to Control Plane
            </Button>
            <Button asAnchor href="/" variant="outline" size="md" className="w-full">
              Return to Public Site
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Authenticated, but role is not ADMIN (403 Forbidden Access Denied)
  if (user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-void-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-2xl bg-void-900 border border-status-error/40 text-center shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-status-error/10 border border-status-error/30 flex items-center justify-center mx-auto mb-4 text-status-error">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-display font-black text-void-100 uppercase tracking-tight">
            Access Denied: 403 Forbidden
          </h2>
          <p className="text-xs text-void-300 mt-2 mb-4 leading-relaxed">
            Your authenticated account (<strong className="text-void-100">{user.username}</strong>) has role{' '}
            <code className="text-purple-bright bg-void-800 px-1 py-0.5 rounded font-mono font-bold">
              {user.role}
            </code>
            . Lead Marshal administrative privileges are strictly required to access the Void X Operations Terminal.
          </p>
          <div className="flex flex-col gap-2.5">
            <Button
              variant="primary"
              size="md"
              onClick={async () => {
                await logout();
                router.push('/arena/auth/login?redirect=/admin');
              }}
              className="w-full flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out & Switch to Admin Account</span>
            </Button>
            <Button asAnchor href="/arena" variant="outline" size="md" className="w-full">
              Return to Contender Arena
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 4. Authenticated with verified ADMIN role
  return (
    <div className="min-h-screen bg-void-950 text-void-100 flex flex-col">
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:pl-64 flex flex-col flex-1 min-w-0">
        <AdminHeader onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </AuthProvider>
  );
}
