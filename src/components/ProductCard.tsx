import React, { useState } from 'react';
import { Star, ShoppingCart, Zap, Check, Eye, BadgeCheck, Heart, PackageCheck } from 'lucide-react';
import { Product } from '../types';
import { formatPrice } from '../utils/format';
import { ImagePreview } from './ImagePreview';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onViewDetails?: (product: Product) => void;
  compact?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product, onAddToCart, onBuyNow, onViewDetails, compact = false,
}) => {
  const [imageError, setImageError] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [addedAnimation, setAddedAnimation] = useState(false);
  const [saved, setSaved] = useState(false);
  const isOutOfStock = product.stockQuantity === 0 || product.stockLeft === 0 || product.inStock === false;
  const hasDiscount = product.discountPercentage > 0 && product.originalPrice > product.price;

  const handleAdd = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (isOutOfStock) return;
    if (product.colors?.length) {
      onViewDetails?.(product);
      return;
    }
    onAddToCart(product);
    setAddedAnimation(true);
    window.setTimeout(() => setAddedAnimation(false), 1200);
  };

  const handleBuy = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (isOutOfStock) return;
    if (product.colors?.length) {
      onViewDetails?.(product);
      return;
    }
    onBuyNow(product);
  };

  return (
    <article
      onClick={() => onViewDetails?.(product)}
      className="kk-product-card group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-lg"
    >
      <div className={`relative w-full overflow-hidden bg-white ${compact ? 'aspect-[4/3]' : 'aspect-square'}`}>
        {hasDiscount && (
          <span className="absolute left-2 top-2 z-10 rounded-sm bg-[#e53935] px-2 py-1 text-[10px] font-black text-white shadow-sm">
            -{product.discountPercentage}%
          </span>
        )}
        {product.isNew && <span className="absolute right-2 top-2 z-10 rounded-sm bg-[#06381C] px-2 py-1 text-[9px] font-black text-white">NEW</span>}
        {product.badge && !product.isNew && <span className="absolute right-2 top-2 z-10 rounded-sm bg-[#f68b1e] px-2 py-1 text-[9px] font-black text-white">{product.badge}</span>}
        <button
          type="button"
          onClick={(event) => { event.stopPropagation(); setSaved((value) => !value); }}
          aria-label={saved ? 'Remove from saved items' : 'Save product'}
          aria-pressed={saved}
          className="absolute right-2 bottom-2 z-10 rounded-full bg-white/95 p-2 text-slate-500 shadow-sm transition hover:text-rose-600"
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
        {!imageError ? (
          <img
            src={product.image}
            alt={product.name}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            loading="lazy"
            onClick={(event) => { event.stopPropagation(); setPreviewOpen(true); }}
            className="h-full w-full object-contain p-3 transition duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-slate-50 px-3 text-center text-slate-400">
            <PackageCheck className="h-8 w-8" />
            <span className="line-clamp-2 text-[10px] font-semibold">{product.name}</span>
          </div>
        )}
        {product.sellerVerified && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[8px] font-black text-emerald-800 shadow-sm">
            <BadgeCheck className="h-3 w-3" /> Verified
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col border-t border-slate-100 px-2.5 pb-2.5 pt-2.5 sm:px-3">
        <h3 className="line-clamp-2 min-h-[2.55em] text-[11px] font-medium leading-snug text-[#424242] transition group-hover:text-[#087a3e] sm:text-xs" title={product.name}>
          {product.name}
        </h3>
        <div className="mt-1.5 flex min-h-4 items-center gap-1">
          <span className="flex items-center text-[#f6a623]">
            {[...Array(5)].map((_, index) => (
              <Star key={index} className={`h-3 w-3 ${index < Math.floor(product.rating) ? 'fill-current' : index < product.rating ? 'fill-amber-200' : 'text-slate-200'}`} />
            ))}
          </span>
          <span className="text-[9px] font-bold text-slate-600">{product.rating || 'New'}</span>
          <span className="text-[9px] text-slate-400">({product.reviewsCount || 0})</span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
          <span className="text-[15px] font-black tracking-tight text-[#222] sm:text-base">{formatPrice(product.price)}</span>
          {product.originalPrice > product.price && (
            <span className="text-[10px] text-slate-400 line-through">{formatPrice(product.originalPrice)}</span>
          )}
        </div>
        <div className="mt-1 flex min-h-4 items-center gap-1 text-[9px] font-semibold">
          {isOutOfStock ? <span className="text-red-600">Out of stock</span> : product.sellerActive ? <span className="text-emerald-700">Seller active</span> : <span className="text-slate-500">Available to order</span>}
        </div>
        {!compact && (
          <div className="mt-auto grid grid-cols-2 gap-1.5 pt-2.5">
            <button type="button" onClick={handleAdd} disabled={isOutOfStock} className="inline-flex min-h-8 min-w-0 items-center justify-center gap-1 rounded-md bg-[#06381C] px-1.5 py-2 text-[10px] font-extrabold text-white transition hover:bg-[#087a3e] disabled:cursor-not-allowed disabled:opacity-40 sm:text-[11px]">
              {addedAnimation ? <><Check className="h-3.5 w-3.5" /> Added</> : <><ShoppingCart className="h-3.5 w-3.5" /> Add to cart</>}
            </button>
            <button type="button" onClick={handleBuy} disabled={isOutOfStock} className="inline-flex min-h-8 min-w-0 items-center justify-center gap-1 rounded-md border border-[#f68b1e] bg-white px-1.5 py-2 text-[10px] font-extrabold text-[#b95d08] transition hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-40 sm:text-[11px]">
              <Zap className="h-3.5 w-3.5" /> Buy now
            </button>
          </div>
        )}
      </div>
      <ImagePreview src={product.image} alt={product.name} isOpen={previewOpen} onClose={() => setPreviewOpen(false)} />
    </article>
  );
};
