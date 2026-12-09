'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Megaphone, Send, Trash2, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT';
  isActive: boolean;
  createdAt: string;
}

export function AdminAnnouncementsPanel() {
  const { accessToken } = useAuth();
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<'NORMAL' | 'IMPORTANT' | 'URGENT'>('IMPORTANT');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const fetchAnnouncements = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/announcements', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.data?.announcements)) {
        setAnnouncements(json.data.announcements);
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !title.trim() || !message.trim()) return;

    setPublishing(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/v1/admin/announcements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ title: title.trim(), message: message.trim(), priority }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setTitle('');
        setMessage('');
        setFeedback({ type: 'ok', text: 'Announcement broadcasted to all users.' });
        await fetchAnnouncements();
      } else {
        setFeedback({ type: 'err', text: json.error?.message || 'Failed to publish announcement.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Network error.' });
    } finally {
      setPublishing(false);
    }
  };

  const handleDeactivate = async (id: string) => {
    if (!accessToken) return;
    const res = await fetch(`/api/v1/admin/announcements?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      await fetchAnnouncements();
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handlePublish}
        className="p-5 sm:p-6 rounded-2xl bg-void-900 border border-purple-brand/40 space-y-4 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-purple-bright" />
          <h2 className="font-display font-black text-sm uppercase tracking-wider text-white">
            Broadcast Announcement to All Users
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
              Announcement Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-void-800 border border-void-700 rounded-xl px-3 py-2 text-xs text-void-100 focus:outline-none focus:border-purple-brand"
            />
          </div>

          <div>
            <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as any)}
              className="w-full bg-void-800 border border-void-700 rounded-xl px-3 py-2 text-xs text-purple-bright font-display font-bold focus:outline-none focus:border-purple-brand"
            >
              <option value="NORMAL">NORMAL</option>
              <option value="IMPORTANT">IMPORTANT</option>
              <option value="URGENT">URGENT</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
            Message Body
          </label>
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full bg-void-800 border border-void-700 rounded-xl px-3 py-2 text-xs text-void-100 focus:outline-none focus:border-purple-brand"
          />
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              feedback.type === 'ok'
                ? 'bg-status-success/10 border-status-success/40 text-status-success'
                : 'bg-status-danger/10 border-status-danger/40 text-status-danger'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="md"
          loading={publishing}
          icon={<Send className="w-4 h-4" />}
          className="text-xs font-black shadow-purple-sm"
        >
          Publish Global Announcement
        </Button>
      </form>

      {/* Existing Announcements List */}
      <div className="p-5 rounded-2xl bg-void-900 border border-void-750 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-200">
            Broadcast History ({announcements.length})
          </h3>
          <button
            type="button"
            onClick={fetchAnnouncements}
            className="p-1.5 rounded-lg bg-void-800 text-void-300 border border-void-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {announcements.length === 0 && !loading && (
          <p className="text-xs text-void-400">No announcements published yet.</p>
        )}

        <div className="space-y-2.5">
          {announcements.map((a) => (
            <div
              key={a.id}
              className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                a.isActive ? 'bg-void-850 border-void-700' : 'bg-void-950/60 border-void-800 opacity-60'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[9px] font-display font-black uppercase px-2 py-0.5 rounded bg-purple-brand/20 text-purple-bright border border-purple-brand/40">
                    {a.priority}
                  </span>
                  <span className="text-[9px] font-mono uppercase text-void-400">
                    {a.isActive ? 'ACTIVE' : 'DEACTIVATED'}
                  </span>
                  <span className="text-[10px] font-mono text-void-500">
                    {new Date(a.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="font-display font-bold text-xs text-white">{a.title}</p>
                <p className="text-xs text-void-300">{a.message}</p>
              </div>

              {a.isActive && (
                <button
                  type="button"
                  onClick={() => handleDeactivate(a.id)}
                  className="p-1.5 rounded-lg bg-void-800 hover:bg-status-danger/20 text-void-400 hover:text-status-danger border border-void-700 shrink-0"
                  title="Deactivate announcement"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

