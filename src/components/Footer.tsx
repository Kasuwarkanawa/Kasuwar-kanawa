import React from 'react';
import { Phone, Mail, MapPin, ShieldCheck, Heart } from 'lucide-react';

interface FooterProps {
  onSelectCategory: (catId: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onSelectCategory }) => {
  return (
    <footer className="relative mt-16 border-t-4 border-[#d8b65f] bg-gradient-to-b from-[#073d2c] to-[#04291e] pb-6 pt-12 text-white">
      {/* Decorative Ribbon Bar matching reference image */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-8">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0a5038] via-[#0b6846] to-[#073d2c] border border-[#d8b65f]/40 py-4 px-6 text-center shadow-lg">
          {/* Curved pink accent underlines */}
          <div className="flex items-center justify-center gap-2 sm:gap-4 flex-wrap">
            <span className="text-yellow-400 text-lg sm:text-xl">★</span>
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center justify-center gap-2">
                <svg viewBox="0 0 100 100" role="img" aria-label="AREWA emblem" className="h-16 w-16 sm:h-24 sm:w-24 rounded-xl bg-white p-1 shadow-lg"><g fill="none" stroke="#078b25" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"><path d="M50 5 L62 36 L92 15 L85 47 L98 50 L85 53 L92 85 L62 64 L50 95 L38 64 L8 85 L15 53 L2 50 L15 47 L8 15 L38 36 Z"/><path d="M38 36 L62 64 M62 36 L38 64 M15 47 L85 53 M50 5 L50 95"/></g></svg>
                <span className="text-2xl sm:text-4xl font-black tracking-[0.18em] text-amber-200 drop-shadow-lg">AREWA</span>
              </div>
              <h2 className="text-sm sm:text-xl font-black tracking-wide text-white drop-shadow-sm">
                KASUWAR KANAWA — AREWA SAI DAN AREWA
              </h2>
            </div>
            <span className="text-yellow-400 text-lg sm:text-xl">★</span>
          </div>
          <div className="w-48 sm:w-80 h-1 bg-gradient-to-r from-transparent via-[#d8b65f] to-transparent mx-auto mt-2 rounded-full" />
        </div>
      </div>

      {/* Main Footer Links & Info */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-emerald-900/50 text-xs sm:text-sm">
        {/* Brand & Mission */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl font-black text-white">KASUWAR</span>
            <span className="text-xl font-black text-[#e6bf63]">KANAWA</span>
          </div>
          <div className="inline-block bg-[#b48b36] text-white text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider mb-3">
            AREWA SAI DAN AREWA
          </div>
          <p className="text-slate-400 text-xs leading-relaxed">
            Leading northern digital marketplace connecting Kano merchants with customers nationwide.
            Authentic traditional fabrics, latest smartphones, home essentials, and Arabian perfumes.
          </p>
          <div className="mt-4 flex items-center gap-2 text-xs text-emerald-400 font-bold">
            <ShieldCheck className="w-4 h-4" />
            <span>100% Verified Northern Merchants</span>
          </div>
        </div>

        {/* Categories */}
        <div>
          <h3 className="font-extrabold text-sm uppercase tracking-wider text-[#f0d58a] mb-4">
            Popular Categories
          </h3>
          <ul className="space-y-2 text-xs text-slate-300">
            <li>
              <button
                onClick={() => onSelectCategory('phones')}
                className="hover:text-[#e6bf63] transition-colors cursor-pointer"
              >
                Smartphones & Tablets (Redmi, Samsung, Tecno)
              </button>
            </li>
            <li>
              <button
                onClick={() => onSelectCategory('shadda')}
                className="hover:text-[#e6bf63] transition-colors cursor-pointer"
              >
                Kano Brocade Shadda & Kaftan Fabric
              </button>
            </li>
            <li>
              <button
                onClick={() => onSelectCategory('electronics')}
                className="hover:text-[#e6bf63] transition-colors cursor-pointer"
              >
                Solar Standing Fans & Power Banks
              </button>
            </li>
            <li>
              <button
                onClick={() => onSelectCategory('perfumes')}
                className="hover:text-[#e6bf63] transition-colors cursor-pointer"
              >
                Arabian Royal Oud & Turaren Wuta
              </button>
            </li>
            <li>
              <button
                onClick={() => onSelectCategory('fashion')}
                className="hover:text-[#e6bf63] transition-colors cursor-pointer"
              >
                Kano Royal Leather Slippers & Caps
              </button>
            </li>
          </ul>
        </div>

        {/* Customer Support & Kano Hub */}
        <div>
          <h3 className="font-extrabold text-sm uppercase tracking-wider text-[#f0d58a] mb-4">
            Customer Support
          </h3>
          <ul className="space-y-3 text-xs text-slate-300">
            <li className="flex items-start gap-2">
              <Phone className="w-4 h-4 text-[#e6bf63] shrink-0 mt-0.5" />
              <div>
                <span className="block font-bold text-white">Direct Hotlines:</span>
                <a href="tel:09060938835" className="hover:underline text-slate-200">
                  09060938835
                </a>
                <span className="mx-1">/</span>
                <a href="tel:07066300079" className="hover:underline text-slate-200">
                  07066300079
                </a>
              </div>
            </li>
            <li className="flex items-start gap-2">
              <Mail className="w-4 h-4 text-[#e6bf63] shrink-0 mt-0.5" />
              <div>
                <span className="block font-bold text-white">Email Desk:</span>
                <a href="mailto:wizardmaster979@gmail.com" className="hover:underline text-slate-200">
                  wizardmaster979@gmail.com
                </a>
              </div>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#e6bf63] shrink-0 mt-0.5" />
              <div>
                <span className="block font-bold text-white">Main Fulfillment Center:</span>
                <span>Kano Municipal & Fagge Commercial Center, Kano State</span>
              </div>
            </li>
          </ul>
        </div>

        {/* Fast Delivery Kano LGAs */}
        <div>
          <h3 className="font-extrabold text-sm uppercase tracking-wider text-[#f0d58a] mb-4">
            Kano Fast Delivery Zones
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            Same-day and next-day express motorcycle delivery dispatched to:
          </p>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {[
              'Fagge',
              'Kano Municipal',
              'Nassarawa GRA',
              'Dala',
              'Gwale',
              'Tarauni',
              'Kumbotso',
              'Ungogo',
              'Sabon Gari',
              'Kasuwar Kwari',
            ].map((lga, i) => (
              <span
                key={i}
                className="bg-emerald-950/60 px-2 py-0.5 rounded text-slate-300 border border-emerald-800"
              >
                {lga}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Design credit and support contact */}
      <div className="mx-auto mt-6 w-full max-w-7xl border-t border-emerald-900/60 px-4 pt-5 sm:px-6">
        <div className="rounded-xl border border-emerald-800/70 bg-emerald-950/45 p-4 text-center sm:text-left">
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-emerald-300">Website design & development</p>
          <p className="mt-1 text-base font-black tracking-wide text-amber-200">WIZARD YAKASAI</p>
          <div className="mt-2 flex flex-col justify-center gap-1.5 text-xs text-slate-200 sm:flex-row sm:flex-wrap sm:justify-start sm:gap-x-5">
            <a className="hover:text-amber-200 hover:underline" href="mailto:wizardmaster979@gmail.com">wizardmaster979@gmail.com</a>
            <a className="hover:text-amber-200 hover:underline" href="tel:+2349060938835">+234 906 093 8835</a>
            <span>Yakasai, opposite Gidan Inuwaye Mai, along Kurmawa, Central Prison Road, Kano</span>
          </div>
        </div>
      </div>

      {/* Copyright & Disclaimer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <p>
          © {new Date().getFullYear()} KASUWAR KANAWA. All rights reserved. Arewa Sai Dan Arewa.
        </p>
        <p className="flex items-center gap-1">
          <span>Crafted with pride for Kano & Northern Nigeria</span>
          <Heart className="w-3.5 h-3.5 text-[#e6bf63] fill-[#E6007E]" />
        </p>
      </div>
    </footer>
  );
};
