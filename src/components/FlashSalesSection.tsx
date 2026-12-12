import React, { useState, useEffect } from 'react';
import { Zap, Timer } from 'lucide-react';
import { Product, FlashSale } from '../types';

interface FlashSalesSectionProps {
  products: Product[];
  activeFlashSale?: FlashSale | null;
  onAddToCart: (product: Product) => void;
  onBuyNow: (product: Product) => void;
  onViewDetails?: (product: Product) => void;
}

export const FlashSalesSection: React.FC<FlashSalesSectionProps> = ({ activeFlashSale }) => {
  // Compute remaining seconds based on activeFlashSale.endTime
  const calculateRemainingSeconds = (): number => {
    if (!activeFlashSale || !activeFlashSale.isActive) return 0;
    const end = new Date(activeFlashSale.endTime).getTime();
    const now = Date.now();
    const diff = Math.floor((end - now) / 1000);
    return diff > 0 ? diff : 0;
  };

  const [timeLeft, setTimeLeft] = useState<number>(calculateRemainingSeconds());

  useEffect(() => {
    setTimeLeft(calculateRemainingSeconds());
    const timer = setInterval(() => {
      const remaining = calculateRemainingSeconds();
      setTimeLeft(remaining);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeFlashSale?.endTime, activeFlashSale?.isActive]);

  // If no active flash sale, or timer reached 0 (automatically ended), do not display
  if (!activeFlashSale || !activeFlashSale.isActive || timeLeft <= 0) {
    return null;
  }

  const hours = Math.floor(timeLeft / 3600);
  const minutes = Math.floor((timeLeft % 3600) / 60);
  const seconds = timeLeft % 60;

  const pad = (n: number) => n.toString().padStart(2, '0');

  return (
    <section id="flash-sales-section" className="mx-auto my-10 w-full max-w-[1440px] px-3 sm:px-6">
      {activeFlashSale.bannerImage && (
        <div className="mb-4 overflow-hidden rounded-2xl border border-emerald-100 bg-[#073d2c] shadow-xl">
          <img src={activeFlashSale.bannerImage} alt={`${activeFlashSale.title || 'Flash Sale'} banner`} className="block max-h-[420px] w-full object-contain" loading="eager" />
        </div>
      )}
      {/* Flash Sales Banner Header */}
      <div className="relative flex flex-col items-stretch justify-between gap-5 overflow-hidden rounded-2xl border border-[#0b6846]/20 bg-gradient-to-br from-[#06381C] via-[#0b6846] to-[#124b36] p-4 text-white shadow-[0_14px_36px_rgba(5,65,42,.16)] sm:rounded-[26px] sm:p-6 md:flex-row md:items-center"><div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full border-[24px] border-white/5" />
        {/* Left Badge */}
        <div className="relative z-10 flex min-w-0 items-center gap-3 sm:gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f68b1e] shadow-lg shadow-black/10 sm:h-14 sm:w-14">
            <Zap className="w-7 h-7 text-yellow-300 fill-yellow-300 animate-pulse" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-black uppercase leading-tight tracking-tight sm:text-2xl">
                {activeFlashSale.title || 'FLASH SALES'}
              </h2>
              {activeFlashSale.discountPercentage > 0 && (
                <span className="rounded-full bg-[#f68b1e] px-2.5 py-1 text-[10px] font-black text-white shadow-sm sm:text-xs">
                  Up to {activeFlashSale.discountPercentage}% OFF
                </span>
              )}
            </div>
            <p className="mt-1 text-xs font-medium leading-relaxed text-emerald-50/90 sm:text-sm">
              {activeFlashSale.description || 'Limited Time Only! Grab Unbeatable Deals'}
            </p>
          </div>
        </div>

        {/* Live Countdown Timer Block */}
        <div className="relative z-10 flex w-full items-center justify-between gap-3 rounded-xl border border-white/15 bg-black/15 px-3 py-3 shadow-inner sm:justify-start sm:gap-4 sm:px-4 md:w-auto">
          <div className="flex shrink-0 items-center gap-1.5 text-xs font-bold text-white/90 sm:text-sm">
            <Timer className="h-4 w-4 text-[#f68b1e]" />
            <span>Ends in:</span>
          </div>

          <div role="timer" aria-label="Flash sale countdown" className="flex items-center gap-1 font-mono text-base font-black tabular-nums text-white sm:text-xl">
            <div className="min-w-[34px] rounded-md bg-white px-2 py-1 text-center text-[#06381C] shadow-sm sm:min-w-[40px]">
              {pad(hours)}
            </div>
            <span className="text-[#f68b1e]">:</span>
            <div className="min-w-[34px] rounded-md bg-white px-2 py-1 text-center text-[#06381C] shadow-sm sm:min-w-[40px]">
              {pad(minutes)}
            </div>
            <span className="text-yellow-400">:</span>
            <div className="min-w-[34px] rounded-md bg-white px-2 py-1 text-center text-[#06381C] shadow-sm sm:min-w-[40px]">
              {pad(seconds)}
            </div>
          </div>
        </div>
      </div>

      {/* Sale products remain discoverable in Latest Products or All Products; no duplicate cards here. */}
    </section>
  );
};
