import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Check, RefreshCw, X } from 'lucide-react';
import { User } from '../types';
import { marketplaceApi } from '../utils/marketplaceApi';

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  readAt?: string | null;
  createdAt: string;
};

type Props = { user: User };

const formatDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recently' : date.toLocaleString();
};

export const NotificationCenter: React.FC<Props> = ({ user }) => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const unreadCount = useMemo(() => items.filter(item => !item.readAt).length, [items]);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const next = await marketplaceApi.notifications.list();
      setItems(Array.isArray(next) ? next : []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { void load(true); }, 30000);
    return () => window.clearInterval(timer);
  }, [load, user.id]);

  const markRead = async (id: string) => {
    setBusyId(id);
    try {
      const updated = await marketplaceApi.notifications.markRead(id);
      setItems(current => current.map(item => item.id === id ? { ...item, readAt: updated.readAt || new Date().toISOString() } : item));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark notification as read.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        aria-controls="kk-notification-panel"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#06381C]/15 text-[#06381C] transition hover:bg-emerald-50"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f68b1e] px-1 text-[10px] font-black text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>

      {open && (
        <section id="kk-notification-panel" aria-label="Notifications" className="absolute right-0 top-full z-[70] mt-2 w-[min(92vw,380px)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div><h2 className="text-sm font-black text-slate-900">Notifications</h2><p className="text-[11px] text-slate-500">{unreadCount} unread</p></div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => void load()} aria-label="Refresh notifications" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close notifications" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
            </div>
          </div>
          {error && <p role="alert" className="px-4 py-2 text-xs font-semibold text-red-700">{error}</p>}
          <div className="max-h-[min(65vh,460px)] overflow-y-auto">
            {loading && items.length === 0 ? <p className="px-4 py-8 text-center text-sm text-slate-500">Loading notifications…</p>
              : items.length === 0 ? <p className="px-4 py-8 text-center text-sm text-slate-500">You have no notifications yet.</p>
              : items.map(item => (
                <article key={item.id} className={`border-b border-slate-100 px-4 py-3 last:border-0 ${item.readAt ? 'bg-white' : 'bg-emerald-50/70'}`}>
                  <div className="flex items-start gap-3">
                    <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.readAt ? 'bg-slate-300' : 'bg-emerald-600'}`} />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                      <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">{item.message}</p>
                      <p className="mt-2 text-[10px] text-slate-400">{formatDate(item.createdAt)}</p>
                    </div>
                    {!item.readAt && <button type="button" disabled={busyId === item.id} onClick={() => void markRead(item.id)} aria-label={`Mark ${item.title} as read`} className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"><Check className="h-4 w-4" /></button>}
                  </div>
                </article>
              ))}
          </div>
        </section>
      )}
    </div>
  );
};
