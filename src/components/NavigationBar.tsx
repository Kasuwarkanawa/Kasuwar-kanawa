import React, { useEffect, useState } from 'react';
import {
  Home,
  LayoutGrid,
  Zap,
  Gift,
  Tag,
  ShoppingBag,
  User,
  ChevronDown,
} from 'lucide-react';
import { CATEGORIES } from '../data/products';
import { db } from '../db/database';

interface NavigationBarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onSelectCategory: (categoryId: string) => void;
  selectedCategory: string | null;
  onOpenCart: () => void;
  onOpenAccount: () => void;
  onOpenDashboard?: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  cartCount: number;
}

export const NavigationBar: React.FC<NavigationBarProps> = ({
  activeTab,
  setActiveTab,
  onSelectCategory,
  selectedCategory,
  onOpenCart,
  onOpenAccount,
  onOpenDashboard,
  mobileMenuOpen,
  setMobileMenuOpen,
  cartCount,
}) => {
  const [categoriesDropdownOpen, setCategoriesDropdownOpen] = useState(false);
  useEffect(() => {
    if (!categoriesDropdownOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setCategoriesDropdownOpen(false); };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [categoriesDropdownOpen]);
  const savedCategories = db.getCategories();
  const categories = savedCategories.length > 0 ? savedCategories : CATEGORIES;

  const handleNavClick = (tabId: string, sectionId?: string) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
    setCategoriesDropdownOpen(false);

    if (sectionId) {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <nav aria-label="Main navigation" className={mobileMenuOpen ? "fixed inset-y-0 left-0 z-[60] w-[min(22rem,88vw)] overflow-y-auto bg-white text-slate-800 shadow-2xl border-r border-emerald-100" : "hidden border-b border-slate-200 bg-white text-slate-800 shadow-sm md:block"}>
      <div className="w-full px-4 py-4 sm:px-5">
        {/* Desktop Navigation */}
        <div className="hidden items-center justify-between text-sm font-semibold md:flex">
          <div className="flex items-center gap-1 lg:gap-2">
            {/* Home Tab */}
            <button
              onClick={() => {
                onSelectCategory('all');
                handleNavClick('home');
              }}
              className={`flex items-center gap-2 px-4 py-3 rounded-t-md transition-colors cursor-pointer ${
                activeTab === 'home' && (!selectedCategory || selectedCategory === 'all')
                  ? 'bg-[#087A35] text-white font-bold shadow-sm'
                  : 'hover:bg-slate-100 text-slate-700'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </button>

            {/* Categories Dropdown Tab */}
            <div
              className="relative"
              onMouseEnter={() => setCategoriesDropdownOpen(true)}
              onMouseLeave={() => setCategoriesDropdownOpen(false)}
            >
              <button
                onClick={() => setCategoriesDropdownOpen(!categoriesDropdownOpen)}
                aria-haspopup="true"
                aria-expanded={categoriesDropdownOpen}
                aria-controls="desktop-category-menu"
                className={`flex items-center gap-1.5 px-4 py-3 rounded-t-md transition-colors cursor-pointer ${
                  selectedCategory && selectedCategory !== 'all'
                    ? 'bg-emerald-50 text-[#087A35]'
                    : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                <LayoutGrid className="w-4 h-4 text-emerald-400" />
                <span>Categories</span>
                <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-80" />
              </button>

              {/* Mega / Dropdown Menu */}
              {categoriesDropdownOpen && (
                <div id="desktop-category-menu" className="absolute top-full left-0 z-50 max-h-[min(70vh,32rem)] w-72 overflow-y-auto overscroll-contain rounded-b-xl border border-slate-200 bg-white py-2 text-slate-900 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <span>Browse Department</span>
                    <button
                      onClick={() => {
                        onSelectCategory('all');
                        setCategoriesDropdownOpen(false);
                      }}
                      className="text-[#087A35] hover:underline normal-case cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        onSelectCategory(cat.id);
                        handleNavClick('category', 'category-products-section');
                        setCategoriesDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-xs font-medium hover:bg-emerald-50 flex items-center justify-between transition-colors cursor-pointer ${
                        selectedCategory === cat.id
                          ? 'bg-emerald-50 text-[#087A35] font-bold'
                          : 'text-slate-700'
                      }`}
                    >
                      <div className="flex flex-col">
                        <span>{cat.name}</span>
                        {cat.hausaName && (
                          <span className="text-[10px] text-slate-400">
                            {cat.hausaName}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] bg-slate-100 px-2 py-0.5 rounded-full text-slate-500 font-normal">
                        {cat.itemCount}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Flash Sales Tab */}
            <button
              onClick={() => handleNavClick('flash-sales', 'flash-sales-section')}
              className={`flex items-center gap-1.5 px-4 py-3 rounded-t-md transition-colors cursor-pointer ${
                activeTab === 'flash-sales'
                  ? 'bg-[#087A35] text-white font-bold'
                  : 'hover:bg-slate-100 text-slate-700'
              }`}
            >
              <Zap className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              <span>Flash Sales</span>
            </button>

            {/* Special Offers Tab */}
            <button
              onClick={() => handleNavClick('special-offers', 'special-offers-section')}
              className={`flex items-center gap-1.5 px-4 py-3 rounded-t-md transition-colors cursor-pointer ${
                activeTab === 'special-offers'
                  ? 'bg-[#087A35] text-white font-bold'
                  : 'hover:bg-slate-100 text-slate-700'
              }`}
            >
              <Gift className="w-4 h-4 text-emerald-400" />
              <span>Special Offers</span>
            </button>

            {/* Deals Tab */}
            <button
              onClick={() => handleNavClick('deals', 'discount-ads-section')}
              className={`flex items-center gap-1.5 px-4 py-3 rounded-t-md transition-colors cursor-pointer ${
                activeTab === 'deals'
                  ? 'bg-[#087A35] text-white font-bold'
                  : 'hover:bg-slate-100 text-slate-700'
              }`}
            >
              <Tag className="w-4 h-4 text-emerald-400" />
              <span>Deals</span>
            </button>
          </div>

          {/* Right Nav: Cart & Account */}
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenCart}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-slate-100 text-slate-700 hover:text-[#087A35] transition-colors cursor-pointer text-xs lg:text-sm font-semibold"
            >
              <ShoppingBag className="w-4 h-4 text-emerald-400" />
              <span>My Cart</span>
              {cartCount > 0 && (
                <span className="bg-[#087A35] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenAccount}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-slate-100 text-slate-700 hover:text-[#087A35] transition-colors cursor-pointer text-xs lg:text-sm font-semibold"
            >
              <User className="w-4 h-4 text-slate-300" />
              <span>Account</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-70" />
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer / Menu */}
        {mobileMenuOpen && (
          <div className="block py-3 animate-in fade-in slide-in-from-left-1 duration-150">
            <div className="mb-4 flex items-center justify-between border-b border-emerald-100 pb-3"><div className="text-lg font-black tracking-tight text-[#087A35]">KASUWAR KANAWA</div><button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="rounded-lg bg-emerald-50 p-2 text-[#087A35]"><span className="text-xl leading-none">×</span></button></div><div className="grid grid-cols-2 gap-2 text-xs font-semibold mb-3">
              <button
                onClick={() => {
                  onSelectCategory('all');
                  handleNavClick('home');
                }}
                className={`flex items-center gap-2 p-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                  activeTab === 'home' ? 'bg-[#087A35] text-white' : 'bg-emerald-50 text-[#075b2c]'
                }`}
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>Home</span>
              </button>

              <button
                onClick={() => handleNavClick('flash-sales', 'flash-sales-section')}
                className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-slate-700 cursor-pointer"
              >
                <Zap className="w-4 h-4 shrink-0 text-yellow-400 fill-yellow-400" />
                <span>Flash Sales</span>
              </button>

              <button
                onClick={() => handleNavClick('special-offers', 'special-offers-section')}
                className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 text-[#075b2c] hover:bg-slate-700 cursor-pointer"
              >
                <Gift className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>Special Offers</span>
              </button>

              <button
                onClick={() => handleNavClick('deals', 'discount-ads-section')}
                className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-800/80 text-emerald-300 hover:bg-slate-700 cursor-pointer"
              >
                <Tag className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>Deals</span>
              </button>
            </div>

            {/* Mobile Categories list */}
            <div className="border-t border-emerald-100 pt-3">
              <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mb-2 px-1">
                Browse Categories
              </div>
              <div className="flex flex-col gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      onSelectCategory(cat.id);
                      handleNavClick('category', 'category-products-section');
                    }}
                    className={`w-full text-left p-2.5 rounded text-xs transition-colors cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'bg-[#087A35] text-white font-bold'
                        : 'bg-slate-50 text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Account & Cart Quick Actions */}
            <div className="mt-3 pt-2 border-t border-emerald-100 flex items-center justify-between">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAccount();
                }}
                className="flex items-center gap-2 text-xs text-emerald-900 py-1.5 px-3 rounded bg-emerald-50 hover:bg-emerald-100 cursor-pointer"
              >
                <User className="w-4 h-4 text-emerald-400" />
                <span>My Account</span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenCart();
                }}
                className="flex items-center gap-2 text-xs text-white py-1.5 px-3 rounded bg-[#087A35] hover:bg-[#06652C] font-bold cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Cart ({cartCount})</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};
