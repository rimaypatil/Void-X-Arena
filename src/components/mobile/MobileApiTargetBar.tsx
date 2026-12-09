'use client';

import React, { useState, useEffect } from 'react';
import { Server, RotateCcw, Check } from 'lucide-react';
import {
  isNativeMobileApp,
  getActiveApiDiagnosticInfo,
  setRuntimeApiOverride,
  ApiResolutionSource,
} from '@/lib/api/config';

interface MobileApiTargetBarProps {
  onRetry?: () => void;
  forceShow?: boolean;
}

export function MobileApiTargetBar({ onRetry, forceShow = false }: MobileApiTargetBarProps) {
  const [isNative, setIsNative] = useState(false);
  const [diag, setDiag] = useState<{ activeUrl: string; source: ApiResolutionSource } | null>(null);
  const [customUrl, setCustomUrl] = useState('');

  const refreshInfo = () => {
    const info = getActiveApiDiagnosticInfo();
    setDiag(info);
    setCustomUrl(info.activeUrl);
  };

  useEffect(() => {
    const native = isNativeMobileApp();
    setIsNative(native);
    if (native || forceShow) {
      refreshInfo();
    }
  }, [forceShow]);

  if (!isNative && !forceShow) {
    return null;
  }

  const applyTarget = (url: string | null) => {
    setRuntimeApiOverride(url);
    refreshInfo();
    if (onRetry) {
      onRetry();
    }
  };

  return (
    <div className="w-full mt-3 p-3 rounded-xl bg-void-900/95 border border-purple-brand/40 text-left space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-display font-black uppercase tracking-wider text-purple-bright">
          <Server className="w-3.5 h-3.5" />
          <span>Backend Target / Dev Server</span>
        </span>
        {diag && (
          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-void-800 text-void-300 border border-void-700">
            {diag.source}
          </span>
        )}
      </div>

      {diag && (
        <p className="text-[11px] font-mono text-void-200 break-all bg-void-950/70 px-2.5 py-1.5 rounded-lg border border-void-800">
          Active API: <span className="text-purple-highlight font-bold">{diag.activeUrl}</span>
        </p>
      )}

      {/* One-tap Presets */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => applyTarget('http://127.0.0.1:8085')}
          className="px-2.5 py-1 rounded-lg bg-void-800 hover:bg-purple-brand/20 border border-void-700 hover:border-purple-brand/60 text-[10px] font-display font-bold text-void-100 transition-colors"
        >
          USB ADB (127.0.0.1:8085)
        </button>
        <button
          type="button"
          onClick={() => applyTarget('http://192.168.1.37:8000')}
          className="px-2.5 py-1 rounded-lg bg-void-800 hover:bg-purple-brand/20 border border-void-700 hover:border-purple-brand/60 text-[10px] font-display font-bold text-void-100 transition-colors"
        >
          Wi-Fi LAN (192.168.1.37:8000)
        </button>
        <button
          type="button"
          onClick={() => applyTarget(null)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-void-850 hover:bg-void-800 border border-void-700 text-[10px] font-display font-bold text-void-300 transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Default</span>
        </button>
      </div>

      {/* Custom URL input + Save & Retry */}
      <div className="flex items-center gap-1.5">
        <input
          type="url"
          value={customUrl}
          onChange={(e) => setCustomUrl(e.target.value)}
          className="flex-1 min-w-0 bg-void-950 border border-void-700 rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-void-100 focus:outline-none focus:border-purple-brand"
        />
        <button
          type="button"
          onClick={() => applyTarget(customUrl)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-brand hover:bg-purple-hover text-white text-[10px] font-display font-black uppercase tracking-wider shrink-0"
        >
          <Check className="w-3 h-3" />
          <span>Save & Retry</span>
        </button>
      </div>
    </div>
  );
}

