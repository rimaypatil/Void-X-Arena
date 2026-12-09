'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Download, Sparkles, ShieldAlert, ArrowRight } from 'lucide-react';
import { getApiUrl } from '@/lib/api/config';
import { Button } from '@/components/ui/Button';

interface RemoteAppVersion {
  versionCode: number;
  latestVersionCode?: number;
  versionName: string;
  minRequiredVersionCode: number;
  forceUpdate: boolean;
  apkDownloadUrl: string;
  releaseNotes: string[];
  updatedAt?: string;
}

export function AppUpdateChecker() {
  const [updateInfo, setUpdateInfo] = useState<RemoteAppVersion | null>(null);
  const [localVersionName, setLocalVersionName] = useState<string>('');
  const [isMandatory, setIsMandatory] = useState<boolean>(false);
  const [dismissedVersion, setDismissedVersion] = useState<number | null>(null);

  const checkForUpdates = useCallback(async () => {
    try {
      if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
        return;
      }

      const info = await CapacitorApp.getInfo();
      const localCode = Number(info.build);
      const localName = info.version;

      // Require valid native APK versionCode/versionName from AndroidManifest/build.gradle
      if (!Number.isFinite(localCode) || localCode < 1 || !localName) {
        return;
      }

      setLocalVersionName(localName);

      const versionUrl = getApiUrl('/api/v1/app/version');
      const sep = versionUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${versionUrl}${sep}_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
        },
      });
      if (!res.ok) return;

      const remote: RemoteAppVersion = await res.json();
      const remoteVersionCode = Number(remote?.latestVersionCode ?? remote?.versionCode);

      if (
        remote &&
        Number.isFinite(remoteVersionCode) &&
        localCode < remoteVersionCode &&
        typeof remote.apkDownloadUrl === 'string' &&
        remote.apkDownloadUrl.startsWith('https://')
      ) {
        const mandatory =
          Boolean(remote.forceUpdate) ||
          localCode < Number(remote.minRequiredVersionCode || 1);

        setIsMandatory(mandatory);
        setUpdateInfo({ ...remote, versionCode: remoteVersionCode });
      } else {
        setUpdateInfo(null);
      }
    } catch {
      // Fail silently on network/native errors so app startup is never blocked
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
      return;
    }

    checkForUpdates();

    let listenerHandle: { remove: () => Promise<void> } | null = null;
    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        checkForUpdates();
      }
    })
      .then((handle) => {
        listenerHandle = handle;
      })
      .catch(() => {});

    return () => {
      listenerHandle?.remove().catch(() => {});
    };
  }, [checkForUpdates]);

  if (!updateInfo) return null;
  if (!isMandatory && dismissedVersion === updateInfo.versionCode) return null;

  const handleDownloadUpdate = async () => {
    try {
      await Browser.open({ url: updateInfo.apkDownloadUrl });
    } catch {
      window.open(updateInfo.apkDownloadUrl, '_system');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-void-900 border border-purple-brand/60 shadow-2xl overflow-hidden">
        <div className="p-5 bg-gradient-to-br from-purple-brand/20 via-void-900 to-void-950 border-b border-void-800">
          <div className="flex items-center gap-2 text-purple-bright text-[11px] font-display font-extrabold uppercase tracking-wider">
            {isMandatory ? (
              <ShieldAlert className="w-4 h-4 text-status-warning" />
            ) : (
              <Sparkles className="w-4 h-4 text-purple-bright" />
            )}
            <span>{isMandatory ? 'Required Update' : 'New Version Available'}</span>
          </div>

          <h3 className="font-display font-black text-lg text-white uppercase mt-1">
            Void X Arena Update
          </h3>

          <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-void-950/80 border border-void-700 text-xs font-mono">
            <span className="text-void-400">v{localVersionName}</span>
            <ArrowRight className="w-3.5 h-3.5 text-purple-bright" />
            <span className="text-status-success font-bold">v{updateInfo.versionName}</span>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {Array.isArray(updateInfo.releaseNotes) && updateInfo.releaseNotes.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-display font-bold uppercase text-void-300">
                What&apos;s New
              </p>
              <ul className="space-y-1.5 text-xs text-void-200">
                {updateInfo.releaseNotes.map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-purple-bright mt-0.5">•</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-[11px] text-void-400 leading-relaxed">
            Your login session and wallet balance are preserved automatically when installing the updated APK.
          </p>

          <div className="space-y-2 pt-1">
            <Button
              variant="primary"
              size="md"
              onClick={handleDownloadUpdate}
              icon={<Download className="w-4 h-4" />}
              className="w-full font-black shadow-purple-sm"
            >
              Download &amp; Install Update
            </Button>

            {!isMandatory && (
              <button
                type="button"
                onClick={() => setDismissedVersion(updateInfo.versionCode)}
                className="w-full py-2.5 text-xs font-display font-bold uppercase text-void-400 hover:text-void-200 transition-colors"
              >
                Remind Me Later
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

