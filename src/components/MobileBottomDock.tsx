import React, { useState } from 'react';
import { Home, ShoppingCart, MessageCircle, UserRound } from 'lucide-react';

interface MobileBottomDockProps {
  cartCount: number;
  onHome: () => void;
  onOpenCart: () => void;
  onChat: () => void;
  onOpenAccount: () => void;
}

export const MobileBottomDock: React.FC<MobileBottomDockProps> = ({
  cartCount, onHome, onOpenCart, onChat, onOpenAccount,
}) => {
  const [active, setActive] = useState('home');
  const activate = (tab: string, action: () => void) => {
    setActive(tab);
    action();
  };

  return (
    <>
      <style>{`
        @keyframes kkCartFloatPulse {
          0%,100% { transform: translateY(0) scale(1); box-shadow: 0 10px 24px rgba(245,158,11,.5); }
          50% { transform: translateY(-6px) scale(1.07); box-shadow: 0 16px 32px rgba(251,191,36,.75); }
        }
        .kk-dock-cart { animation: kkCartFloatPulse 2.4s ease-in-out infinite; }
        .kk-dock-item:hover .kk-dock-icon, .kk-dock-item:focus-visible .kk-dock-icon { transform: translateY(-4px) scale(1.06); }
        .kk-dock-icon { transition: transform .25s ease, box-shadow .25s ease; }
        @media (prefers-reduced-motion: reduce) { .kk-dock-cart { animation: none !important; } .kk-dock-icon { transition: none !important; } }
      `}</style>
      <nav aria-label="Mobile quick navigation" className="fixed inset-x-0 bottom-0 z-[70] flex items-end justify-around border-t border-white/15 bg-[rgba(5,44,22,.97)] px-2 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 text-white shadow-[0_-8px_28px_rgba(0,0,0,.24)] backdrop-blur-xl md:hidden">
        <button type="button" onClick={() => activate('home', onHome)} className={`kk-dock-item flex min-w-0 flex-col items-center gap-1.5 text-[11px] font-extrabold transition-colors ${active === 'home' ? 'text-emerald-300' : 'text-[#CFE3D7]'}`} aria-label="Home">
          <span className="kk-dock-icon grid h-[50px] w-[50px] place-items-center overflow-hidden rounded-2xl border border-white/25 bg-gradient-to-br from-emerald-600 to-emerald-400 shadow-lg"><Home className="h-6 w-6 stroke-white" /></span>
          <span>Home</span>
        </button>
        <button type="button" onClick={() => activate('cart', onOpenCart)} className="kk-dock-item -mt-5 flex min-w-0 flex-col items-center gap-1.5 text-[12px] font-black text-amber-200" aria-label={`Cart, ${cartCount} items`}>
          <span className="kk-dock-icon kk-dock-cart relative grid h-[66px] w-[66px] place-items-center rounded-[22px] border-2 border-amber-100 bg-gradient-to-br from-amber-600 to-amber-300 shadow-xl"><ShoppingCart className="h-8 w-8 stroke-[2.5] text-[#06381C]" />{cartCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-amber-100 bg-rose-600 px-1 text-[10px] font-black text-white">{cartCount > 99 ? '99+' : cartCount}</span>}</span>
          <span>Cart</span>
        </button>
        <button type="button" onClick={() => activate('chat', onChat)} className={`kk-dock-item flex min-w-0 flex-col items-center gap-1.5 text-[11px] font-extrabold transition-colors ${active === 'chat' ? 'text-cyan-300' : 'text-[#CFE3D7]'}`} aria-label="Chat">
          <span className="kk-dock-icon grid h-[50px] w-[50px] place-items-center rounded-2xl border border-white/25 bg-gradient-to-br from-cyan-700 to-cyan-400 shadow-lg"><MessageCircle className="h-6 w-6 stroke-white" /></span>
          <span>Chat</span>
        </button>
        <button type="button" onClick={() => activate('account', onOpenAccount)} className={`kk-dock-item flex min-w-0 flex-col items-center gap-1.5 text-[11px] font-extrabold transition-colors ${active === 'account' ? 'text-purple-300' : 'text-[#CFE3D7]'}`} aria-label="Account">
          <span className="kk-dock-icon grid h-[50px] w-[50px] place-items-center rounded-2xl border border-white/25 bg-gradient-to-br from-violet-700 to-purple-400 shadow-lg"><UserRound className="h-6 w-6 stroke-white" /></span>
          <span>Account</span>
        </button>
      </nav>
    </>
  );
};
