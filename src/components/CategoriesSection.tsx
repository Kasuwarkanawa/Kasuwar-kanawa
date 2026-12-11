import React from 'react';
import { Smartphone, Headphones, Shirt, Sparkles, Flame, Home, UtensilsCrossed, Watch, Building, ArrowRight, Grid3X3, ShoppingBasket } from 'lucide-react';
import { CATEGORIES } from '../data/products';
import { db } from '../db/database';
import { Product } from '../types';

interface Props {
  selectedCategory: string | null;
  onSelectCategory: (id: string) => void;
  products: Product[];
}

const ICONS: Record<string, React.ElementType> = {
  Smartphone, Headphones, Shirt, Sparkles, Flame, Home, UtensilsCrossed, Watch, Building, ShoppingBasket,
};

const PASTELS = [
  'bg-[#DCEEFF] text-[#2563a8]',
  'bg-[#FADBD8] text-[#a43f53]',
  'bg-[#FDEBD0] text-[#98621b]',
  'bg-[#FCF3CF] text-[#9b7a12]',
  'bg-[#e5f2df] text-[#28723c]',
  'bg-[#eee6fb] text-[#6944a0]',
];

export const CategoriesSection: React.FC<Props> = ({ selectedCategory, onSelectCategory, products }) => {
  const saved = db.getCategories();

  // Keep every built-in category visible, including empty categories, and append
  // categories created by the admin so none are silently hidden from the storefront.
  const all = [
    ...CATEGORIES.map((defaultCategory) =>
      saved.find((savedCategory) => savedCategory.id === defaultCategory.id) || defaultCategory
    ),
    ...saved.filter((savedCategory) => !CATEGORIES.some((defaultCategory) => defaultCategory.id === savedCategory.id)),
  ];

  return (
    <section id="categories-section" className="contents">
      <div className="mx-auto mb-4 mt-6 flex w-full max-w-[1440px] items-end justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[.22em] text-[#087a3e]">Explore the marketplace</p>
          <h2 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Shop by category</h2>
          <p className="mt-1 text-sm text-slate-500">Find products from trusted sellers across Arewa</p>
        </div>
        <button
          type="button"
          onClick={() => onSelectCategory('all')}
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-emerald-100 bg-white px-3 py-2.5 text-xs font-extrabold text-[#13622B] shadow-sm hover:bg-emerald-50 sm:px-4"
        >
          <Grid3X3 className="h-4 w-4" />
          All products
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>

      <nav
        aria-label="Product categories"
        className="mx-auto grid w-full max-w-[1440px] grid-cols-4 gap-2 px-3 pb-4 sm:grid-cols-5 sm:gap-3 sm:px-6 md:grid-cols-6 lg:grid-cols-8 lg:px-8"
      >
        {all.map((cat, index) => {
          const Icon = ICONS[cat.iconName] || ShoppingBasket;
          const count = products.filter((product) =>
            product.categoryId === cat.id ||
            product.category === cat.id ||
            product.category.trim().toLocaleLowerCase() === cat.name.trim().toLocaleLowerCase()
          ).length;
          const selected = selectedCategory === cat.id;

          return (
            <button
              type="button"
              key={cat.id}
              onClick={() => onSelectCategory(selected ? 'all' : cat.id)}
              aria-pressed={selected}
              className={
                'group min-w-0 overflow-hidden rounded-xl border bg-white p-2 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:rounded-2xl sm:p-3 ' +
                (selected
                  ? 'border-[#087a3e] bg-[#e8f5ec] ring-2 ring-[#087a3e]/15'
                  : 'border-slate-200 hover:border-emerald-300')
              }
            >
              <span className="relative mx-auto flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-slate-50 sm:rounded-xl">
                <span className={'absolute inset-0 flex items-center justify-center ' + PASTELS[index % PASTELS.length]}>
                  <Icon className="h-7 w-7 sm:h-9 sm:w-9" />
                </span>
                {cat.image && (
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(event) => { event.currentTarget.style.display = 'none'; }}
                    className="relative z-[1] h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                )}
              </span>
              <span className="mt-2 block min-w-0">
                <span className={'block line-clamp-2 min-h-[2.5em] text-[10px] font-extrabold leading-tight sm:text-xs ' + (selected ? 'text-[#075b31]' : 'text-slate-800')}>{cat.name}</span>
                <span className="mt-1 block text-[9px] font-semibold text-slate-500">{count} {count === 1 ? 'item' : 'items'}</span>
              </span>
            </button>
          );
        })}
      </nav>
    </section>
  );
};
