'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Copy,
  Check,
  Trash2,
  RefreshCw,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

interface BannerAssetItem {
  id: string;
  title: string;
  imageUrl: string;
  storagePath: string | null;
  mimeType: string;
  fileSize: number;
  createdAt: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminBannersPage() {
  const { accessToken } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [banners, setBanners] = useState<BannerAssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchBanners = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/admin/banners/media', {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      const json = await res.json();
      if (json.success && json.data) {
        setBanners(Array.isArray(json.data.banners) ? json.data.banners : []);
      } else {
        setError(json.error?.message || 'Failed to load banner library.');
      }
    } catch {
      setError('Network error while loading banner library.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileSelect = (file: File | null) => {
    if (!file) return;
    setError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, PNG, and WEBP images are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Banner image must be 5 MB or smaller.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    if (!titleInput.trim()) {
      setTitleInput(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !accessToken) {
      setError('Please select a JPG, PNG, or WEBP image file first.');
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      if (titleInput.trim()) {
        formData.append('title', titleInput.trim());
      }

      const res = await fetch('/api/v1/admin/banners/media', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData,
      });
      const json = await res.json();
      if (json.success) {
        setSelectedFile(null);
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
        setTitleInput('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        await fetchBanners();
      } else {
        setError(json.error?.message || 'Banner upload failed.');
      }
    } catch {
      setError('Network error during banner upload.');
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string) => {
    if (!accessToken) return;
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/v1/admin/banners/media/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = await res.json();
      if (json.success) {
        setBanners((prev) => prev.filter((b) => b.id !== id));
      } else {
        setError(json.error?.message || 'Failed to delete banner.');
      }
    } catch {
      setError('Network error while deleting banner.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-purple-bright font-bold">
            Persistent Tournament Media
          </span>
          <h1 className="text-xl sm:text-2xl font-display font-black text-white uppercase tracking-tight">
            Banner Media Library
          </h1>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={fetchBanners}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
        >
          Refresh
        </Button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-status-danger/10 border border-status-danger/40 flex items-center gap-2 text-xs text-status-danger">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Card */}
      <form
        onSubmit={handleUpload}
        className="p-5 rounded-2xl bg-void-900 border border-void-750 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-void-800 pb-3">
          <Upload className="w-4 h-4 text-purple-bright" />
          <h2 className="text-sm font-display font-black uppercase text-white">
            Upload New Tournament Banner
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0] || null;
                handleFileSelect(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`p-6 rounded-xl border-2 border-dashed text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-purple-bright bg-purple-brand/10'
                  : 'border-void-700 hover:border-purple-brand/60 bg-void-950/60'
              }`}
            >
              <ImageIcon className="w-8 h-8 text-purple-bright mx-auto mb-2" />
              <p className="text-xs font-display font-bold uppercase text-white">
                {selectedFile
                  ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                  : 'Click or Drag & Drop Banner Image'}
              </p>
              <span className="text-[10px] font-mono text-void-400 block mt-1">
                JPG, PNG, or WEBP • Max 5 MB • Recommended 16:9
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
                className="hidden"
              />
            </div>

            <div>
              <label className="block text-[10px] font-display font-bold uppercase text-void-300 mb-1">
                Banner Title (Optional)
              </label>
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                className="w-full bg-void-950 border border-void-700 rounded-xl px-4 py-2.5 text-sm text-white focus:border-purple-brand outline-none"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={uploading}
              disabled={!selectedFile}
              icon={<Upload className="w-4 h-4" />}
              className="w-full sm:w-auto text-xs font-black uppercase shadow-purple-sm"
            >
              Upload Banner
            </Button>
          </div>

          <div className="lg:col-span-5">
            <span className="block text-[10px] font-display font-bold uppercase text-void-400 mb-1.5">
              Live 16:9 Preview
            </span>
            <div className="aspect-[16/9] rounded-xl overflow-hidden bg-void-950 border border-void-700 flex items-center justify-center">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Banner upload preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[11px] font-mono text-void-500">
                  No image selected
                </span>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* Gallery Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-display font-black uppercase text-white flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-purple-bright" />
          <span>Uploaded Banners ({banners.length})</span>
        </h2>

        {loading ? (
          <div className="p-12 text-center text-xs text-void-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-bright" />
            <span>Loading banner gallery...</span>
          </div>
        ) : banners.length === 0 ? (
          <div className="p-10 rounded-2xl bg-void-900 border border-void-750 text-center text-xs text-void-400">
            No custom banners uploaded yet. Upload your first banner above to use it across matches.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {banners.map((banner) => (
              <div
                key={banner.id}
                className="rounded-2xl bg-void-900 border border-void-750 overflow-hidden flex flex-col justify-between"
              >
                <div className="aspect-[16/9] bg-void-950 overflow-hidden">
                  <img
                    src={banner.imageUrl}
                    alt={banner.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-3.5 space-y-2.5">
                  <div>
                    <h3 className="font-display font-bold text-sm text-white truncate">
                      {banner.title}
                    </h3>
                    <div className="flex items-center justify-between text-[10px] font-mono text-void-400 mt-0.5">
                      <span>{formatBytes(banner.fileSize)}</span>
                      <span>{new Date(banner.createdAt).toLocaleDateString('en-IN')}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-void-800">
                    <button
                      type="button"
                      onClick={() => handleCopy(banner.id, banner.imageUrl)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-void-800 hover:bg-void-750 border border-void-700 text-[10px] font-display font-bold uppercase text-void-200 cursor-pointer"
                    >
                      {copiedId === banner.id ? (
                        <>
                          <Check className="w-3 h-3 text-status-success" />
                          <span className="text-status-success">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={deletingId === banner.id}
                      onClick={() => handleDelete(banner.id)}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-status-danger/10 hover:bg-status-danger/20 border border-status-danger/40 text-[10px] font-display font-bold uppercase text-status-danger cursor-pointer disabled:opacity-50"
                    >
                      {deletingId === banner.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Trash2 className="w-3 h-3" />
                      )}
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

