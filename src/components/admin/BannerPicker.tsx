'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Image as ImageIcon, Upload, Check, Loader2, FolderOpen } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface BannerOption {
  id: string;
  title: string;
  imageUrl: string;
  isPreset?: boolean;
}

interface BannerPickerProps {
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
  label?: string;
}

export function BannerPicker({ value, onChange, disabled, label }: BannerPickerProps) {
  const { accessToken } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [banners, setBanners] = useState<BannerOption[]>([]);
  const [presets, setPresets] = useState<BannerOption[]>([]);
  const [showGallery, setShowGallery] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fetchLibrary = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/banners/media', {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      const json = await res.json();
      if (json.success && json.data) {
        setBanners(Array.isArray(json.data.banners) ? json.data.banners : []);
        setPresets(Array.isArray(json.data.presets) ? json.data.presets : []);
      }
    } catch {
      // Non-fatal; manual URL input still works
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchLibrary();
  }, [fetchLibrary]);

  const handleQuickUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !accessToken) return;

    setUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/v1/admin/banners/media', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData,
      });
      const json = await res.json();
      if (json.success && json.data?.banner?.imageUrl) {
        onChange(json.data.banner.imageUrl);
        await fetchLibrary();
      } else {
        setUploadError(json.error?.message || 'Failed to upload banner.');
      }
    } catch {
      setUploadError('Network error uploading banner.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const allOptions = [...banners, ...presets];

  return (
    <div className="space-y-3">
      {label && (
        <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
          {label}
        </label>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <input
          type="text"
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 bg-void-950 border border-void-700 rounded-xl px-4 py-2.5 text-sm text-white focus:border-purple-brand outline-none transition-colors disabled:opacity-50"
        />

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={disabled}
            onClick={() => setShowGallery((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-void-800 hover:bg-void-750 border border-void-700 text-xs font-display font-bold uppercase text-purple-bright cursor-pointer disabled:opacity-50"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{showGallery ? 'Hide Library' : 'Choose From Banner Library'}</span>
          </button>

          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-purple-brand/20 hover:bg-purple-brand/30 border border-purple-brand/50 text-xs font-display font-bold uppercase text-white cursor-pointer disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>+ Upload New</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleQuickUpload}
            className="hidden"
          />
        </div>
      </div>

      {uploadError && (
        <p className="text-[11px] text-status-danger font-bold">{uploadError}</p>
      )}

      {/* Live Selected Banner Preview */}
      {value && (
        <div className="relative w-full max-w-md aspect-[16/9] rounded-xl overflow-hidden bg-void-950 border border-void-700">
          <img
            src={value}
            alt="Selected match banner preview"
            className="w-full h-full object-cover"
          />
          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-void-950/85 border border-void-700 text-[10px] font-mono text-void-200">
            Selected Banner Preview
          </span>
        </div>
      )}

      {/* Inline Horizontal Thumbnail Strip / Expandable Gallery */}
      {(showGallery || allOptions.length > 0) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[10px] font-display font-bold uppercase text-void-400">
            <span className="flex items-center gap-1">
              <ImageIcon className="w-3 h-3 text-purple-bright" />
              <span>
                {showGallery
                  ? `Banner Library (${allOptions.length})`
                  : 'Quick Pick Banner'}
              </span>
            </span>
            {loading && <Loader2 className="w-3 h-3 animate-spin text-purple-bright" />}
          </div>

          <div
            className={
              showGallery
                ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5'
                : 'flex items-center gap-2.5 overflow-x-auto pb-1'
            }
          >
            {allOptions.map((item) => {
              const isSelected = value === item.imageUrl;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange(item.imageUrl)}
                  className={`group relative rounded-xl overflow-hidden border text-left transition-all cursor-pointer shrink-0 ${
                    showGallery ? 'w-full' : 'w-36'
                  } ${
                    isSelected
                      ? 'border-purple-bright ring-2 ring-purple-brand/50'
                      : 'border-void-700 hover:border-purple-brand/60'
                  }`}
                >
                  <div className="aspect-[16/9] bg-void-950 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="px-2 py-1 bg-void-900/95 flex items-center justify-between gap-1">
                    <span className="text-[10px] font-display font-bold text-void-200 truncate">
                      {item.title}
                    </span>
                    {isSelected && <Check className="w-3 h-3 text-status-success shrink-0" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

