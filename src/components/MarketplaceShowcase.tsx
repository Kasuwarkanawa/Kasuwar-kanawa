import React from 'react';
import { ArrowRight, Plus, Star, Sparkles, TrendingUp, Clock3, ShoppingBag } from 'lucide-react';
import { Product } from '../types';
import { formatPrice } from '../utils/format';

interface Props {
  products: Product[];
  onAddToCart: (product: Product) => void;
  onViewDetails: (product: Product) => void;
}

interface ShelfProps {
  title: string;
  eyebrow?: string;
  products: Product[];
  tone: 'orange' | 'charcoal' | 'cream' | 'green';
  onAddToCart: (product: Product) => void;
  onViewDetails: (product: Product) => void;
  icon?: React.ReactNode;
}

const Shelf: React.FC<ShelfProps> = ({ title, eyebrow, products, tone, onAddToCart, onViewDetails, icon }) => {
  if (!products.length) return null;
  const toneClass = {
    orange: 'bg-[#f68b1e]',
    charcoal: 'bg-[#424242]',
    cream: 'bg-[#fff4e8]',
    green: 'bg-[#075b36]',
  }[tone];
  const headingClass = tone === 'cream' ? 'text-[#b96a16]' : 'text-white';
  return (
    <section className={`kk-market-shelf ${toneClass} mx-auto my-5 w-full max-w-[1440px] overflow-hidden rounded-2xl px-3 py-4 shadow-sm sm:my-7 sm:px-5 sm:py-5`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && <p className={`text-[9px] font-black uppercase tracking-[.18em] opacity-75 ${headingClass}`}>{eyebrow}</p>}
          <h2 className={`flex items-center gap-2 text-lg font-black leading-tight sm:text-2xl ${headingClass}`}>{icon}{title}</h2>
        </div>
        <button type="button" onClick={() => document.getElementById('all-products-section')?.scrollIntoView({ behavior: 'smooth' })} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#333] shadow-sm transition hover:scale-105" aria-label={`View all ${title}`}>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
      <div className="kk-shelf-track flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 sm:gap-3">
        {products.map((product) => (
          <ShelfProductCard key={product.id} product={product} onAddToCart={onAddToCart} onViewDetails={onViewDetails} />
        ))}
      </div>
    </section>
  );
};

interface ShelfProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onViewDetails: (product: Product) => void;
}

const ShelfProductCard: React.FC<ShelfProductCardProps> = ({ product, onAddToCart, onViewDetails }) => {
  const [imageFailed, setImageFailed] = React.useState(false);
  return (
    <article className="kk-shelf-card relative flex w-[min(44vw,210px)] shrink-0 snap-start flex-col overflow-hidden rounded-xl bg-white text-[#333] shadow-sm sm:w-[210px]">
      <button type="button" onClick={() => onViewDetails(product)} className="block w-full text-left">
        <div className="relative flex aspect-square items-center justify-center overflow-hidden border-b border-slate-100 bg-white p-2">
          {!imageFailed ? (
            <img src={product.image} alt={product.name} loading="lazy" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-lg bg-slate-50 px-3 text-center text-slate-400" role="img" aria-label={`Image unavailable for ${product.name}`}>
              <ShoppingBag className="h-8 w-8" />
              <span className="line-clamp-2 text-[10px] font-semibold">{product.name}</span>
            </div>
          )}
          {product.discountPercentage > 0 && <span className="absolute bottom-2 left-2 rounded bg-[#008a63] px-1.5 py-1 text-[9px] font-black text-white">-{product.discountPercentage}%</span>}
        </div>
        <div className="px-2.5 pt-2">
          <h3 className="line-clamp-2 min-h-[2.7em] text-[11px] leading-snug text-[#555] sm:text-xs">{product.name}</h3>
          <div className="mt-1 flex items-center gap-1 text-[10px] text-[#e58b20]"><Star className="h-3 w-3 fill-current" /><b className="text-[#333]">{product.rating || 'New'}</b><span className="text-slate-500">({product.reviewsCount || 0})</span></div>
          <p className="mt-1.5 text-sm font-black text-[#333] sm:text-base">{formatPrice(product.price)}</p>
          {product.originalPrice > product.price && <p className="mt-0.5 text-[10px] text-slate-500 line-through">{formatPrice(product.originalPrice)}</p>}
        </div>
      </button>
      <button type="button" onClick={() => onAddToCart(product)} aria-label={`Add ${product.name} to cart`} className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#303030] text-white shadow-md transition hover:bg-[#087a3e]"><Plus className="h-5 w-5" /></button>
      <button type="button" onClick={() => onViewDetails(product)} className="mx-2.5 mb-2 mt-auto rounded-md border border-[#087a3e] py-1.5 text-[10px] font-bold text-[#087a3e] hover:bg-emerald-50">View product</button>
    </article>
  );
};

export const MarketplaceShowcase: React.FC<Props> = ({ products, onAddToCart, onViewDetails }) => {
  if (!products.length) return null;
  const available = products.filter((product) => product.image && product.stockQuantity !== 0 && product.stockLeft !== 0 && product.inStock !== false);
  const deals = [...available]
    .filter((product) => product.discountPercentage > 0)
    .sort((a, b) => b.discountPercentage - a.discountPercentage)
    .slice(0, 12);
  const usedIds = new Set(deals.map((product) => product.id));
  const popular = [...available]
    .filter((product) => !usedIds.has(product.id))
    .sort((a, b) => (b.reviewsCount || 0) - (a.reviewsCount || 0) || (b.rating || 0) - (a.rating || 0))
    .slice(0, 12);
  popular.forEach((product) => usedIds.add(product.id));
  const topRated = [...available]
    .filter((product) => !usedIds.has(product.id) && (product.rating || 0) > 0)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviewsCount || 0) - (a.reviewsCount || 0))
    .slice(0, 12);
  return (
    <div className="kk-marketplace-showcase">
      <Shelf title="Deals you don't want to miss" eyebrow="Great prices, selected from live listings" products={deals} tone="orange" onAddToCart={onAddToCart} onViewDetails={onViewDetails} icon={<Sparkles className="h-5 w-5 text-white" />} />
      <Shelf title="Popular products" eyebrow="Other marketplace listings, ranked by customer activity" products={popular} tone="charcoal" onAddToCart={onAddToCart} onViewDetails={onViewDetails} icon={<TrendingUp className="h-5 w-5" />} />
      <Shelf title="Top rated products" eyebrow="Highly rated listings not shown above" products={topRated} tone="cream" onAddToCart={onAddToCart} onViewDetails={onViewDetails} icon={<Star className="h-5 w-5 text-[#b96a16]" />} />
    </div>
  );
};
