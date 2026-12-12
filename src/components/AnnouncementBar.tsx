import React, { useState, useEffect } from 'react';
import { Megaphone, ChevronRight, Bell } from 'lucide-react';

const ANNOUNCEMENTS = [
  'Discover products from sellers across Kano and beyond on Kasuwar Kanawa E-STORE.',
  'Need help with an order? Contact our customer support team for assistance.',
  'Check product pages for current prices, availability, and delivery options.',
  'Visit Flash Sales and Special Offers to explore currently published deals.',
];

export const AnnouncementBar: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="border-b border-[#f68b1e]/30 bg-gradient-to-r from-[#06381C] via-[#0b6846] to-[#06381C] px-3 py-2 text-white sm:px-6">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs sm:text-sm">
        {/* Left Badge */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 rounded-full bg-[#f68b1e] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white sm:text-xs">
            <Megaphone className="w-3.5 h-3.5" />
            <span>Announcement</span>
          </div>
        </div>

        {/* Dynamic Rotating Announcement Text */}
        <div className="flex-1 overflow-hidden">
          <div
            key={currentIndex}
            aria-live="polite" aria-atomic="true" className="flex items-center gap-2 truncate font-medium text-emerald-50"
          >
            <Bell className="hidden h-3.5 w-3.5 shrink-0 text-[#f68b1e] sm:block" />
            <span className="truncate">{ANNOUNCEMENTS[currentIndex]}</span>
          </div>
        </div>

        {/* Right Call-to-Action Link */}
        <a
          href="#flash-sales-section"
          className="hidden shrink-0 items-center gap-1 text-[11px] font-bold text-orange-200 transition-colors hover:text-white md:flex"
        >
          <span>View Daily Deals</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
};
