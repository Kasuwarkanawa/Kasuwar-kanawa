import React from 'react';
import { Sparkles, Clock3 } from 'lucide-react';
import { Product } from '../types';
import { ProductCard } from './ProductCard';

interface NewProductsSectionProps {
  products: Product[];
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onViewDetails?: (product: Product) => void;
}

export const NewProductsSection: React.FC<NewProductsSectionProps> = ({
  products,
  onAddToCart,
  onBuyNow,
  onViewDetails,
}) => {
  if (products.length === 0) return null;
  return (
    <section id="new-products-section" className="mx-auto my-10 w-full max-w-[1440px] px-3 sm:px-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-block h-7 w-1.5 rounded-full bg-[#d6b45f]" />
            <h2 className="flex items-center gap-2 text-xl font-black tracking-tight text-slate-950 sm:text-2xl">
              <span>Latest Products</span>
              <Sparkles className="h-5 w-5 text-emerald-700" />
            </h2>
          </div>
          <p className="ml-4.5 mt-0.5 text-xs font-medium text-slate-500 sm:text-sm">
            Sabbin kayayyaki — suna nan na awanni 24 kafin su koma All Products
          </p>
        </div>
        <div className="hidden shrink-0 items-center gap-1.5 rounded-full border border-emerald-100 bg-white px-3 py-1.5 text-xs font-bold text-[#075b31] shadow-sm sm:flex">
          <Clock3 className="h-3.5 w-3.5" />
          <span>Featured for 24 hours</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-3">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onAddToCart={onAddToCart}
            onBuyNow={onBuyNow}
            onViewDetails={onViewDetails}
          />
        ))}
      </div>
    </section>
  );
};
