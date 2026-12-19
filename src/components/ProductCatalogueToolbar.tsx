import React from 'react';
import { SlidersHorizontal, RotateCcw } from 'lucide-react';

export type CatalogueSort = 'recommended' | 'newest' | 'price-low' | 'price-high' | 'rating';
export interface CatalogueFilters {
  sort: CatalogueSort;
  availability: 'all' | 'in-stock';
  subcategoryId: string;
  minRating: number;
  minPrice: string;
  maxPrice: string;
}
interface ProductCatalogueToolbarProps {
  filters: CatalogueFilters;
  onChange: (filters: CatalogueFilters) => void;
  resultCount: number;
  subcategories?: Array<{ id: string; name: string }>;
}
export const ProductCatalogueToolbar: React.FC<ProductCatalogueToolbarProps> = ({ filters, onChange, resultCount, subcategories = [] }) => {
  const update = (patch: Partial<CatalogueFilters>) => onChange({ ...filters, ...patch });
  const reset = () => onChange({ sort: 'recommended', availability: 'all', subcategoryId: '', minRating: 0, minPrice: '', maxPrice: '' });
  const hasFilters = filters.availability !== 'all' || filters.subcategoryId !== '' || filters.minRating > 0 || filters.minPrice !== '' || filters.maxPrice !== '' || filters.sort !== 'recommended';
  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4" aria-label="Product catalogue filters">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><SlidersHorizontal className="h-4 w-4 text-[#087a3e]" /> Filter and sort</div>
        <span className="text-xs font-semibold text-slate-500" aria-live="polite">{resultCount} products</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <label className="min-w-0 text-[11px] font-bold text-slate-600">Sort by
          <select value={filters.sort} onChange={e => update({ sort: e.target.value as CatalogueSort })} className="mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800">
            <option value="recommended">Recommended</option><option value="newest">Newest first</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="rating">Top rated</option>
          </select>
        </label>
        <label className="min-w-0 text-[11px] font-bold text-slate-600">Availability
          <select value={filters.availability} onChange={e => update({ availability: e.target.value as CatalogueFilters['availability'] })} className="mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800">
            <option value="all">All products</option><option value="in-stock">In stock only</option>
          </select>
        </label>
        <label className="min-w-0 text-[11px] font-bold text-slate-600">Subcategory
          <select value={filters.subcategoryId} onChange={e => update({ subcategoryId: e.target.value })} className="mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800">
            <option value="">All subcategories</option>{subcategories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="min-w-0 text-[11px] font-bold text-slate-600">Minimum rating
          <select value={String(filters.minRating)} onChange={e => update({ minRating: Number(e.target.value) })} className="mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800">
            <option value="0">Any rating</option><option value="3">3 stars & up</option><option value="4">4 stars & up</option><option value="5">5 stars</option>
          </select>
        </label>
        <label className="min-w-0 text-[11px] font-bold text-slate-600">Minimum price (₦)
          <input inputMode="numeric" type="number" min="0" value={filters.minPrice} onChange={e => update({ minPrice: e.target.value })} placeholder="No minimum" className="mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800" />
        </label>
        <label className="min-w-0 text-[11px] font-bold text-slate-600">Maximum price (₦)
          <input inputMode="numeric" type="number" min="0" value={filters.maxPrice} onChange={e => update({ maxPrice: e.target.value })} placeholder="No maximum" className="mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800" />
        </label>
      </div>
      {hasFilters && <button type="button" onClick={reset} className="mt-3 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[#087a3e] hover:bg-emerald-50"><RotateCcw className="h-3.5 w-3.5" /> Reset filters</button>}
    </div>
  );
};
