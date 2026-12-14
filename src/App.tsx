import React, { useEffect, useRef, useState } from 'react';
import { Zap, SlidersHorizontal, ArrowUpRight, Sparkles } from 'lucide-react';
import { filterAndSortProducts } from './lib/marketplaceLogic';
import {
  deleteCartItemFirestore,
  loadCartFromFirestore,
  signInWithGoogleDrive,
  signOutFirebase,
  subscribeAuth,
  upsertCartItemFirestore,
} from './lib/firebase';
import type { CartItem, Inquiry, Order, Product, UserProfile } from './lib/types';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProductCard } from './components/ProductCard';
import { CategoriesGrid, type CategoryTile } from './components/CategoriesGrid';
import { DarazMallStrip } from './components/DarazMallStrip';
import { ProductQuickViewModal } from './components/ProductQuickViewModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { InquiryTrackModal, type InfoModalMode } from './components/InquiryTrackModal';
import { ShoppingAdvisorDrawer } from './components/ShoppingAdvisorDrawer';
import { AdminDashboard } from './components/AdminDashboard';
import { GoogleSignInButton } from './components/GoogleSignInButton';

/**
 * Prominent Header Brand Logo Config:
 * Swap this path/URL anytime to replace the main header logo without breaking layout proportions.
 * Near-black backgrounds are automatically removed via canvas transparency processing.
 */
export const HEADER_LOGO_URL =
  '/assets/aistudio/Gemini_Generated_Image_f469cef469cef469-Photoroom_3e6d827b.png';

