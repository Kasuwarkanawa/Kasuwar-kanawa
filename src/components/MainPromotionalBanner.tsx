import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, ChevronLeft, ChevronRight, Flame, Headphones, Home,
  Laptop, PhoneCall, ShieldCheck, Shirt, ShoppingBag, Smartphone, Store,
  Truck, Zap
} from 'lucide-react';
import { Product, FlashSale, Category } from '../types';
import { CATEGORIES } from '../data/products';
import { db } from '../db/database';
import { formatPrice } from '../utils/format';

interface Props {
  products?: Product[];
  activeFlashSale?: FlashSale | null;
  onSelectCategory?: (categoryId: string) => void;
  onOpenSellerRegistration?: () => void;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Smartphone, Headphones, Shirt, Home, Laptop, Zap, Store,
};

const SLIDES = [
  {
    tag: 'SHOP WITH CONFIDENCE',
    title: 'Everything you need, all in one marketplace.',
    description: 'Discover phones, fashion, home essentials and everyday finds from trusted sellers across Arewa.',
    category: 'phones',
    action: 'Explore Phones',
    tone: 'from-[#06381C] via-[#087a3e] to-[#145b3b]',
  },
  {
    tag: 'POWER YOUR EVERYDAY',
    title: 'Smart technology. Better everyday value.',
    description: 'Browse electronics, accessories and useful gadgets from marketplace sellers.',
    category: 'electronics',
    action: 'Explore Electronics',
    tone: 'from-[#073b2b] via-[#126342] to-[#d47a1c]',
  },
  {
    tag: 'AREWA STYLE & LIVING',
    title: 'Bring quality and local style home.',
    description: 'Find fashion, traditional wear, home products and more in one place.',
    category: 'shadda',
    action: 'Browse Fashion',
    tone: 'from-[#073b2b] via-[#315c37] to-[#9b6a22]',
  },
];

