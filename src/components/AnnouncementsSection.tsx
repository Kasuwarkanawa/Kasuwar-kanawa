import React, { useState } from 'react';
import { Megaphone, Sparkles, AlertCircle, Info, X } from 'lucide-react';
import { Announcement } from '../types';

interface AnnouncementsSectionProps {
  announcements: Announcement[];
}

export const AnnouncementsSection: React.FC<AnnouncementsSectionProps> = ({ announcements }) => {
  const [isDismissed, setIsDismissed] = useState(false);
  // Keep one published broadcast strip on the homepage.
  const current = announcements[0];

  if (isDismissed || !current) return null;

  const palette = current.type === 'alert'
    ? { shell: 'from-rose-950 via-red-900 to-orange-900', badge: 'bg-rose-500 text-white', glow: 'bg-orange-300/20', text: 'text-rose-50', label: 'IMPORTANT ALERT' }
    : current.type === 'discount'
    ? { shell: 'from-fuchsia-950 via-pink-800 to-amber-700', badge: 'bg-amber-300 text-fuchsia-950', glow: 'bg-yellow-200/20', text: 'text-pink-50', label: 'SPECIAL OFFER' }
    : current.type === 'event'
    ? { shell: 'from-violet-950 via-purple-800 to-indigo-700', badge: 'bg-violet-300 text-violet-950', glow: 'bg-sky-200/20', text: 'text-violet-50', label: 'MARKET EVENT' }
    : { shell: 'from-sky-950 via-blue-900 to-cyan-800', badge: 'bg-cyan-300 text-sky-950', glow: 'bg-white/15', text: 'text-sky-50', label: 'ANNOUNCEMENT' };

  const Icon = current.type === 'alert' ? AlertCircle : current.type === 'discount' ? Sparkles : current.type === 'event' ? Megaphone : Info;

  const BroadcastMessage = () => (
    <>
      <span className="font-black">{current.title}</span>
      <span aria-hidden="true" className="opacity-80">✦</span>
      <span>{current.description}</span>
      <span aria-hidden="true" className="opacity-80">✦</span>
    </>
  );

  return (
    <section className="w-full px-0 py-2 sm:px-4" aria-label="Live marketplace broadcast">
      <div className={`relative flex min-h-[58px] w-full items-center gap-2 overflow-hidden border-y border-white/15 bg-gradient-to-r ${palette.shell} px-2 py-3 text-white shadow-lg sm:gap-3 sm:rounded-2xl sm:border sm:px-3`}>
        <div className={`pointer-events-none absolute -right-5 -top-10 h-28 w-28 rounded-full blur-2xl ${palette.glow}`} />
        <div className="relative z-10 flex shrink-0 items-center">
          <span className={`inline-flex max-w-[42vw] items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[9px] font-black tracking-wide shadow-md sm:max-w-none sm:px-3 sm:text-xs ${palette.badge}`}>
            <Icon className="h-4 w-4 shrink-0" />
            <span>{palette.label}</span>
          </span>
        </div>
        <div className="kasuwar-broadcast-window relative z-10">
          <div className={`kasuwar-broadcast-track text-xs font-bold sm:text-sm ${palette.text}`}>
            <div className="kasuwar-broadcast-group"><BroadcastMessage /></div>
            <div className="kasuwar-broadcast-group" aria-hidden="true"><BroadcastMessage /></div>
          </div>
        </div>
        <button type="button" onClick={() => setIsDismissed(true)} className="relative z-10 shrink-0 rounded-full bg-white/15 p-1.5 text-white transition hover:bg-white/25" title="Dismiss broadcast" aria-label="Dismiss broadcast">
          <X className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
};
