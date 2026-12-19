import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { TopContactBar } from './components/TopContactBar';
import { CategoriesSection } from './components/CategoriesSection';
import { MainPromotionalBanner } from './components/MainPromotionalBanner';
import { Header } from './components/Header';
import { NavigationBar } from './components/NavigationBar';
import { TrustBadges } from './components/TrustBadges';
import { FlashSalesSection } from './components/FlashSalesSection';
import { SpecialOffersBanner } from './components/SpecialOffersBanner';
import { DiscountAdvertisements } from './components/DiscountAdvertisements';
import { NewProductsSection } from './components/NewProductsSection';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { AuthModal } from './components/AuthModal';
import { BuyerDashboard } from './components/BuyerDashboard';
import { SellerDashboard } from './components/SellerDashboard';
import { LogisticsDashboard } from './components/LogisticsDashboard';
import { AdminPanelModal } from './components/AdminPanelModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { Footer } from './components/Footer';
import { AnnouncementsSection } from './components/AnnouncementsSection';
import { NewsletterSection } from './components/NewsletterSection';
import { ProductCard } from './components/ProductCard';
import { ProductCatalogueToolbar } from './components/ProductCatalogueToolbar';
import type { CatalogueFilters } from './components/ProductCatalogueToolbar';
import { MarketplaceShowcase } from './components/MarketplaceShowcase';
import { CartItem, Product, User, Order, FlashSale, PromotionalAdvertisement, Announcement } from './types';
import { db } from './db/database';
import { authApi } from './utils/authApi';
import { marketplaceApi } from './utils/marketplaceApi';
import { AlertTriangle } from 'lucide-react';
import { CheckCircle2, Search, X, Shield, Store, UserCheck, ArrowRight, ShieldCheck, ShoppingBag } from 'lucide-react';

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => { try { return JSON.parse(window.localStorage.getItem('kk-recent-searches') || '[]').filter((x: unknown) => typeof x === 'string').slice(0, 6); } catch { return []; } });
  const [remoteSearch, setRemoteSearch] = useState<{ query: string; products: Product[] } | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [catalogueFilters, setCatalogueFilters] = useState<CatalogueFilters>({ sort: 'recommended', availability: 'all', subcategoryId: '', minRating: 0, minPrice: '', maxPrice: '' });
  const [activeTab, setActiveTab] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dismissedSpotlightId, setDismissedSpotlightId] = useState<string | null>(null);

  // Dynamic products list (only approved products appear on public marketplace)
  const [liveProducts, setLiveProducts] = useState<Product[]>([]);

  // Phase 7: Live Flash Sales, Promotional Advertisements & Announcements from Database
  const [activeFlashSale, setActiveFlashSale] = useState<FlashSale | null>(null);
  const [activePromotions, setActivePromotions] = useState<PromotionalAdvertisement[]>([]);
  const [publishedAnnouncements, setPublishedAnnouncements] = useState<Announcement[]>([]);

  const refreshLiveProducts = useCallback(async () => {
    const [productsResult, promotionsResult, flashSalesResult, announcementsResult] = await Promise.allSettled([
      marketplaceApi.catalog.list({ take: 100 }),
      marketplaceApi.content.publicPromotions(),
      marketplaceApi.content.publicFlashSales(),
      marketplaceApi.content.publicAnnouncements(),
    ]);
    if (productsResult.status === 'fulfilled') setLiveProducts(productsResult.value);
    else showToast('Unable to load the live product catalog. Please refresh and try again.');
    if (promotionsResult.status === 'fulfilled') setActivePromotions(promotionsResult.value);
    else setActivePromotions([]);
    if (flashSalesResult.status === 'fulfilled') setActiveFlashSale(flashSalesResult.value[0] || null);
    else setActiveFlashSale(null);
    if (announcementsResult.status === 'fulfilled') setPublishedAnnouncements(announcementsResult.value);
    else setPublishedAnnouncements([]);
  }, []);

  useEffect(() => {
    void refreshLiveProducts();
  }, [refreshLiveProducts]);

  // Debounced server search can find products beyond the storefront's initial catalogue page.
  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 2) { setRemoteSearch(null); return; }
    let active = true;
    const timer = window.setTimeout(() => { marketplaceApi.catalog.list({ search: query, take: 100 }).then((products) => { if (active) setRemoteSearch({ query: query.toLocaleLowerCase(), products }); }).catch(() => { if (active) setRemoteSearch(null); }); }, 280);
    return () => { active = false; window.clearTimeout(timer); };
  }, [searchQuery]);

  // The first active admin promotion (or active flash sale) is also shown as a dismissible on-screen spotlight.
  const spotlightPromotion = activePromotions[0] || null;
  const spotlightId = spotlightPromotion?.id || (activeFlashSale ? activeFlashSale.id : null);
  const showSpotlight = Boolean(spotlightId && dismissedSpotlightId !== spotlightId);

  // User session state (Phase 3 & 4)
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Modal views
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [buyerDashboardOpen, setBuyerDashboardOpen] = useState(false);
  const [sellerDashboardOpen, setSellerDashboardOpen] = useState(false);
  const [logisticsDashboardOpen, setLogisticsDashboardOpen] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [selectedProductForDetail, setSelectedProductForDetail] = useState<Product | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);

  // Cart state with database persistence (Phase 5)
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    // Never preload demo/sample products into a real buyer's cart.
    // Checkout accepts only products returned by the approved backend catalogue.
    const saved = db.getCart();
    return (saved || []).filter(
      (item) => !item.product.id.startsWith('sample-') && !item.product.id.startsWith('prod-')
    );
  });

  // Items currently being checked out (supports both whole cart and single Buy Now product)
  const [checkoutItems, setCheckoutItems] = useState<CartItem[]>(cartItems);

  // Guest cart remains local; authenticated buyer carts are stored in Supabase.
  useEffect(() => {
    if (currentUser?.accountType !== 'buyer') db.saveCart(cartItems);
  }, [cartItems, currentUser?.id, currentUser?.accountType]);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  // Restore the authenticated user from the server-side HTTP-only session cookie.
  useEffect(() => {
    let active = true;
    authApi.currentUser()
      .then((user) => {
        if (active) setCurrentUser(user);
      })
      .catch(() => {
        if (active) showToast('Authentication service is unavailable. Please try again shortly.');
      });
    return () => { active = false; };
  }, []);

  // Keep last-seen presence fresh while any authenticated role is using the app.
  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    const sendHeartbeat = () => {
      if (active && document.visibilityState === 'visible') {
        void authApi.heartbeat().catch(() => undefined);
      }
    };
    sendHeartbeat();
    const interval = window.setInterval(sendHeartbeat, 30_000);
    document.addEventListener('visibilitychange', sendHeartbeat);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', sendHeartbeat);
    };
  }, [currentUser?.id]);

  // Load the authenticated buyer's persistent cart from Supabase.
  useEffect(() => {
    if (!currentUser || currentUser.accountType !== 'buyer') return;
    let active = true;
    marketplaceApi.cart.list()
      .then(({ items }) => { if (active) setCartItems(items); })
      .catch((error) => { if (active) showToast(error instanceof Error ? error.message : 'Unable to load your saved cart.'); });
    return () => { active = false; };
  }, [currentUser?.id, currentUser?.accountType]);

  // Add to cart from basic card or detailed modal (Section 1)
  const handleAddToCart = async (itemOrProduct: Product | CartItem) => {
    let newItem: CartItem;

    if ('product' in itemOrProduct) {
      newItem = itemOrProduct as CartItem;
    } else {
      const prod = itemOrProduct as Product;
      newItem = {
        id: `cart-${prod.id}-${prod.colors?.[0] || 'default'}-${prod.sizes?.[0] || 'std'}`,
        product: prod,
        quantity: 1,
        selectedColor: prod.colors?.[0],
        selectedSize: prod.sizes?.[0],
        selectedVariation: prod.variations?.[0]?.options[0],
      };
    }

    if (currentUser?.accountType === 'buyer') {
      try {
        await marketplaceApi.cart.add({
          productId: newItem.product.id,
          quantity: newItem.quantity,
          selectedColor: newItem.selectedColor,
          selectedSize: newItem.selectedSize,
          selectedVariation: newItem.selectedVariation,
        });
        const { items } = await marketplaceApi.cart.list();
        setCartItems(items);
        showToast(`Added ${newItem.product.name.slice(0, 24)}... to Cart!`);
      } catch (error) {
        showToast(error instanceof Error ? error.message : 'Unable to add this product to your saved cart.');
      }
      return;
    }

    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === newItem.id);
      if (existing) {
        return prev.map((item) =>
          item.id === newItem.id ? { ...item, quantity: item.quantity + newItem.quantity } : item
        );
      }
      return [...prev, newItem];
    });

    showToast(`Added ${newItem.product.name.slice(0, 24)}... to Cart!`);
  };

  // 4. BUY NOW: Open checkout specifically for selected product with variation pickers
  const handleBuyNow = (itemOrProduct: Product | CartItem) => {
    if (!currentUser) {
      setAuthInitialMode('login');
      setAuthModalOpen(true);
      showToast('Please login or register as a buyer to continue.');
      return;
    }
    if (currentUser.accountType !== 'buyer') {
      showToast('Only buyer accounts can place orders.');
      return;
    }

    let targetItem: CartItem;

    if ('product' in itemOrProduct) {
      targetItem = itemOrProduct as CartItem;
    } else {
      const prod = itemOrProduct as Product;
      targetItem = {
        id: `buynow-${prod.id}-${Date.now()}`,
        product: prod,
        quantity: 1,
        selectedColor: prod.colors?.[0],
        selectedSize: prod.sizes?.[0],
        selectedVariation: prod.variations?.[0]?.options[0],
      };
    }

    setCheckoutItems([targetItem]);
    setCheckoutModalOpen(true);
  };

  // 2. QUANTITY MANAGEMENT
  const handleUpdateQuantity = (cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveItem(cartItemId);
      return;
    }
    if (currentUser?.accountType === 'buyer') {
      void marketplaceApi.cart.update(cartItemId, quantity)
        .then(() => marketplaceApi.cart.list())
        .then(({ items }) => setCartItems(items))
        .catch((error) => showToast(error instanceof Error ? error.message : 'Unable to update cart quantity.'));
      return;
    }
    setCartItems((prev) =>
      prev.map((item) => (item.id === cartItemId ? { ...item, quantity } : item))
    );
  };

  const handleRemoveItem = (cartItemId: string) => {
    // Remove immediately from the visible cart, then persist the deletion.
    // Keep a snapshot so a failed server request can restore the item safely.
    const previousItems = cartItems;
    setCartItems((current) => current.filter((item) => item.id !== cartItemId));

    if (currentUser?.accountType === 'buyer') {
      void marketplaceApi.cart.remove(cartItemId)
        .then(async () => {
          const { items } = await marketplaceApi.cart.list();
          setCartItems(items);
          showToast('Product removed from your cart.');
        })
        .catch(async (error) => {
          try {
            const { items } = await marketplaceApi.cart.list();
            setCartItems(items);
          } catch {
            setCartItems(previousItems);
          }
          showToast(error instanceof Error ? error.message : 'Unable to remove cart item. Please try again.');
        });
      return;
    }
  };

  const handleProceedCheckoutFromCart = (sellerId?: string) => {
    if (!currentUser) {
      setAuthInitialMode('login');
      setAuthModalOpen(true);
      showToast('Please login or register as a buyer to checkout.');
      return;
    }
    if (currentUser.accountType !== 'buyer') {
      showToast('Only buyer accounts can checkout.');
      return;
    }
    const selectedItems = sellerId ? cartItems.filter((item) => item.product.sellerId === sellerId) : cartItems;
    if (selectedItems.length === 0) { showToast('No products found for this seller.'); return; }
    setCheckoutItems(selectedItems);
    setCartDrawerOpen(false);
    setCheckoutModalOpen(true);
  };

  const handleOrderSuccess = (order: Order) => {
    const orderedProductIds = new Set((order.items || []).map((item) => item.productId));
    const remainingItems = cartItems.filter((item) => !orderedProductIds.has(item.product.id));
    setCartItems(remainingItems);
    if (currentUser?.accountType === 'buyer') {
      void marketplaceApi.cart.list().then(({ items }) => {
        const remainingServerItems = items.filter((item) => !orderedProductIds.has(item.product.id));
        return Promise.all(items.filter((item) => orderedProductIds.has(item.product.id)).map((item) => marketplaceApi.cart.remove(item.id)))
          .then(() => setCartItems(remainingServerItems));
      }).catch(() => showToast('Order placed, but the saved cart needs a refresh.'));
    } else {
      db.saveCart(remainingItems);
    }
    showToast(`Order #${order.orderNumber} placed successfully!`);
  };

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    showToast(`Welcome, ${user.fullName}!`);
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
      setCurrentUser(null);
      setCartItems([]);
      db.clearCart();
      setBuyerDashboardOpen(false);
      setSellerDashboardOpen(false);
      setLogisticsDashboardOpen(false);
      setAdminPanelOpen(false);
      setAuthModalOpen(false);
      setCheckoutModalOpen(false);
      setCartDrawerOpen(false);
      showToast('Signed out successfully.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to sign out. Please try again.');
    }
  };

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cartItems.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );

  // Collections from liveProducts (only approved products)
  const flashSaleProducts = useMemo(() => {
    if (activeFlashSale && activeFlashSale.productIds && activeFlashSale.productIds.length > 0) {
      return liveProducts.filter((p) => activeFlashSale.productIds.includes(p.id));
    }
    return liveProducts.filter((p) => p.isFlashSale);
  }, [liveProducts, activeFlashSale]);

  // One canonical catalogue: newest record wins when the same item was listed more than once.
  // Identity intentionally ignores price and seller so repeated copies do not create duplicate cards.
  const allProducts = useMemo(() => {
    const seen = new Set<string>();
    return [...liveProducts]
      .sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0))
      .filter((product) => {
        const name = String(product.name || '').normalize('NFKC').trim().toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
        const category = String(product.category || product.categoryId || '').normalize('NFKC').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
        const identity = `${name}::${category}`;
        if (!name || seen.has(identity)) return false;
        seen.add(identity);
        return true;
      });
  }, [liveProducts]);

  // Recheck the 24-hour boundary once per minute, including when the page stays open.
  const [catalogueClock, setCatalogueClock] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setCatalogueClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Latest is time-based: a new item leaves this row automatically after 24 hours.
  const newProducts = useMemo(() => {
    const now = catalogueClock;
    const twentyFourHours = 24 * 60 * 60 * 1000;
    return allProducts.filter((product) => {
      const createdAt = Date.parse(product.createdAt || '');
      return Number.isFinite(createdAt) && createdAt <= now && now - createdAt < twentyFourHours;
    });
  }, [allProducts, catalogueClock]);

  const catalogueWithoutLatest = useMemo(
    () => allProducts.filter((product) => !newProducts.some((latest) => latest.id === product.id)),
    [allProducts, newProducts]
  );

  // Apply catalogue controls consistently to All Products, search, and category results.
  const applyCatalogueFilters = useCallback((products: Product[]) => {
    let filtered = [...products];
    if (catalogueFilters.availability === 'in-stock') {
      filtered = filtered.filter((product) => product.stockQuantity !== 0 && product.stockLeft !== 0 && product.inStock !== false);
    }
    if (catalogueFilters.subcategoryId) filtered = filtered.filter((product) => product.subcategoryId === catalogueFilters.subcategoryId);
    if (catalogueFilters.minRating > 0) filtered = filtered.filter((product) => Number(product.rating || 0) >= catalogueFilters.minRating);
    const minPrice = catalogueFilters.minPrice.trim() === '' ? null : Number(catalogueFilters.minPrice);
    const maxPrice = catalogueFilters.maxPrice.trim() === '' ? null : Number(catalogueFilters.maxPrice);
    if (minPrice !== null && Number.isFinite(minPrice)) filtered = filtered.filter((product) => product.price >= minPrice);
    if (maxPrice !== null && Number.isFinite(maxPrice)) filtered = filtered.filter((product) => product.price <= maxPrice);
    if (catalogueFilters.sort === 'newest') filtered.sort((a, b) => (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0));
    if (catalogueFilters.sort === 'price-low') filtered.sort((a, b) => a.price - b.price);
    if (catalogueFilters.sort === 'price-high') filtered.sort((a, b) => b.price - a.price);
    if (catalogueFilters.sort === 'rating') filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviewsCount || 0) - (a.reviewsCount || 0));
    return filtered;
  }, [catalogueFilters]);
  const visibleCatalogueProducts = useMemo(() => applyCatalogueFilters(catalogueWithoutLatest), [applyCatalogueFilters, catalogueWithoutLatest]);
  const catalogueSubcategories = useMemo(() => {
    const options = new Map<string, string>();
    allProducts.forEach((product) => { if (product.subcategoryId && product.subcategoryName) options.set(product.subcategoryId, product.subcategoryName); });
    return Array.from(options, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [allProducts]);

  // Special offers are highlighted in one banner, not repeated in another product-card grid.
  const specialOfferProducts = useMemo(
    () => allProducts.filter((product) =>
      (product.isSpecialOffer || (product.discountPercentage || 0) >= 15) && !product.isFlashSale
    ),
    [allProducts]
  );

  // Search Results
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase();
    const serverMatches = remoteSearch?.query === q ? remoteSearch.products : null;
    return (serverMatches || allProducts).filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.description && p.description.toLowerCase().includes(q)) || (p.subcategoryName && p.subcategoryName.toLowerCase().includes(q)));
  }, [searchQuery, allProducts, remoteSearch]);
  const visibleSearchResults = useMemo(() => searchResults ? applyCatalogueFilters(searchResults) : null, [searchResults, applyCatalogueFilters]);

  // Category Filter Results
  const categoryFilteredProducts = useMemo(() => {
    if (!selectedCategory || selectedCategory === 'all') return null;
    const selected = db.getCategories().find((category) => category.id === selectedCategory);
    const selectedName = selected?.name.trim().toLocaleLowerCase();
    const selectedId = selectedCategory.trim().toLocaleLowerCase();
    return allProducts.filter((product) => {
      const productCategory = product.category.trim().toLocaleLowerCase();
      const productCategoryId = product.categoryId?.trim().toLocaleLowerCase();
      return productCategoryId === selectedId ||
        productCategory === selectedId ||
        (selectedName !== undefined && productCategory === selectedName);
    });
  }, [selectedCategory, allProducts]);
  const visibleCategoryProducts = useMemo(() => categoryFilteredProducts ? applyCatalogueFilters(categoryFilteredProducts) : null, [categoryFilteredProducts, applyCatalogueFilters]);

  const rememberSearch = (value: string) => {
    const query = value.trim().replace(/\s+/g, ' ');
    if (!query) return;
    setRecentSearches((current) => { const next = [query, ...current.filter((item) => item.toLocaleLowerCase() !== query.toLocaleLowerCase())].slice(0, 6); try { window.localStorage.setItem('kk-recent-searches', JSON.stringify(next)); } catch { /* storage may be disabled */ } return next; });
  };
  const handleSearchSubmit = (e: React.FormEvent) => { e.preventDefault(); rememberSearch(searchQuery); if (searchQuery.trim()) document.getElementById('search-results-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const handleSelectSearch = (value: string) => { setSearchQuery(value); rememberSearch(value); window.setTimeout(() => document.getElementById('search-results-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); };
  const searchSuggestions = useMemo(() => { const query = searchQuery.trim().toLocaleLowerCase(); if (!query) return []; return allProducts.filter((product) => product.name.toLocaleLowerCase().includes(query) || product.category.toLocaleLowerCase().includes(query) || (product.subcategoryName || '').toLocaleLowerCase().includes(query)).slice(0, 6).map((product) => product.name); }, [searchQuery, allProducts]);

  // A seller dashboard must only ever receive the currently authenticated seller.
  const activeSellerUser = currentUser?.accountType === 'seller' ? currentUser : null;

  // Phase 10: seller subscription warning is available throughout the storefront.
  const [globalSellerSubscription, setGlobalSellerSubscription] = useState<any>(null);
  const [globalSubscriptionPaymentAccount, setGlobalSubscriptionPaymentAccount] = useState<any>(null);
  const [globalWarningDismissed, setGlobalWarningDismissed] = useState(false);

  useEffect(() => {
    if (currentUser?.accountType !== 'seller') {
      setGlobalSellerSubscription(null);
      setGlobalSubscriptionPaymentAccount(null);
      setGlobalWarningDismissed(false);
      return;
    }
    let active = true;
    const loadSubscriptionWarning = async () => {
      try {
        const result = await marketplaceApi.subscriptions.sellerOverview();
        if (!active) return;
        setGlobalSellerSubscription(result.subscription || null);
        setGlobalSubscriptionPaymentAccount(result.paymentAccount || null);
      } catch {
        if (active) {
          setGlobalSellerSubscription(null);
          setGlobalSubscriptionPaymentAccount(null);
        }
      }
    };
    void loadSubscriptionWarning();
    const refreshTimer = window.setInterval(loadSubscriptionWarning, 30000);
    return () => { active = false; window.clearInterval(refreshTimer); };
  }, [currentUser?.id, currentUser?.accountType]);

  useEffect(() => {
    if (!globalWarningDismissed) return;
    const showAgainTimer = window.setTimeout(() => setGlobalWarningDismissed(false), 10000);
    return () => window.clearTimeout(showAgainTimer);
  }, [globalWarningDismissed]);

  const globalSub = globalSellerSubscription;
  const globalExpiryTime = globalSub?.expiresAt ? new Date(globalSub.expiresAt).getTime() : 0;
  const globalDaysToExpiry = globalExpiryTime ? Math.ceil((globalExpiryTime - Date.now()) / 86400000) : 999;
  const showGlobalSellerWarning = Boolean(activeSellerUser && !sellerDashboardOpen && !globalWarningDismissed &&
    globalSub && ['active', 'grace'].includes(globalSub.status) &&
    (globalSub.status === 'grace' || (globalDaysToExpiry >= 0 && globalDaysToExpiry <= 7)));


  const openBuyerDashboard = () => {
    if (!currentUser) {
      setAuthInitialMode('login');
      setAuthModalOpen(true);
      return;
    }
    if (currentUser.accountType !== 'buyer') {
      showToast('Access Restricted: Buyers only.');
      return;
    }
    setBuyerDashboardOpen(true);
  };

  const openSellerDashboard = () => {
    if (!currentUser) {
      setAuthInitialMode('login');
      setAuthModalOpen(true);
      return;
    }
    if (currentUser.accountType !== 'seller') {
      showToast('Access Restricted: Sellers only.');
      return;
    }
    setSellerDashboardOpen(true);
  };

  const openLogisticsDashboard = () => {
    if (!currentUser) {
      setAuthInitialMode('login');
      setAuthModalOpen(true);
      return;
    }
    if (currentUser.accountType !== 'logistics') {
      showToast('Access Restricted: Approved logistics companies only.');
      return;
    }
    setLogisticsDashboardOpen(true);
  };

  // Guests may open the admin sign-in screen; signed-in non-admin users are blocked.
  const openAdminPanel = () => {
    if (currentUser && currentUser.accountType !== 'admin') {
      showToast('Access Restricted: Super Admin only.');
      return;
    }
    setAdminPanelOpen(true);
  };

  return (
    <div className="kk-storefront min-h-screen bg-transparent flex flex-col selection:bg-[#E6007E] selection:text-white">
      {showGlobalSellerWarning && (
        <section role="alert" aria-live="assertive" className={"fixed top-2 left-2 right-2 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[min(760px,calc(100vw-2rem))] z-[100] rounded-2xl border-2 p-4 shadow-2xl animate-pulse " + (globalSub.status === 'grace' ? 'border-red-500 bg-red-50 text-red-950' : 'border-amber-500 bg-amber-50 text-amber-950')}>
          <button type="button" onClick={() => setGlobalWarningDismissed(true)} aria-label="Close subscription warning" className="absolute right-2 top-2 rounded-full bg-white p-1.5 text-slate-700 shadow"><X className="h-4 w-4" /></button>
          <div className="flex items-start gap-3 pr-8">
            <div className="mt-0.5 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-red-600 text-white shadow-lg ring-4 ring-red-200 animate-pulse"><AlertTriangle className="h-10 w-10 stroke-[3]" /></div>
            <div className="min-w-0 flex-1">
              <p className="text-base font-black uppercase tracking-wide text-red-700">🚨 DANGER ZONE — SELLER SUBSCRIPTION WARNING</p>
              <p className="mt-1 text-xs font-semibold">
                {globalSub.status === 'grace'
                  ? 'Your 7-day grace period is active. Renew now. If it ends, selling access will be suspended and your products hidden from buyers. Your saved products and account will not be deleted.'
                  : 'Your subscription expires in ' + globalDaysToExpiry + ' day(s). Renew before expiry to avoid interruption. If you do not renew during the 7-day grace period, selling access will be suspended and your products hidden from buyers; saved products and account data will remain.'}
              </p>
              <div className="mt-2 rounded-lg bg-white/80 p-2 text-xs">
                <p>Renewal amount: <b>{new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Number((Array.isArray(globalSub.plan) ? globalSub.plan[0] : globalSub.plan)?.price ?? globalSub.amountPaid ?? 1500))}</b></p>
                {globalSubscriptionPaymentAccount?.accountNumber && <p className="mt-1">Pay to {globalSubscriptionPaymentAccount.bankName}: <b>{globalSubscriptionPaymentAccount.accountNumber}</b> · {globalSubscriptionPaymentAccount.accountName}</p>}
              </div>
              <button type="button" onClick={() => setSellerDashboardOpen(true)} className="mt-3 rounded-lg bg-[#E6007E] px-4 py-2 text-xs font-black text-white">Open Seller Dashboard / Renew</button>
            </div>
          </div>
        </section>
      )}

      {/* 1. Top Contact Bar */}
      <TopContactBar />

      {/* 2. Header with Logo, Search, Account and Cart */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        searchSuggestions={searchSuggestions}
        recentSearches={recentSearches}
        onSelectSearch={handleSelectSearch}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onOpenCart={() => setCartDrawerOpen(true)}
        currentUser={currentUser}
        onOpenAuth={(mode) => {
          setAuthInitialMode(mode || 'login');
          setAuthModalOpen(true);
        }}
        onOpenDashboard={openBuyerDashboard}
        onOpenSellerDashboard={openSellerDashboard}
        onOpenAdminPanel={openAdminPanel}
        onOpenLogisticsDashboard={openLogisticsDashboard}
        onLogout={handleLogout}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
      />

      {/* 3. Navigation Menu Bar */}
      <NavigationBar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onSelectCategory={(catId) => {
          setSelectedCategory(catId);
          if (catId !== 'all') {
            window.setTimeout(() => {
              document.getElementById('category-products-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 0);
          }
        }}
        selectedCategory={selectedCategory}
        onOpenCart={() => setCartDrawerOpen(true)}
        onOpenAccount={() => {
          if (currentUser) {
            if (currentUser.accountType === 'seller') {
              setSellerDashboardOpen(true);
            } else if (currentUser.accountType === 'logistics') {
              openLogisticsDashboard();
            } else if (currentUser.accountType === 'admin') {
              openAdminPanel();
            } else {
              setBuyerDashboardOpen(true);
            }
          } else {
            setAuthInitialMode('login');
            setAuthModalOpen(true);
          }
        }}
        onOpenDashboard={openBuyerDashboard}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        cartCount={cartCount}
      />

      {/* Single live broadcast ticker: only the first published admin announcement */}
      <AnnouncementsSection announcements={publishedAnnouncements} />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-24 right-4 z-50 flex items-center gap-2.5 rounded-2xl border border-[#d6b45f]/50 bg-gradient-to-r from-[#063b2a] to-[#0b6846] px-4 py-3 text-white shadow-2xl animate-in slide-in-from-bottom-4 duration-200 md:bottom-6 md:right-6">
          <div className="rounded-full bg-[#d6b45f] p-1">
            <CheckCircle2 className="w-4 h-4 text-white" />
          </div>
          <span className="text-xs sm:text-sm font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="kk-marketplace-main min-h-screen flex-1 pb-0">
        {!searchResults && (
          <>
            <MainPromotionalBanner
              products={liveProducts}
              activeFlashSale={activeFlashSale}
              onSelectCategory={(catId) => setSelectedCategory(catId)}
              onOpenSellerRegistration={() => {
                setAuthInitialMode('register');
                setAuthModalOpen(true);
              }}
            />
            {/* Admin-published campaign artwork now sits directly below the hero, before product browsing. */}
            <DiscountAdvertisements
              promotions={activePromotions}
              onStartShopping={() => document.getElementById('all-products-section')?.scrollIntoView({ behavior: 'smooth' })}
              onSelectCategory={setSelectedCategory}
            />

            <CategoriesSection
              selectedCategory={selectedCategory}
              onSelectCategory={(catId) => {
                setSelectedCategory(catId);
                window.setTimeout(() => {
                  const targetId = catId === 'all' ? 'all-products-section' : 'category-products-section';
                  document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 0);
              }}
              products={liveProducts}
            />
            {!categoryFilteredProducts && (
              <>
            {/* Curated offer strip is shown before catalogue cards, not buried after the product grid. */}
            <SpecialOffersBanner
              products={specialOfferProducts}
              onViewDetails={(p) => setSelectedProductForDetail(p)}
            />

            {/* Time-limited flash sale campaign and countdown precede product discovery shelves. */}
            <FlashSalesSection
              products={flashSaleProducts}
              activeFlashSale={activeFlashSale}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              onViewDetails={(p) => setSelectedProductForDetail(p)}
            />

            {/* New arrivals appear here for their first 24 hours only. */}
            <NewProductsSection
              products={newProducts}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
              onViewDetails={(p) => setSelectedProductForDetail(p)}
            />

            {/* Distinct merchandising shelves use live approved products only. */}
            <MarketplaceShowcase
              products={liveProducts}
              onAddToCart={handleAddToCart}
              onViewDetails={(p) => setSelectedProductForDetail(p)}
            />

            {/* All products without duplicates from the Latest Products section. */}
            <section id="all-products-section" className="scroll-mt-24 mx-auto my-8 w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
              <div className="mb-5 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-center gap-2">
                  <span className="h-6 w-1.5 rounded-full bg-emerald-700" />
                  <h2 className="text-xl font-black tracking-tight text-emerald-950 sm:text-2xl">All Products</h2>
                </div>
                <p className="ml-3 mt-1 text-xs font-medium text-slate-500 sm:text-sm">Browse all approved products from trusted sellers on Kasuwar Kanawa ({visibleCatalogueProducts.length})</p>
              </div>
              <ProductCatalogueToolbar filters={catalogueFilters} onChange={setCatalogueFilters} resultCount={visibleCatalogueProducts.length} subcategories={catalogueSubcategories} />
              {visibleCatalogueProducts.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No additional products beyond Latest Products yet.</div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {visibleCatalogueProducts.map((product) => (
                    <ProductCard key={product.id} product={product} onAddToCart={handleAddToCart} onBuyNow={handleBuyNow} onViewDetails={(p) => setSelectedProductForDetail(p)} />
                  ))}
                </div>
              )}
            </section>

            <TrustBadges />
              </>
            )}
          </>
        )}

        {/* Active Search Results View (if search active) */}
        {searchResults && (
          <section
            id="search-results-section"
            className="mx-auto my-10 w-full max-w-[1440px] px-3 sm:px-6"
          >
            <div className="mb-5 flex items-center justify-between gap-3 rounded-[22px] border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center gap-2">
                <Search className="w-5 h-5 text-[#E6007E]" />
                <h2 className="text-lg font-black tracking-tight text-slate-950 sm:text-2xl">
                  Search Results for "{searchQuery}" ({visibleSearchResults?.length || 0})
                </h2>
              </div>
              <button
                onClick={() => setSearchQuery('')}
                className="text-xs font-bold text-slate-500 hover:text-red-500 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Clear Search</span>
              </button>
            </div>

            <ProductCatalogueToolbar filters={catalogueFilters} onChange={setCatalogueFilters} resultCount={visibleSearchResults?.length || 0} subcategories={catalogueSubcategories} />
            {visibleSearchResults?.length === 0 ? (
              <div className="rounded-[26px] border border-emerald-100 bg-white p-10 text-center shadow-sm sm:p-14">
                <p className="text-base font-bold text-slate-700">
                  No products matched your search.
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Try searching for "Redmi", "Shadda", "Fan", or "Earbuds".
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {visibleSearchResults?.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={handleAddToCart}
                    onBuyNow={handleBuyNow}
                    onViewDetails={(p) => setSelectedProductForDetail(p)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Category Filter Section View (if a category is explicitly chosen) */}
        {categoryFilteredProducts && (
          <section
            id="category-products-section"
            className="mx-auto my-10 w-full max-w-[1440px] px-3 sm:px-6"
          >
            <div className="mb-5 flex items-center justify-between gap-3 rounded-[22px] border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center gap-2">
                <span className="inline-block h-7 w-1.5 rounded-full bg-[#d6b45f]" />
                <h2 className="text-lg font-black capitalize tracking-tight text-slate-950 sm:text-2xl">
                  {selectedCategory} Category ({visibleCategoryProducts?.length || 0} items)
                </h2>
              </div>
              <button
                onClick={() => setSelectedCategory('all')}
                className="cursor-pointer rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                Reset Filter
              </button>
            </div>

            <ProductCatalogueToolbar filters={catalogueFilters} onChange={setCatalogueFilters} resultCount={visibleCategoryProducts?.length || 0} subcategories={catalogueSubcategories} />
            {visibleCategoryProducts?.length === 0 ? (
              <div className="rounded-[26px] border border-emerald-100 bg-white p-10 text-center text-sm text-slate-500 shadow-sm">Babu kayayyaki a wannan category tukuna.</div>
            ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {visibleCategoryProducts?.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={handleAddToCart}
                  onBuyNow={handleBuyNow}
                  onViewDetails={(p) => setSelectedProductForDetail(p)}
                />
              ))}
            </div>
            )}
          </section>
        )}


      </main>

      {/* Product Details Modal (Colors, Sizes, Variations, Reviews, WhatsApp, Report) */}
      {selectedProductForDetail && (
        <ProductDetailModal
          product={selectedProductForDetail}
          isOpen={!!selectedProductForDetail}
          onClose={() => setSelectedProductForDetail(null)}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          currentUser={currentUser}
          onRequireLogin={() => {
            setAuthInitialMode('login');
            setAuthModalOpen(true);
          }}
        />
      )}

      {/* Cart Drawer Component */}
      {cartDrawerOpen && (
        <CartDrawer
          isOpen={cartDrawerOpen}
          onClose={() => setCartDrawerOpen(false)}
          items={cartItems}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onProceedCheckout={handleProceedCheckoutFromCart}
        />
      )}

      {/* Checkout Modal Component (Shipping info, OPay confirmation, COD) */}
      {checkoutModalOpen && (
        <CheckoutModal
          isOpen={checkoutModalOpen}
          onClose={() => setCheckoutModalOpen(false)}
          items={checkoutItems}
          currentUser={currentUser}
          onOrderSuccess={handleOrderSuccess}
          onOpenDashboard={openBuyerDashboard}
        />
      )}

      {/* Auth Modal (Buyer Registration, Login, Forgot Password) */}
      {authModalOpen && (
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onLoginSuccess={handleLoginSuccess}
          initialMode={authInitialMode}
        />
      )}

      {/* Buyer Dashboard Component (Profile, 10-status Orders, OPay approval simulation) */}
      {buyerDashboardOpen && currentUser?.accountType === 'buyer' && (
        <BuyerDashboard
          user={currentUser}
          onUpdateUser={(updated) => {
            setCurrentUser(updated);
          }}
          onClose={() => setBuyerDashboardOpen(false)}
          onContinueShopping={() => {
            const el = document.getElementById('popular-products-section');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      )}

      {/* Seller Dashboard Component (Phase 4 Deliverable) */}
      {sellerDashboardOpen && activeSellerUser?.accountType === 'seller' && (
        <SellerDashboard
          isOpen={sellerDashboardOpen}
          onClose={() => setSellerDashboardOpen(false)}
          seller={activeSellerUser}
          onProductUpdated={refreshLiveProducts}
          onOpenSuperAdmin={openAdminPanel}
        />
      )}

      {/* Logistics Company Dashboard (approved logistics accounts only) */}
      {logisticsDashboardOpen && currentUser?.accountType === 'logistics' && (
        <LogisticsDashboard
          user={currentUser}
          onClose={() => setLogisticsDashboardOpen(false)}
          onLogout={handleLogout}
          onDataChanged={refreshLiveProducts}
        />
      )}

      {/* Super Admin CPanel Modal (Full Phase 8 Suite) */}
      {adminPanelOpen && (
        <AdminPanelModal
          isOpen={adminPanelOpen}
          onClose={() => setAdminPanelOpen(false)}
          onDataChanged={refreshLiveProducts}
          currentUser={currentUser}
          onAdminLogin={(adminUser) => {
            if (adminUser.accountType !== 'admin') {
              showToast('Access Restricted: Super Admin only.');
              return;
            }
            setCurrentUser(adminUser);
            setAdminPanelOpen(false);
            refreshLiveProducts();
          }}
        />
      )}

      <Footer
        onSelectCategory={(catId) => {
          setSelectedCategory(catId);
          window.scrollTo({ top: 400, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
