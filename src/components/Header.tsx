import React, { useState } from 'react';
import {
  Search, ShoppingCart, Home, MessageCircle, LayoutDashboard, LogOut,
  Package, ChevronDown, UserPlus, LogIn, Menu, X, Store, Zap, Tag,
  ShieldCheck, Truck
} from 'lucide-react';
import { User } from '../types';
import { UserAvatar } from './UserAvatar';
import { NotificationCenter } from './NotificationCenter';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  searchSuggestions: string[];
  recentSearches: string[];
  onSelectSearch: (query: string) => void;
  cartCount: number;
  cartTotal: number;
  onOpenCart: () => void;
  currentUser: User | null;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenDashboard: () => void;
  onOpenSellerDashboard?: () => void;
  onOpenAdminPanel?: () => void;
  onOpenLogisticsDashboard?: () => void;
  onLogout: () => void;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
}

export const Header: React.FC<HeaderProps> = (props) => {
  const {
    searchQuery, onSearchChange, onSearchSubmit, searchSuggestions, recentSearches, onSelectSearch, cartCount, cartTotal, onOpenCart,
    currentUser, onOpenAuth, onOpenDashboard, onOpenSellerDashboard,
    onOpenAdminPanel, onOpenLogisticsDashboard, onLogout, mobileMenuOpen,
    onToggleMobileMenu
  } = props;
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const suggestions = searchQuery.trim() ? searchSuggestions : recentSearches;
  const showSearchPanel = searchFocused && suggestions.length > 0;
  const openDashboard = () => {
    setAccountMenuOpen(false);
    if (currentUser?.accountType === 'seller') onOpenSellerDashboard?.();
    else if (currentUser?.accountType === 'admin') onOpenAdminPanel?.();
    else if (currentUser?.accountType === 'logistics') onOpenLogisticsDashboard?.();
    else onOpenDashboard();
  };

  return (
    <header id="top" className="kk-site-header sticky top-0 z-40 w-full bg-white shadow-md">
      <div className="hidden bg-[#06381C] text-white sm:block">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-2 text-[11px] font-semibold">
          <span className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-amber-300" /> Your trusted marketplace for Kano and Northern Nigeria</span>
          <div className="flex items-center gap-5 text-white/90">
            <span className="inline-flex items-center gap-1.5"><Truck className="h-3.5 w-3.5 text-amber-300" /> Delivery options available</span>
            <a href="https://wa.me/2349060938835" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-amber-200"><MessageCircle className="h-3.5 w-3.5" /> Help & Support</a>
            <span className="font-black text-amber-200">AREWA SAI DAN AREWA</span>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 px-3 py-3 sm:gap-4 sm:px-5 lg:grid-cols-[245px_minmax(260px,1fr)_auto] lg:gap-6 lg:px-7">
        <div className="flex min-w-0 items-center gap-2">
          <button type="button" onClick={onToggleMobileMenu} aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileMenuOpen} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden">
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <a href="#top" aria-label="Kasuwar Kanawa home" className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#06381C] text-white shadow-md sm:h-12 sm:w-12"><ShoppingCart className="h-6 w-6 sm:h-7 sm:w-7" /></span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[13px] font-black tracking-tight text-[#06381C] sm:text-base">KASUWAR KANAWA</span>
              <span className="mt-0.5 block text-[9px] font-black tracking-[.19em] text-[#d97706] sm:text-[10px]">E-STORE · AREWA</span>
            </span>
          </a>
        </div>

        <form onSubmit={onSearchSubmit} role="search" className="col-span-2 row-start-2 w-full lg:col-span-1 lg:col-start-2 lg:row-start-1">
          <div className="relative mx-auto max-w-4xl">
            <input type="search" value={searchQuery} onFocus={() => setSearchFocused(true)} onBlur={() => window.setTimeout(() => setSearchFocused(false), 140)} onChange={(e) => onSearchChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setSearchFocused(false); if (e.key === "ArrowDown" && suggestions[0]) { e.preventDefault(); onSelectSearch(suggestions[0]); setSearchFocused(false); } }} placeholder="Search products, brands and categories..." aria-label="Search products" aria-autocomplete="list" aria-expanded={showSearchPanel} className="h-11 w-full rounded-lg border-2 border-[#06381C]/15 bg-[#f7f8f7] pl-4 pr-14 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#087a3e] focus:bg-white focus:ring-4 focus:ring-emerald-100 sm:h-12" />
            <button type="submit" aria-label="Search" className="absolute right-1 top-1 flex h-9 w-12 items-center justify-center rounded-md bg-[#f68b1e] text-white transition hover:bg-[#dc7410] sm:h-10"><Search className="h-5 w-5" /></button>
            {showSearchPanel && <div role="listbox" aria-label={searchQuery.trim() ? "Search suggestions" : "Recent searches"} className="absolute left-0 right-0 top-full z-[60] mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white py-2 shadow-xl">
              <p className="px-4 pb-1 text-[10px] font-black uppercase tracking-wider text-slate-400">{searchQuery.trim() ? "Suggestions" : "Recent searches"}</p>
              {suggestions.map((item, index) => <button key={`${item}-${index}`} type="button" role="option" onMouseDown={(e) => e.preventDefault()} onClick={() => { onSelectSearch(item); setSearchFocused(false); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-emerald-50"><Search className="h-4 w-4 shrink-0 text-slate-400" /><span className="truncate">{item}</span></button>)}
            </div>}
          </div>
        </form>

        <div className="col-start-2 row-start-1 flex items-center justify-end gap-1.5 lg:col-start-3">
          <div className="relative hidden sm:block">
            {currentUser ? (
              <>
                <button type="button" onClick={() => setAccountMenuOpen((v) => !v)} aria-expanded={accountMenuOpen} className="flex min-h-11 items-center gap-2 rounded-lg px-2.5 text-left hover:bg-emerald-50">
                  <UserAvatar user={currentUser} size="sm" showBadge />
                  <span className="hidden max-w-24 xl:block"><span className="block text-[10px] text-slate-500">Welcome</span><b className="block truncate text-xs text-slate-800">{currentUser.fullName.split(' ')[0]}</b></span>
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                </button>
                {accountMenuOpen && <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-2 text-sm shadow-xl">
                  <div className="border-b border-slate-100 px-3 py-3"><b className="block text-slate-900">{currentUser.fullName}</b><span className="block truncate text-xs text-slate-500">{currentUser.email}</span><span className="mt-2 inline-block rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-[#087a3e]">{currentUser.accountType} account</span></div>
                  <button type="button" onClick={openDashboard} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left font-bold text-slate-700 hover:bg-emerald-50"><LayoutDashboard className="h-4 w-4 text-[#087a3e]" />Open dashboard</button>
                  {currentUser.accountType === 'buyer' && <button type="button" onClick={() => { setAccountMenuOpen(false); onOpenDashboard(); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left font-bold text-slate-700 hover:bg-emerald-50"><Package className="h-4 w-4 text-[#087a3e]" />Orders & tracking</button>}
                  <button type="button" onClick={() => { setAccountMenuOpen(false); onLogout(); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left font-bold text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" />Sign out</button>
                </div>}
              </>
            ) : <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => onOpenAuth('login')} className="hidden min-h-10 items-center rounded-lg px-3 text-sm font-bold text-[#06381C] hover:bg-emerald-50 md:inline-flex"><LogIn className="mr-1.5 h-4 w-4" />Login</button>
              <button type="button" onClick={() => onOpenAuth('register')} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#06381C] px-3 text-xs font-extrabold text-white hover:bg-[#075b31] sm:px-4 sm:text-sm"><UserPlus className="h-4 w-4" /><span className="hidden sm:inline">Sign up</span></button>
            </div>}
          </div>
          {currentUser && <NotificationCenter user={currentUser} />}
          <button type="button" onClick={onOpenCart} aria-label={`Open cart, ${cartCount} items`} className="relative flex min-h-10 items-center gap-1.5 rounded-lg border border-[#06381C]/15 px-2.5 text-[#06381C] transition hover:border-emerald-300 hover:bg-emerald-50 sm:px-3">
            <ShoppingCart className="h-5 w-5" /><span className="hidden text-xs font-bold sm:inline">Cart</span><span className="hidden text-[11px] font-semibold text-slate-500 lg:inline">₦{cartTotal.toLocaleString("en-NG")}</span>
            {cartCount > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f68b1e] px-1 text-[10px] font-black text-white">{cartCount}</span>}
          </button>
        </div>
      </div>

      <nav aria-label="Marketplace navigation" className="hidden">
        <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-3 py-1.5 text-xs font-bold sm:gap-3 sm:px-6">
          <a href="#top" className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#06381C] px-3 py-2 text-white hover:bg-[#087a3e]"><Home className="h-4 w-4" />Home</a>
          <a href="#categories-section" className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-slate-700 hover:bg-emerald-50 hover:text-[#087a3e]"><Store className="h-4 w-4" />Categories</a>
          <a href="#flash-sales-section" className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-slate-700 hover:bg-emerald-50 hover:text-[#087a3e]"><Zap className="h-4 w-4 text-orange-500" />Flash Sales</a>
          <a href="#special-offers-section" className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-slate-700 hover:bg-emerald-50 hover:text-[#087a3e]"><Tag className="h-4 w-4 text-orange-500" />Special Offers</a>
          <a href="#all-products-section" className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-slate-700 hover:bg-emerald-50 hover:text-[#087a3e]"><Package className="h-4 w-4" />All Products</a>
          <a href="https://wa.me/2349060938835" target="_blank" rel="noreferrer" className="ml-auto hidden shrink-0 items-center gap-1.5 rounded-md px-3 py-2 text-[#087a3e] hover:bg-emerald-50 sm:inline-flex"><MessageCircle className="h-4 w-4" />Help centre</a>
        </div>
      </nav>
      <div className="kk-mobile-account-bar flex items-center justify-between border-t border-slate-100 bg-white px-3 py-2 sm:hidden">
        {currentUser ? <button type="button" onClick={openDashboard} className="inline-flex items-center gap-2 text-xs font-bold text-[#06381C]"><LayoutDashboard className="h-4 w-4" />My account / Dashboard</button> : <div className="flex items-center gap-3"><button type="button" onClick={() => onOpenAuth('login')} className="text-xs font-bold text-[#06381C]">Login</button><button type="button" onClick={() => onOpenAuth('register')} className="inline-flex items-center gap-1 rounded-md bg-[#06381C] px-3 py-1.5 text-xs font-bold text-white"><UserPlus className="h-3.5 w-3.5" />Create account</button></div>}
        <a href="https://wa.me/2349060938835" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700"><MessageCircle className="h-3.5 w-3.5" />Support</a>
      </div>
    </header>
  );
};
