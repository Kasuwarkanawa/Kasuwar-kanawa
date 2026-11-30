import React, { useMemo, useState } from 'react';
import { Sparkles, Search, Eye, EyeOff, Tag, TrendingUp, PackageCheck } from 'lucide-react';
import { Product } from '../types';
import { marketplaceApi } from '../utils/marketplaceApi';

interface SpecialOffersDashboardProps {
  products: Product[];
  onProductUpdated: (product: Product) => void;
  onEditProduct: (product: Product) => void;
  onEditDiscount: (product: Product) => void;
  onAddProduct: () => void;
}

export const SpecialOffersDashboard: React.FC<SpecialOffersDashboardProps> = ({
  products, onProductUpdated, onEditProduct, onEditDiscount, onAddProduct,
}) => {
  const [search, setSearch] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const offers = useMemo(() => products.filter((product) => product.isSpecialOffer), [products]);
  const activeOffers = offers.filter((product) => product.price > 0 && (product.discountPercentage || 0) > 0);
  const totalSavings = offers.reduce((sum, product) => sum + Math.max(0, (product.originalPrice || product.price) - product.price), 0);
  const visibleOffers = offers.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase()) ||
    product.category.toLowerCase().includes(search.toLowerCase())
  );

  const toggleOffer = async (product: Product) => {
    setSavingId(product.id);
    try {
      const updated = await marketplaceApi.adminProducts.update(product.id, { isSpecialOffer: !product.isSpecialOffer });
      onProductUpdated(updated);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unable to update Special Offer status.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section className="special-offers-admin space-y-4">
      <style>{`
        @keyframes offerGlow { 0%,100% { box-shadow: 0 0 18px rgba(217,70,239,.12), inset 0 0 14px rgba(251,191,36,.05); } 50% { box-shadow: 0 0 28px rgba(217,70,239,.3), inset 0 0 18px rgba(251,191,36,.1); } }
        @keyframes offerShimmer { from { transform: translateX(-130%) skewX(-18deg); } to { transform: translateX(230%) skewX(-18deg); } }
        @keyframes offerFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        .special-offers-admin .offer-vfx { position: relative; overflow: hidden; animation: offerGlow 3.8s ease-in-out infinite; }
        .special-offers-admin .offer-vfx:after { content: ''; position: absolute; inset: 0 auto 0 -35%; width: 24%; pointer-events: none; background: linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent); animation: offerShimmer 5s ease-in-out infinite; }
        .special-offers-admin .offer-spark { animation: offerFloat 2.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .special-offers-admin .offer-vfx, .special-offers-admin .offer-vfx:after, .special-offers-admin .offer-spark { animation: none !important; } }
      `}</style>

      <div className="offer-vfx rounded-2xl bg-gradient-to-r from-[#24103f] via-[#75145f] to-[#b45309] p-5 text-white">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-[.18em]">
              <Sparkles className="offer-spark h-3.5 w-3.5 text-amber-200" /> VFX promotion studio
            </div>
            <h2 className="text-xl font-black sm:text-2xl">Special Offers Control Center</h2>
            <p className="mt-1 max-w-xl text-xs text-white/80">Manage featured deals and publish selected products into the animated storefront offer showcase.</p>
          </div>
          <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-center backdrop-blur">
            <Sparkles className="mx-auto mb-1 h-6 w-6 text-amber-200" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Showcase effects</span>
            <span className="block text-xs font-black">Glow · Shimmer · Spark</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-fuchsia-100 bg-gradient-to-br from-fuchsia-50 to-white p-3"><Sparkles className="mb-2 h-5 w-5 text-fuchsia-600" /><p className="text-[10px] font-bold uppercase text-slate-500">Selected offers</p><strong className="text-2xl text-slate-900">{offers.length}</strong></div>
        <div className="rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-3"><Eye className="mb-2 h-5 w-5 text-emerald-600" /><p className="text-[10px] font-bold uppercase text-slate-500">Discounted offers</p><strong className="text-2xl text-slate-900">{activeOffers.length}</strong></div>
        <div className="rounded-xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-3"><TrendingUp className="mb-2 h-5 w-5 text-amber-600" /><p className="text-[10px] font-bold uppercase text-slate-500">Potential savings</p><strong className="text-xl text-slate-900">₦{totalSavings.toLocaleString()}</strong></div>
        <div className="rounded-xl border border-sky-100 bg-gradient-to-br from-sky-50 to-white p-3"><PackageCheck className="mb-2 h-5 w-5 text-sky-600" /><p className="text-[10px] font-bold uppercase text-slate-500">All products</p><strong className="text-2xl text-slate-900">{products.length}</strong></div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div><h3 className="text-sm font-black text-slate-900">Offer product manager</h3><p className="text-[11px] text-slate-500">Add a product here, then enable its Special Offers switch in the product form.</p></div>
        <button type="button" onClick={onAddProduct} className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-fuchsia-700 to-amber-600 px-4 py-2 text-xs font-black text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"><Sparkles className="h-4 w-4" /> Add offer product</button>
        <label className="flex min-w-[190px] flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 sm:max-w-xs"><Search className="h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search offer products…" className="w-full bg-transparent text-xs outline-none" /></label>
      </div>

      {visibleOffers.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-fuchsia-200 bg-fuchsia-50/50 px-5 py-10 text-center">
          <Sparkles className="mx-auto mb-3 h-9 w-9 text-fuchsia-500" />
          <h3 className="text-sm font-black text-slate-800">No Special Offers selected yet</h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">Open Products → Add Product and enable “Add to Special Offers”, or edit an existing product to feature it here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visibleOffers.map((product) => (
            <article key={product.id} className="offer-vfx rounded-2xl border border-fuchsia-200 bg-gradient-to-br from-white via-fuchsia-50/60 to-amber-50 p-3">
              <div className="relative z-10 flex gap-3">
                <img src={product.image} alt={product.name} className="h-24 w-24 shrink-0 rounded-xl border border-white bg-white object-cover shadow-sm" />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-1"><span className="rounded-full bg-fuchsia-700 px-2 py-0.5 text-[9px] font-black text-white">SPECIAL OFFER</span><span className="rounded-full bg-amber-200 px-2 py-0.5 text-[9px] font-black text-amber-950">{product.discountPercentage || 0}% OFF</span></div>
                  <h4 className="line-clamp-2 text-xs font-black text-slate-900">{product.name}</h4>
                  <p className="mt-1 text-[10px] text-slate-500">{product.category}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2"><strong className="text-sm text-fuchsia-800">₦{product.price.toLocaleString()}</strong>{(product.originalPrice || 0) > product.price && <span className="text-[10px] text-slate-400 line-through">₦{product.originalPrice.toLocaleString()}</span>}</div>
                </div>
              </div>
              <div className="relative z-10 mt-3 flex flex-wrap gap-2 border-t border-fuchsia-100 pt-3">
                <button type="button" onClick={() => onEditProduct(product)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-700">Edit product</button>
                <button type="button" onClick={() => onEditDiscount(product)} className="inline-flex items-center gap-1 rounded-lg bg-fuchsia-700 px-3 py-2 text-[10px] font-bold text-white"><Tag className="h-3 w-3" /> Price / discount</button>
                <button type="button" disabled={savingId === product.id} onClick={() => void toggleOffer(product)} className="ml-auto inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-2 text-[10px] font-bold text-red-600 disabled:opacity-50"><EyeOff className="h-3 w-3" /> {savingId === product.id ? 'Saving…' : 'Remove offer'}</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