const GUEST_CART_KEY = 'daraz_bd_guest_cart_v1';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSubCategory, setSelectedSubCategory] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [activeTileId, setActiveTileId] = useState('');
  const [priceRange, setPriceRange] = useState<'ALL' | 'UNDER_2K' | '2K_10K' | 'OVER_10K'>('ALL');
  const [sort, setSort] = useState('popular');
  const [viewMode, setViewMode] = useState<'STORE' | 'ADMIN'>('STORE');
  const [language, setLanguage] = useState<'EN' | 'BN'>('EN');

  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [requestedCartStep, setRequestedCartStep] = useState<'CART' | 'CHECKOUT'>('CART');
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [infoModal, setInfoModal] = useState<InfoModalMode>(null);

  const [secondsLeft, setSecondsLeft] = useState(7 * 3600 + 45 * 60 + 30);
  const flashRef = useRef<HTMLElement>(null);
  const feedRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 8 * 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  async function fetchMarketplaceData() {
    setLoading(true);
    setLoadError('');
    try {
      const [pRes, oRes, iRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/orders'),
        fetch('/api/inquiries'),
      ]);
      if (!pRes.ok) throw new Error('Unable to load marketplace catalog.');
      const pData = await pRes.json();
      const oData = oRes.ok ? await oRes.json() : { orders: [] };
      const iData = iRes.ok ? await iRes.json() : { inquiries: [] };
      const loadedProducts = (pData.products || []) as Product[];
      setProducts(loadedProducts);
      setOrders(oData.orders || []);
      setInquiries(iData.inquiries || []);
      return loadedProducts;
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load catalog.');
      return [] as Product[];
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchMarketplaceData();
  }, []);

  useEffect(() => {
    try {
      const saved =
        localStorage.getItem(GUEST_CART_KEY) || localStorage.getItem('amarbazar_guest_cart_v1');
      if (saved && !user) {
        setCart(JSON.parse(saved) as CartItem[]);
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  useEffect(() => {
    const unsub = subscribeAuth(async (profile) => {
      setUser(profile);
      if (profile && products.length > 0) {
        try {
          const remoteCart = await loadCartFromFirestore(profile.uid, products);
          if (remoteCart.length > 0) {
            setCart(remoteCart);
          }
        } catch {
          // keep local cart if offline/unseeded
        }
      }
    });
    return unsub;
  }, [products.length]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
      } catch {
        // ignore quota errors
      }
    }
  }, [cart, user]);

  function resetAllFilters() {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedSubCategory('');
    setSelectedBrand('');
    setActiveTileId('');
    setPriceRange('ALL');
  }

  function handleSelectCategory(cat: string, sub = '') {
    setSelectedCategory(cat);
    setSelectedSubCategory(sub);
    setSelectedBrand('');
    setActiveTileId('');
  }

  function handleSelectTile(tile: CategoryTile) {
    if (activeTileId === tile.id) {
      resetAllFilters();
      return;
    }
    setActiveTileId(tile.id);
    setSelectedCategory(tile.category);
    setSelectedSubCategory(tile.subCategory || '');
    setSelectedBrand('');
    setSearchQuery(tile.query || '');
    feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleSelectBrand(brand: string) {
    if (!brand || selectedBrand.toLowerCase() === brand.toLowerCase()) {
      setSelectedBrand('');
      return;
    }
    setSelectedBrand(brand);
    setSelectedCategory('All');
    setSelectedSubCategory('');
    setActiveTileId('');
    setSearchQuery('');
    feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleGoogleSignIn() {
    setAuthLoading(true);
    try {
      await signInWithGoogleDrive();
    } catch (err) {
      console.error('Google sign-in aborted or failed:', err);
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await signOutFirebase();
    setUser(null);
  }

  async function handleAddToCart(
    product: Product,
    variant?: string,
    quantity = 1,
    openCheckoutDirectly = false
  ) {
    const chosenVariant = variant || product.variants[0] || 'Standard';
    const itemId = `${product.id}_${chosenVariant.replace(/[^a-zA-Z0-9]/g, '_')}`;
    const existing = cart.find((c) => c.id === itemId);

    const updatedItem: CartItem = existing
      ? {
          ...existing,
          quantity: Math.min(Math.max(1, product.stock), existing.quantity + quantity),
        }
      : {
          id: itemId,
          productId: product.id,
          variant: chosenVariant,
          quantity: Math.min(Math.max(1, product.stock), Math.max(1, quantity)),
          product,
        };

    setCart((prev) =>
      existing
        ? prev.map((c) => (c.id === itemId ? updatedItem : c))
        : [updatedItem, ...prev]
    );
    setRequestedCartStep(openCheckoutDirectly ? 'CHECKOUT' : 'CART');
    setCartOpen(true);

    if (user) {
      await upsertCartItemFirestore(user.uid, updatedItem).catch(() => {});
    }
  }

  async function handleUpdateQty(id: string, qty: number) {
    if (qty <= 0) {
      await handleRemoveItem(id);
      return;
    }
    let nextItem: CartItem | undefined;
    setCart((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          nextItem = { ...c, quantity: Math.min(Math.max(1, c.product.stock), qty) };
          return nextItem;
        }
        return c;
      })
    );
    if (user && nextItem) {
      await upsertCartItemFirestore(user.uid, nextItem).catch(() => {});
    }
  }

  async function handleRemoveItem(id: string) {
    setCart((prev) => prev.filter((c) => c.id !== id));
    if (user) {
      await deleteCartItemFirestore(user.uid, id).catch(() => {});
    }
  }

  async function handleOrderSuccess() {
    const previousCart = [...cart];
    setCart([]);
    localStorage.removeItem(GUEST_CART_KEY);
    if (user) {
      await Promise.allSettled(
        previousCart.map((item) => deleteCartItemFirestore(user.uid, item.id))
      );
    }
    await fetchMarketplaceData();
  }

  const hh = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mm = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const flashProducts = products.filter((p) => p.isFlashSale);

  const minPrice =
    priceRange === '2K_10K' ? 2000 : priceRange === 'OVER_10K' ? 10000 : 0;
  const maxPrice =
    priceRange === 'UNDER_2K' ? 2000 : priceRange === '2K_10K' ? 10000 : 0;

  const filteredProducts = filterAndSortProducts(products, {
    query: searchQuery,
    category: selectedCategory,
    subCategory: selectedSubCategory,
    brand: selectedBrand,
    minPrice,
    maxPrice,
    sort,
  });

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const isDefaultHome =
    !searchQuery && selectedCategory === 'All' && !selectedSubCategory && !selectedBrand;

  const feedTitle = selectedBrand
    ? `${selectedBrand} Official Store`
    : selectedSubCategory
    ? `${selectedCategory} · ${selectedSubCategory}`
    : selectedCategory !== 'All'
    ? selectedCategory
    : searchQuery
    ? `Search: "${searchQuery}"`
    : 'Just For You';

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F6]">
      <Header
        logoUrl={HEADER_LOGO_URL}
        language={language}
        onToggleLanguage={() => setLanguage((prev) => (prev === 'EN' ? 'BN' : 'EN'))}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          setActiveTileId('');
        }}
        onResetFilters={resetAllFilters}
        cartCount={cartCount}
        onOpenCart={() => {
          setRequestedCartStep('CART');
          setCartOpen(true);
        }}
        user={user}
        onLogout={handleLogout}
        onOpenModal={(tab) => setInfoModal(tab)}
        onOpenAdvisor={() => setAdvisorOpen(true)}
        viewMode={viewMode}
        onToggleView={setViewMode}
      />

      {/* Mobile Compact Action Row */}
      <div className="sm:hidden bg-white border-b border-gray-200 px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto scrollbar-hide text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => setInfoModal('TRACK')}
          className="text-gray-700 whitespace-nowrap"
        >
          Track Order
        </button>
        <button
          type="button"
          onClick={() => setAdvisorOpen(true)}
          className="text-[#F85606] flex items-center gap-1 whitespace-nowrap"
        >
          <Sparkles className="w-3 h-3" /> Advisor
        </button>
        <button
          type="button"
          onClick={() => setViewMode(viewMode === 'ADMIN' ? 'STORE' : 'ADMIN')}
          className="text-gray-700 whitespace-nowrap"
        >
          {viewMode === 'ADMIN' ? 'Storefront' : 'Admin'}
        </button>
        {!user && (
          <GoogleSignInButton
            onClick={handleGoogleSignIn}
            disabled={authLoading}
            label="Login"
          />
        )}
      </div>

      <main className="flex-1 pb-12">
        {viewMode === 'ADMIN' ? (
          <AdminDashboard
            products={products}
            orders={orders}
            inquiries={inquiries}
            user={user}
            onGoogleSignIn={handleGoogleSignIn}
            onRefresh={async () => {
              await fetchMarketplaceData();
            }}
          />
        ) : (
          <>
            {isDefaultHome && (
              <HeroSection
                onSelectCategory={(cat) => handleSelectCategory(cat)}
                onJumpFlashSale={() =>
                  flashRef.current?.scrollIntoView({ behavior: 'smooth' })
                }
                onOpenAppModal={() => setInfoModal('APP')}
              />
            )}

            {/* Flash Sale Section */}
            {isDefaultHome && flashProducts.length > 0 && (
              <section ref={flashRef} className="max-w-7xl mx-auto px-3 sm:px-6 mt-5">
                <div className="bg-white rounded-md border border-gray-200/80 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-gray-100 mb-4">
                    <div className="flex items-center gap-4 flex-wrap">
                      <h2 className="text-lg sm:text-xl font-display font-extrabold text-[#F85606] flex items-center gap-1.5">
                        <Zap className="w-5 h-5 fill-[#F85606]" /> Flash Sale
                      </h2>
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-gray-500 hidden sm:inline">Ending in</span>
                        <span className="bg-[#F85606] text-white font-mono-num font-bold px-2 py-1 rounded-sm">
                          {hh}
                        </span>
                        <span className="font-bold text-[#F85606]">:</span>
                        <span className="bg-[#F85606] text-white font-mono-num font-bold px-2 py-1 rounded-sm">
                          {mm}
                        </span>
                        <span className="font-bold text-[#F85606]">:</span>
                        <span className="bg-[#F85606] text-white font-mono-num font-bold px-2 py-1 rounded-sm">
                          {ss}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectCategory('Electronics')}
                      className="text-xs font-bold text-[#F85606] border border-[#F85606] hover:bg-[#F85606] hover:text-white px-3.5 py-1.5 rounded transition-colors flex items-center gap-1 whitespace-nowrap"
                    >
                      Shop All Products <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                    {flashProducts.slice(0, 6).map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        showProgress
                        onQuickView={setQuickViewProduct}
                        onAddToCart={(prod) => void handleAddToCart(prod)}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* DarazMall Official Stores Strip */}
            <DarazMallStrip
              activeBrand={selectedBrand}
              onSelectBrand={handleSelectBrand}
              onShopMore={() => feedRef.current?.scrollIntoView({ behavior: 'smooth' })}
            />

            {/* 16-Tile Categories Grid (8 cols x 2 rows) */}
            <CategoriesGrid
              activeTileId={activeTileId}
              onSelectTile={handleSelectTile}
            />

            {/* Just For You Product Feed */}
            <section ref={feedRef} className="max-w-7xl mx-auto px-3 sm:px-6 mt-7">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base sm:text-lg font-display font-bold text-gray-900">
                    {feedTitle}
                  </h2>
                  {(!isDefaultHome || priceRange !== 'ALL') && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="text-xs font-semibold text-[#F85606] hover:underline"
                    >
                      Reset filters
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="flex items-center gap-1 p-1 bg-white border border-gray-200 rounded-md">
                    {(
                      [
                        ['ALL', 'All Prices'],
                        ['UNDER_2K', 'Under ৳2k'],
                        ['2K_10K', '৳2k–10k'],
                        ['OVER_10K', '৳10k+'],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => setPriceRange(val)}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                          priceRange === val
                            ? 'bg-[#F85606] text-white'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-md px-2.5 py-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-gray-500" />
                    <select
                      aria-label="Sort products"
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                      className="bg-transparent text-xs font-medium text-gray-700 focus:outline-none cursor-pointer"
                    >
                      <option value="popular">Best Selling</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                    </select>
                  </div>
                </div>
              </div>

              {loadError ? (
                <div className="bg-white rounded-md p-10 text-center border border-red-200">
                  <p className="text-sm font-semibold text-red-700 mb-2">{loadError}</p>
                  <button
                    type="button"
                    onClick={() => void fetchMarketplaceData()}
                    className="bg-[#F85606] text-white text-xs font-bold px-4 py-2 rounded"
                  >
                    Retry
                  </button>
                </div>
              ) : loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className="bg-white rounded-md h-64 animate-pulse border border-gray-200"
                    />
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="bg-white rounded-md p-12 text-center border border-gray-200">
                  <p className="text-sm font-semibold text-gray-800 mb-1">
                    No matching products found
                  </p>
                  <p className="text-xs text-gray-500 mb-4">
                    Try clearing your search keyword or adjusting price filters.
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="bg-[#F85606] hover:bg-[#E04A00] text-white text-xs font-bold px-4 py-2 rounded"
                  >
                    Show All Products
                  </button>
                </div>
              ) : (
                <div
                  data-testid="product-grid"
                  className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3"
                >
                  {filteredProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      onQuickView={setQuickViewProduct}
                      onAddToCart={(prod) => void handleAddToCart(prod)}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="bg-[#1A202C] text-gray-300 text-xs py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <h4 className="font-display font-bold text-white mb-2.5">Customer Care</h4>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => setInfoModal('SUPPORT')}
                  className="hover:text-white transition-colors"
                >
                  Help Center
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setInfoModal('TRACK')}
                  className="hover:text-white transition-colors"
                >
                  Track Your Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setAdvisorOpen(true)}
                  className="hover:text-white transition-colors"
                >
                  AI Shopping Advisor
                </button>
              </li>
            </ul>
          </div>
          <div>
            <div className="bg-white px-2.5 py-1.5 rounded inline-flex items-center mb-2.5">
              <img
                src="/assets/aistudio/Daraz_Logo__1__e5827577.png"
                alt="Daraz Bangladesh"
                className="h-5 w-auto object-contain"
              />
            </div>
            <h4 className="font-display font-bold text-white mb-2">Daraz Bangladesh</h4>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => setInfoModal('SELLER')}
                  className="hover:text-white transition-colors"
                >
                  Become a Seller
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setViewMode('ADMIN')}
                  className="hover:text-white transition-colors"
                >
                  Seller &amp; Admin Center
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setInfoModal('APP')}
                  className="hover:text-white transition-colors"
                >
                  Save More on App
                </button>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-display font-bold text-white mb-2.5">Payment Methods</h4>
            <p className="text-gray-400 leading-relaxed">
              Cash on Delivery, bKash, Nagad, Visa &amp; Mastercard
            </p>
          </div>
          <div>
            <h4 className="font-display font-bold text-white mb-2.5">Nationwide Delivery</h4>
            <p className="text-gray-400 leading-relaxed tabular-nums">
              Inside Dhaka: ৳60 (24–48h) <br />
              Outside Dhaka: ৳120 (2–4 days)
            </p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 pt-4 border-t border-gray-800 text-center text-gray-500">
          © {new Date().getFullYear()} Daraz Bangladesh Marketplace.
        </div>
      </footer>

      {quickViewProduct && (
        <ProductQuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
          onAddToCart={(p, variant, qty) => void handleAddToCart(p, variant, qty, false)}
          onBuyNow={(p, variant, qty) => void handleAddToCart(p, variant, qty, true)}
          onSelectBrand={(brand) => handleSelectBrand(brand)}
        />
      )}

      <CartCheckoutDrawer
        open={cartOpen}
        requestedStep={requestedCartStep}
        onClose={() => setCartOpen(false)}
        items={cart}
        user={user}
        onGoogleSignIn={handleGoogleSignIn}
        onUpdateQty={(id, qty) => void handleUpdateQty(id, qty)}
        onRemoveItem={(id) => void handleRemoveItem(id)}
        onOrderSuccess={() => void handleOrderSuccess()}
      />

      <ShoppingAdvisorDrawer
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        products={products}
        onQuickView={(p) => setQuickViewProduct(p)}
      />

      <InquiryTrackModal
        mode={infoModal}
        user={user}
        onGoogleSignIn={handleGoogleSignIn}
        onOpenAdmin={() => setViewMode('ADMIN')}
        onOpenAdvisor={() => setAdvisorOpen(true)}
        onSwitchMode={(next) => setInfoModal(next)}
        onClose={() => setInfoModal(null)}
      />
    </div>
  );
}
