'use client';

import React from 'react';
import { Download, ShieldCheck, Smartphone, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { getApiUrl } from '@/lib/api/config';

interface ApkInstallGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function ApkInstallGuideModal({ open, onClose }: ApkInstallGuideModalProps) {
  if (!open) return null;

  const downloadHref = getApiUrl('/api/v1/app/download');

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-void-900 border border-purple-brand/50 shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-void-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-purple-bright" />
            <h3 className="font-display font-black text-base text-white uppercase">
              Install Void X Arena (APK)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-void-400 hover:text-white hover:bg-void-800 transition-colors"
            aria-label="Close install guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-void-950 border border-void-800 flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-purple-brand/20 border border-purple-brand/50 text-purple-bright font-display font-black text-xs flex items-center justify-center shrink-0">
                1
              </span>
              <div>
                <p className="text-xs font-display font-bold uppercase text-void-100">
                  Tap Download APK
                </p>
                <p className="text-[11px] text-void-400 mt-0.5">
                  Your browser will download the latest signed VoidXArena.apk installer directly.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-void-950 border border-void-800 flex items-start gap-3">
              <span className="w-6 h-6 rounded-full bg-purple-brand/20 border border-purple-brand/50 text-purple-bright font-display font-black text-xs flex items-center justify-center shrink-0">
                2
              </span>
              <div>
                <p className="text-xs font-display font-bold uppercase text-void-100">
                  Tap Open &amp; Allow Install from Browser
                </p>
                <p className="text-[11px] text-void-400 mt-0.5">
                  If Android asks for permission, toggle &quot;Allow from this source&quot; and tap Install.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-status-success bg-status-success/10 border border-status-success/30 rounded-xl px-3 py-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Official signed release build — zero Play Store wait times.</span>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <Button
              asAnchor
              href={downloadHref}
              variant="primary"
              size="md"
              icon={<Download className="w-4 h-4" />}
              className="flex-1 font-black shadow-purple-sm"
            >
              Download APK Now
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-void-800 hover:bg-void-750 text-xs font-display font-bold uppercase text-void-300"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

