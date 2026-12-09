'use client';

import React, { useEffect, useState } from 'react';
import { Download, Rocket, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

interface AppReleaseState {
  versionCode: number;
  versionName: string;
  minRequiredVersionCode: number;
  forceUpdate: boolean;
  apkDownloadUrl: string;
  releaseNotes: string[];
  updatedAt?: string;
}

export function AdminAppReleaseCard() {
  const { accessToken } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [versionCode, setVersionCode] = useState('1');
  const [minRequiredVersionCode, setMinRequiredVersionCode] = useState('1');
  const [versionName, setVersionName] = useState('1.0.0');
  const [apkDownloadUrl, setApkDownloadUrl] = useState('');
  const [releaseNotesText, setReleaseNotesText] = useState(
    'Official Void X Arena Season 4 launch build\nInstant UPI QR deposits & automated room credentials'
  );
  const [forceUpdate, setForceUpdate] = useState(false);
  const [liveMeta, setLiveMeta] = useState<{ versionCode: number; versionName: string; updatedAt?: string } | null>(
    null
  );

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;

    setLoading(true);
    fetch('/api/v1/admin/app-release', {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    })
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        if (json.success && json.data) {
          const d: AppReleaseState = json.data;
          setVersionCode(String(d.versionCode ?? 1));
          setMinRequiredVersionCode(String(d.minRequiredVersionCode ?? 1));
          setVersionName(d.versionName || '1.0.0');
          setApkDownloadUrl(d.apkDownloadUrl || '');
          setReleaseNotesText(
            Array.isArray(d.releaseNotes) ? d.releaseNotes.join('\n') : ''
          );
          setForceUpdate(Boolean(d.forceUpdate));
          setLiveMeta({
            versionCode: d.versionCode,
            versionName: d.versionName,
            updatedAt: d.updatedAt,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || saving) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    const parsedNotes = releaseNotesText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    try {
      const res = await fetch('/api/v1/admin/app-release', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          versionCode: Number(versionCode),
          minRequiredVersionCode: Number(minRequiredVersionCode),
          versionName: versionName.trim(),
          apkDownloadUrl: apkDownloadUrl.trim(),
          forceUpdate,
          releaseNotes: parsedNotes,
        }),
      });

      const json = await res.json();
      if (!json.success) {
        setError(json.error?.message || 'Failed to publish app release.');
        return;
      }

      const saved: AppReleaseState = json.data;
      setLiveMeta({
        versionCode: saved.versionCode,
        versionName: saved.versionName,
        updatedAt: saved.updatedAt,
      });
      setSuccess(
        `Published APK Release v${saved.versionName} (Code ${saved.versionCode}). Website /api/v1/app/download & mobile auto-updater are now live.`
      );
    } catch (err: any) {
      setError(err.message || 'Network error publishing app release.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-void-900 border border-purple-brand/40 rounded-2xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-void-800 pb-3">
        <div className="flex items-center gap-2.5">
          <Rocket className="w-5 h-5 text-purple-bright" />
          <div>
            <h2 className="text-sm font-display font-bold uppercase text-void-100">
              App Release & APK Distribution
            </h2>
            <p className="text-xs text-void-400 mt-0.5">
              Publish direct Android APK links & trigger in-app auto-update prompts without redeploying code.
            </p>
          </div>
        </div>

        {liveMeta && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-void-950 border border-void-700 text-xs font-mono">
            <span className="text-void-400">Live:</span>
            <span className="text-purple-bright font-bold">
              v{liveMeta.versionName} (Code {liveMeta.versionCode})
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 bg-status-error/10 border border-status-error/30 rounded-xl text-status-error text-xs flex items-center gap-2 font-mono">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-status-success/10 border border-status-success/30 rounded-xl text-status-success text-xs flex items-center gap-2 font-mono">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {loading ? (
        <div className="py-6 flex items-center justify-center text-xs text-void-400 font-mono gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-purple-bright" />
          <span>Loading release configuration...</span>
        </div>
      ) : (
        <form onSubmit={handlePublish} className="space-y-4">
          <div>
            <label className="text-[11px] font-mono text-void-400 uppercase tracking-wider block mb-1">
              Direct APK Download URL (GitHub Releases / Cloudflare R2 .apk) *
            </label>
            <input
              type="url"
              required
              value={apkDownloadUrl}
              onChange={(e) => setApkDownloadUrl(e.target.value)}
              className="w-full bg-void-950 border border-void-700 rounded-xl px-4 py-2.5 text-sm text-void-100 font-mono focus:border-purple-brand outline-none transition-colors"
            />
            <span className="text-[10px] text-void-500 mt-1 block">
              Must start with https://. Website &quot;Download App (APK)&quot; links (/api/v1/app/download) redirect here.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-[11px] font-mono text-void-400 uppercase tracking-wider block mb-1">
                Version Code (Integer) *
              </label>
              <input
                type="number"
                required
                min={1}
                value={versionCode}
                onChange={(e) => setVersionCode(e.target.value)}
                className="w-full bg-void-950 border border-void-700 rounded-xl px-4 py-2.5 text-sm text-void-100 font-mono focus:border-purple-brand outline-none transition-colors"
              />
              <span className="text-[10px] text-void-500 mt-1 block">
                Increment on each APK build (1 → 2 → 3).
              </span>
            </div>

            <div>
              <label className="text-[11px] font-mono text-void-400 uppercase tracking-wider block mb-1">
                Version Name (Semver) *
              </label>
              <input
                type="text"
                required
                value={versionName}
                onChange={(e) => setVersionName(e.target.value)}
                className="w-full bg-void-950 border border-void-700 rounded-xl px-4 py-2.5 text-sm text-void-100 font-mono focus:border-purple-brand outline-none transition-colors"
              />
              <span className="text-[10px] text-void-500 mt-1 block">
                Displayed to players (e.g. 1.0.0, 1.1.0).
              </span>
            </div>

            <div>
              <label className="text-[11px] font-mono text-void-400 uppercase tracking-wider block mb-1">
                Min Required Version Code
              </label>
              <input
                type="number"
                required
                min={1}
                value={minRequiredVersionCode}
                onChange={(e) => setMinRequiredVersionCode(e.target.value)}
                className="w-full bg-void-950 border border-void-700 rounded-xl px-4 py-2.5 text-sm text-void-100 font-mono focus:border-purple-brand outline-none transition-colors"
              />
              <span className="text-[10px] text-void-500 mt-1 block">
                Older builds below this are forced to update.
              </span>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-mono text-void-400 uppercase tracking-wider block mb-1">
              Release Notes (One bullet point per line)
            </label>
            <textarea
              rows={3}
              value={releaseNotesText}
              onChange={(e) => setReleaseNotesText(e.target.value)}
              className="w-full bg-void-950 border border-void-700 rounded-xl px-4 py-2.5 text-sm text-void-100 font-sans focus:border-purple-brand outline-none transition-colors"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-void-800">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={forceUpdate}
                onChange={(e) => setForceUpdate(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-void-800 rounded-full relative peer peer-checked:bg-status-error after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
              <div>
                <span className="text-xs font-display font-bold uppercase text-void-100 block">
                  Force Update (Mandatory Lock)
                </span>
                <span className="text-[10px] text-void-400">
                  Hides &quot;Remind Me Later&quot; in the Android update modal.
                </span>
              </div>
            </label>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={saving}
              icon={<Download className="w-4 h-4" />}
            >
              Publish App Release
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

