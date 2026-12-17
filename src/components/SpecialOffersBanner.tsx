import React from 'react';
import { Clock3, Flame, Gift, Sparkles } from 'lucide-react';
import { Product } from '../types';

interface SpecialOffersBannerProps {
  products: Product[];
  onViewDetails: (product: Product) => void;
}

interface OfferProductImageProps {
  src: string;
  name: string;
}

const OfferProductImage: React.FC<OfferProductImageProps> = ({ src, name }) => {
  const [failed, setFailed] = React.useState(false);

  return (
    <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-white/20 bg-white">
      {!failed ? (
        <img
          src={src}
          alt={name}
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <span role="img" aria-label={`Image unavailable for ${name}`} className="flex h-full w-full flex-col items-center justify-center gap-1 bg-slate-50 px-1 text-center text-slate-400">
          <Gift className="h-6 w-6" />
          <span className="line-clamp-2 text-[8px] font-semibold">{name}</span>
        </span>
      )}
      <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded-md bg-red-600 px-1.5 py-0.5 text-[9px] font-black text-white shadow">
        <Flame className="h-3 w-3" /> DEAL
      </span>
    </span>
  );
};

export const SpecialOffersBanner: React.FC<SpecialOffersBannerProps> = ({ products, onViewDetails }) => {
  if (!products.length) return null;

  return (
    <section id="special-offers-section" className="special-offers-vfx mx-auto my-8 w-full max-w-[1440px] px-3 sm:px-6">
      <style>{`
        @keyframes publicOfferGlow { 0%,100% { box-shadow: 0 0 24px rgba(251,191,36,.16); } 50% { box-shadow: 0 0 42px rgba(217,70,239,.28); } }
        @keyframes publicOfferSweep { from { transform: translateX(-140%) skewX(-20deg); } to { transform: translateX(320%) skewX(-20deg); } }
        .special-offers-vfx .offer-panel { animation: publicOfferGlow 4s ease-in-out infinite; }
        .special-offers-vfx .offer-deal { position: relative; overflow: hidden; }
        .special-offers-vfx .offer-deal:after { content: ''; position: absolute; inset: 0 auto 0 -35%; width: 22%; pointer-events: none; background: linear-gradient(90deg,transparent,rgba(255,255,255,.22),transparent); animation: publicOfferSweep 5.5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .special-offers-vfx .offer-panel, .special-offers-vfx .offer-deal:after { animation: none !important; } }
      `}</style>
      <div className="offer-panel relative isolate overflow-hidden rounded-[26px] border border-amber-300/50 bg-gradient-to-br from-[#2b1608] via-[#78320c] to-[#0b6846] p-4 text-white shadow-[0_18px_55px_rgba(120,50,12,.28)] sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-amber-300/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/4 h-48 w-48 rounded-full bg-emerald-300/20 blur-3xl" />
        <div className="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-amber-300 text-amber-950 shadow-lg ring-4 ring-amber-200/20">
              <Gift className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black uppercase tracking-wide text-amber-100 sm:text-2xl">Special Offers</h2>
                <Sparkles className="h-5 w-5 animate-spin text-yellow-200" style={{ animationDuration: '5s' }} />
              </div>
              <p className="text-xs font-semibold text-amber-100/90 sm:text-sm">Limited-time deals — grab yours before the offer ends!</p>
            </div>
          </div>
          <span className="inline-flex animate-pulse items-center gap-1.5 rounded-full border border-red-200/40 bg-red-600 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white shadow-lg sm:text-xs">
            <Clock3 className="h-3.5 w-3.5" /> Limited Time
          </span>
        </div>
        <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {products.slice(0, 6).map((product) => (
            <button key={product.id} type="button" onClick={() => onViewDetails(product)}
              className="offer-deal group flex min-w-0 items-center gap-3 rounded-2xl border border-white/20 bg-black/20 p-3 text-left shadow-lg backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-amber-200 hover:bg-black/30 hover:shadow-2xl">
              <OfferProductImage src={product.image} name={product.name} />
              <span className="min-w-0 flex-1">
                <span className="block line-clamp-2 text-sm font-black text-white">{product.name}</span>
                <span className="mt-1 block text-xs font-bold text-amber-200">{product.discountPercentage > 0 ? `${product.discountPercentage}% OFF` : 'SPECIAL PRICE'}</span>
                <span className="mt-1 block text-sm font-black text-white">₦{Number(product.price || 0).toLocaleString('en-NG')}</span>
                <span className="mt-1 inline-block text-[10px] font-black uppercase tracking-wider text-amber-200 underline decoration-amber-300 underline-offset-2">View offer</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
