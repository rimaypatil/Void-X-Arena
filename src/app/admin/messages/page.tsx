'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Mail,
  RefreshCw,
  CheckCircle2,
  Clock,
  Trash2,
  Copy,
  Check,
  Inbox,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';

interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  message: string;
  status: 'unread' | 'resolved';
  createdAt: string;
}

export default function AdminMessagesPage() {
  const { accessToken } = useAuth();
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'UNREAD' | 'RESOLVED'>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchMessages = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/contact-messages', {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.data?.messages)) {
        setMessages(json.data.messages);
        setUnreadCount(Number(json.data.unreadCount || 0));
      }
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  const handleToggleStatus = async (item: ContactMessageItem) => {
    if (!accessToken || busyId) return;
    const nextStatus = item.status === 'unread' ? 'resolved' : 'unread';
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/v1/admin/contact-messages/${item.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (json.success) {
        await fetchMessages();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: ContactMessageItem) => {
    if (!accessToken || busyId) return;
    if (!confirm(`Delete message from "${item.name}"?`)) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/v1/admin/contact-messages/${item.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = await res.json();
      if (json.success) {
        await fetchMessages();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyEmail = async (id: string, email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const filtered = messages.filter((m) => {
    if (filter === 'UNREAD') return m.status === 'unread';
    if (filter === 'RESOLVED') return m.status === 'resolved';
    return true;
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-display font-black text-void-100 uppercase tracking-tight">
              Support Inbox &amp; Messages
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="text-xs text-void-400 mt-1">
            Messages submitted from the public Contact Us page (/contact).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-void-950 border border-void-700 p-1 rounded-xl">
            {(['ALL', 'UNREAD', 'RESOLVED'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 text-xs font-display font-bold uppercase rounded-lg transition-colors ${
                  filter === tab
                    ? 'bg-purple-brand text-white shadow-purple-sm'
                    : 'text-void-400 hover:text-void-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchMessages}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Messages List */}
      {loading ? (
        <div className="py-16 text-center text-void-400 font-mono text-xs">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-purple-bright" />
          Loading Support Messages...
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center bg-void-900 border border-void-700 rounded-2xl space-y-2">
          <Inbox className="w-8 h-8 text-void-500 mx-auto" />
          <p className="text-xs font-mono text-void-400">
            No {filter === 'ALL' ? '' : filter.toLowerCase() + ' '}messages found.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isUnread = item.status === 'unread';
            return (
              <div
                key={item.id}
                className={`rounded-2xl bg-void-900 border p-4 sm:p-5 space-y-3 transition-colors ${
                  isUnread ? 'border-purple-brand/60 shadow-purple-sm' : 'border-void-700/80'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-void-800 pb-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-sm text-white">
                        {item.name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-display font-bold uppercase ${
                          isUnread
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-status-success/20 text-status-success border border-status-success/40'
                        }`}
                      >
                        {isUnread ? (
                          <Clock className="w-3 h-3" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        <span>{isUnread ? 'Unread' : 'Resolved'}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-xs text-void-300">
                      <a
                        href={`mailto:${item.email}`}
                        className="inline-flex items-center gap-1 text-purple-bright hover:underline break-all"
                      >
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.email}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyEmail(item.id, item.email)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-void-800 border border-void-700 text-[10px] font-mono text-void-300 hover:text-white"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="w-3 h-3 text-status-success" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <span className="text-[11px] font-mono text-void-400">
                        • {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleToggleStatus(item)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-display font-bold uppercase transition-colors disabled:opacity-50 ${
                        isUnread
                          ? 'bg-status-success/20 hover:bg-status-success/30 text-status-success border border-status-success/40'
                          : 'bg-void-800 hover:bg-void-750 text-void-200 border border-void-700'
                      }`}
                    >
                      {isUnread ? 'Mark as Resolved' : 'Mark Unread'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleDelete(item)}
                      className="p-2 rounded-lg bg-void-800 hover:bg-status-danger/20 text-void-400 hover:text-status-error border border-void-700 transition-colors disabled:opacity-50"
                      title="Delete Message"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-void-200 leading-relaxed whitespace-pre-wrap break-words">
                  {item.message}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