export const MainPromotionalBanner: React.FC<Props> = ({
  products = [],
  activeFlashSale,
  onSelectCategory,
  onOpenSellerRegistration,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [failedProductImages, setFailedProductImages] = useState<Set<string>>(() => new Set());
  const categories = useMemo(() => {
    const saved = db.getCategories();
    return [
      ...CATEGORIES.map((item) => saved.find((savedItem) => savedItem.id === item.id) || item),
      ...saved.filter((item) => !CATEGORIES.some((base) => base.id === item.id)),
    ].slice(0, 9);
  }, []);
  const featured = products.filter((product) => product.image && !failedProductImages.has(String(product.id))).slice(0, 2);
  const slide = SLIDES[currentSlide];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentSlide((current) => (current + 1) % SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const chooseCategory = (categoryId: string) => {
    onSelectCategory?.(categoryId);
    document.getElementById('category-products-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const moveSlide = (direction: number) => {
    setCurrentSlide((current) => (current + direction + SLIDES.length) % SLIDES.length);
  };

  return (
    <section aria-label="Kasuwar Kanawa marketplace highlights" className="kk-jumia-hero mx-auto w-full max-w-[1440px] px-3 pt-4 sm:px-6 sm:pt-6 lg:px-8">
      <div className="grid items-stretch gap-3 lg:grid-cols-[218px_minmax(0,1fr)_224px]">
        <aside className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:block" aria-label="Shop categories">
          <div className="border-b border-slate-100 px-4 py-3 text-xs font-black uppercase tracking-wider text-[#06381C]">Shop departments</div>
          <div className="py-1.5">
            {categories.map((category) => {
              const Icon = CATEGORY_ICONS[category.iconName] || ShoppingBag;
              return (
                <button
                  type="button"
                  key={category.id}
                  onClick={() => chooseCategory(category.id)}
                  className="flex min-h-10 w-full items-center gap-3 px-4 py-2 text-left text-[12px] font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-[#087a3e]"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#087a3e]" />
                  <span className="min-w-0 flex-1 truncate">{category.name}</span>
                  <ArrowRight className="h-3 w-3 shrink-0 text-slate-300" />
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => chooseCategory('all')} className="flex w-full items-center justify-between border-t border-slate-100 px-4 py-3 text-xs font-black text-[#087a3e] hover:bg-emerald-50">
            View all products <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </aside>

        <div className="min-w-0">
          <div className={'relative isolate min-h-[300px] overflow-hidden rounded-2xl bg-gradient-to-br text-white shadow-[0_16px_38px_rgba(6,56,28,.18)] transition-colors duration-500 sm:min-h-[350px] lg:min-h-[410px] ' + slide.tone}>
            <div className="pointer-events-none absolute inset-0 opacity-25" style={{ backgroundImage: 'radial-gradient(circle at 15% 18%,#fff 0,transparent 24%),radial-gradient(circle at 85% 85%,#ffd76a 0,transparent 28%)' }} />
            {activeFlashSale?.bannerImage && (
              <img src={activeFlashSale.bannerImage} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-20" />
            )}
            <div className="kk-jumia-hero-content relative z-10 grid min-h-[300px] grid-cols-1 items-center gap-3 px-6 py-7 sm:min-h-[350px] sm:px-9 lg:min-h-[410px] lg:grid-cols-[1.05fr_.95fr] lg:px-10">
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[10px] font-black uppercase tracking-[.16em] text-white backdrop-blur-sm">
                  <Zap className="h-3.5 w-3.5 text-amber-300" />
                  {activeFlashSale?.isActive ? activeFlashSale.title : slide.tag}
                </span>
                <p className="mt-5 text-[10px] font-black uppercase tracking-[.22em] text-white/75">KASUWAR KANAWA E-STORE</p>
                <h1 className="mt-2 max-w-xl text-[2rem] font-black leading-[1.04] tracking-tight sm:text-4xl xl:text-[2.8rem]">
                  {activeFlashSale?.isActive ? activeFlashSale.title : slide.title}
                </h1>
                <p className="mt-3 max-w-lg text-sm leading-6 text-white/90 sm:text-base">
                  {activeFlashSale?.isActive && activeFlashSale.description ? activeFlashSale.description : slide.description}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {activeFlashSale?.isActive && activeFlashSale.discountPercentage > 0 && (
                    <span className="rounded-lg border border-white/25 bg-white/15 px-3 py-2 text-xs font-black">{'Up to ' + activeFlashSale.discountPercentage + '% OFF'}</span>
                  )}
                  <button type="button" onClick={() => chooseCategory(slide.category)} className="inline-flex items-center gap-2 rounded-lg bg-[#f68b1e] px-5 py-3 text-xs font-black text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#dc7410]">
                    {slide.action}<ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-[10px] font-bold text-white/85 sm:text-xs">
                  <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-amber-300" />Trusted marketplace</span>
                  <span className="inline-flex items-center gap-1.5"><Truck className="h-4 w-4 text-amber-300" />Delivery options</span>
                </div>
              </div>

              <div className="kk-jumia-hero-products relative mt-3 flex min-h-[118px] items-center justify-center lg:mt-0 lg:min-h-[260px]">
                <div className="absolute h-64 w-64 rounded-full border border-white/25" />
                <div className="absolute h-48 w-48 rounded-full bg-white/10 blur-sm" />
                {activeFlashSale?.bannerImage ? (
                  <div className="relative z-10 h-[270px] w-full overflow-hidden rounded-2xl border border-white/30 bg-white/10 p-2 shadow-2xl">
                    <img src={activeFlashSale.bannerImage} alt={activeFlashSale.title || 'Flash sale'} className="h-full w-full rounded-xl object-contain" />
                  </div>
                ) : featured.length > 0 ? (
                  <div className="relative z-10 grid w-full max-w-[360px] grid-cols-2 gap-3">
                    {featured.map((product, index) => (
                      <div key={product.id} className={'overflow-hidden rounded-xl border border-white/50 bg-white p-2.5 shadow-2xl ' + (index === 0 ? 'col-span-2 mx-auto w-[76%] -rotate-2' : 'rotate-2')}>
                        <div className="flex h-28 items-center justify-center overflow-hidden rounded-lg bg-slate-50">
                          <img src={product.image} alt={product.name} className="h-full w-full object-contain" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedProductImages((current) => new Set(current).add(String(product.id)))} />
                        </div>
                        <p className="mt-2 line-clamp-1 text-[10px] font-bold text-slate-800">{product.name}</p>
                        <p className="text-xs font-black text-[#087a3e]">{formatPrice(product.price)}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="relative z-10 flex h-52 w-52 items-center justify-center rounded-3xl border-4 border-white/50 bg-white text-center text-[#06381C] shadow-2xl">
                    <div><ShoppingBag className="mx-auto h-14 w-14" /><b className="mt-3 block text-lg">KASUWAR<br />KANAWA</b><span className="text-[10px] font-black tracking-widest text-amber-700">E-STORE</span></div>
                  </div>
                )}
              </div>
            </div>
            <button type="button" aria-label="Previous promotion" onClick={() => moveSlide(-1)} className="absolute left-2 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-sm hover:bg-black/45"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" aria-label="Next promotion" onClick={() => moveSlide(1)} className="absolute right-2 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-sm hover:bg-black/45"><ChevronRight className="h-5 w-5" /></button>
            <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
              {SLIDES.map((item, index) => <button key={item.tag} type="button" aria-label={'Show promotion ' + (index + 1)} aria-pressed={currentSlide === index} onClick={() => setCurrentSlide(index)} className={'h-2 rounded-full transition-all ' + (currentSlide === index ? 'w-7 bg-white' : 'w-2 bg-white/55 hover:bg-white/80')} />)}
            </div>
          </div>

          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {categories.map((category) => (
              <button key={category.id} type="button" onClick={() => chooseCategory(category.id)} className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 shadow-sm hover:border-emerald-300 hover:text-[#087a3e]">{category.name}</button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
          <a href="tel:+2349060938835" className="flex min-h-[86px] items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#087a3e]"><PhoneCall className="h-5 w-5" /></span>
            <span><b className="block text-[11px] font-black">CALL TO ORDER</b><span className="mt-1 block text-[10px] text-slate-500">Fast order and delivery support</span></span>
          </a>
          <button type="button" onClick={onOpenSellerRegistration} className="flex min-h-[86px] items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Store className="h-5 w-5" /></span>
            <span><b className="block text-[11px] font-black">SELL ON MARKETPLACE</b><span className="mt-1 block text-[10px] text-slate-500">Register your seller account</span></span>
          </button>
          <button type="button" onClick={() => document.getElementById('flash-sales-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="flex min-h-[86px] items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50 p-4 text-left text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700"><Flame className="h-5 w-5" /></span>
            <span><b className="block text-[11px] font-black">FLASH SALES DAILY</b><span className="mt-1 block text-[10px] text-slate-500">Limited-time marketplace offers</span></span>
          </button>
        </div>
      </div>
    </section>
  );
};
