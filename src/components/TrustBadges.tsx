import React from 'react';
import { ShieldCheck, Wallet, Truck, Headset } from 'lucide-react';

export const TrustBadges: React.FC = () => {
  const badges = [
    {
      icon: ShieldCheck,
      title: 'Secure Shopping',
      subtitle: 'Shop with Confidence',
      iconColor: 'text-[#087a3e]',
      accent: 'bg-emerald-50',
    },
    {
      icon: Wallet,
      title: 'Multiple Payments',
      subtitle: 'Pay Your Way',
      iconColor: 'text-[#b96a16]',
      accent: 'bg-orange-50',
    },
    {
      icon: Truck,
      title: 'Fast Delivery',
      subtitle: 'Get It Fast in Kano',
      iconColor: 'text-[#087a3e]',
      accent: 'bg-emerald-50',
    },
    {
      icon: Headset,
      title: 'Customer Support',
      subtitle: "We're Here to Help",
      iconColor: 'text-[#b96a16]',
      accent: 'bg-orange-50',
    },
  ];

  return (
    <section aria-label="Shopping benefits" className="mx-auto my-6 w-full max-w-[1440px] px-3 sm:px-6 lg:px-8">
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:gap-3 sm:p-3 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-slate-100">
        {badges.map((badge) => {
          const Icon = badge.icon;
          return (
            <div
              key={badge.title}
              className="flex min-w-0 items-center gap-2.5 rounded-xl px-2 py-3 sm:gap-3 sm:px-4 lg:rounded-none lg:px-5 lg:py-4"
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${badge.accent} sm:h-11 sm:w-11`}>
                <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${badge.iconColor}`} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[11px] font-extrabold leading-tight text-slate-900 sm:text-sm">{badge.title}</span>
                <span className="mt-1 block truncate text-[10px] font-medium leading-tight text-slate-500 sm:text-xs">{badge.subtitle}</span>
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
};
