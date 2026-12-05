import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import {
  SUBCATEGORY_TO_MACRO,
  type CategoryId,
  type MacroCategoryId,
  type Product,
  type ProductVariant,
  type SubcategoryId,
} from './data/catalog';
import { useSiteContent } from './context/SiteContentContext';
import { AccountProvider } from './context/AccountContext';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { CategoryBento } from './components/CategoryBento';
import type { DeliveryFilter } from './components/CatalogSection';
import { AboutSection } from './components/AboutSection';
import { BreadcrumbBar } from './components/BreadcrumbBar';
import { SubstratesBanner } from './components/SubstratesBanner';
import { ShippingLagSection } from './components/ShippingLagSection';
import { BreedersAndFairs } from './components/BreedersAndFairs';
import type { CartItem } from './components/CartDrawer';
import type { AccountTab } from './components/AccountModal';
import { Footer } from './components/Footer';
import { QuickFloatingBar } from './components/QuickFloatingBar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MaintenanceScreen } from './components/MaintenanceScreen';
import { NotFoundView } from './components/NotFoundView';
import type { LegalTab } from './components/LegalModal';
import { CookieBanner } from './components/CookieBanner';
import { ProductGridSkeleton, SectionSkeleton } from './components/ProgressiveImage';

// Lazy-loaded heavy below-the-fold sections, route views & on-demand modals/drawers for faster FCP/LCP/TBT
const DevEditorStudio = lazy(() => import('./components/dev/DevEditorStudio'));
const CategoryExplorerView = lazy(() =>
  import('./components/CategoryExplorerView').then((m) => ({ default: m.CategoryExplorerView })),
);
const CatalogSection = lazy(() =>
  import('./components/CatalogSection').then((m) => ({ default: m.CatalogSection })),
);
const BreedersShowcaseSection = lazy(() =>
  import('./components/BreedersShowcaseSection').then((m) => ({ default: m.BreedersShowcaseSection })),
);
const GallerySection = lazy(() =>
  import('./components/GallerySection').then((m) => ({ default: m.GallerySection })),
);
const ProductModal = lazy(() =>
  import('./components/ProductModal').then((m) => ({ default: m.ProductModal })),
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer })),
);
const WishlistDrawer = lazy(() =>
  import('./components/WishlistDrawer').then((m) => ({ default: m.WishlistDrawer })),
);
const AccountModal = lazy(() =>
  import('./components/AccountModal').then((m) => ({ default: m.AccountModal })),
);
const SearchModal = lazy(() =>
  import('./components/SearchModal').then((m) => ({ default: m.SearchModal })),
);
const LegalModal = lazy(() =>
  import('./components/LegalModal').then((m) => ({ default: m.LegalModal })),
);
const SpiderChatbot = lazy(() =>
  import('./components/SpiderChatbot').then((m) => ({ default: m.SpiderChatbot })),
);

const TRACKED_SECTIONS = ['catalogo', 'chi-siamo', 'substrati', 'riproduttori', 'galleria', 'spedizioni', 'fiere'];
const VALID_HOME_ANCHORS = new Set([...TRACKED_SECTIONS, 'top', 'recensioni', 'admin', '']);
const WISHLIST_STORAGE_KEY = 'castros_exotics_v2_wishlist';
const COOKIE_CONSENT_KEY = 'castros_cookie_consent_v1';

type AppRoute =
  | { kind: 'home' }
  | { kind: 'macro'; macroId: MacroCategoryId }
  | { kind: 'subcategory'; macroId: MacroCategoryId; subcategoryId: SubcategoryId }
  | { kind: 'filtered'; filter: DeliveryFilter }
  | { kind: 'not-found'; path: string };

const VALID_MACROS: MacroCategoryId[] = ['rettili', 'aracnidi', 'artropodi', 'acquatici', 'starter-kit', 'terraristica'];

function parseCurrentRoute(hash: string, pathname = ''): AppRoute {
  const cleanPath = pathname.replace(/\/+$/, '');
  if (cleanPath && cleanPath !== '' && cleanPath !== '/index.html') {
    return { kind: 'not-found', path: cleanPath };
  }
  const clean = hash.replace(/^#\/?/, '').replace(/\/+$/, '').trim();
  if (!clean || VALID_HOME_ANCHORS.has(clean)) {
    return { kind: 'home' };
  }
  if (clean.startsWith('catalogo/')) {
    const sub = clean.split('/')[1];
    if (sub === 'per-iniziare') return { kind: 'filtered', filter: 'beginner' };
    if (sub === 'spedibili') return { kind: 'filtered', filter: 'shippable' };
    if (sub === 'ritiro-fiera') return { kind: 'filtered', filter: 'fair' };
    if (sub === 'preferiti') return { kind: 'filtered', filter: 'wishlist' };
    return { kind: 'not-found', path: `#/${clean}` };
  }
  if (clean.startsWith('categoria/')) {
    const parts = clean.split('/').filter(Boolean);
    const rawMacro = parts[1] as MacroCategoryId | undefined;
    const rawSub = parts[2] as SubcategoryId | undefined;
    if (!rawMacro || !VALID_MACROS.includes(rawMacro) || parts.length > 3) {
      return { kind: 'not-found', path: `#/${clean}` };
    }
    if (rawSub) {
      if (SUBCATEGORY_TO_MACRO[rawSub] === rawMacro) {
        return { kind: 'subcategory', macroId: rawMacro, subcategoryId: rawSub };
      }
      return { kind: 'not-found', path: `#/${clean}` };
    }
    return { kind: 'macro', macroId: rawMacro };
  }
  return { kind: 'not-found', path: `#/${clean}` };
}

function AppShell() {
  const {
    content,
    isDev,
    visualMode,
    authModalOpen,
    maintenancePreview,
    setMaintenancePreview,
    setByPath,
  } = useSiteContent();
  const [lang, setLang] = useState<'it' | 'en'>('it');
  const [route, setRoute] = useState<AppRoute>(() =>
    parseCurrentRoute(window.location.hash, window.location.pathname),
  );
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [activeMacroFilter, setActiveMacroFilter] = useState<MacroCategoryId | 'all'>('all');
  const [deliveryFilter, setDeliveryFilter] = useState<DeliveryFilter>('all');
  const [activeSection, setActiveSection] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: LegalTab }>({ open: false, tab: 'privacy' });
  const [cookieBannerVisible, setCookieBannerVisible] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(COOKIE_CONSENT_KEY);
    } catch {
      return false;
    }
  });

  const handleCookieChoice = useCallback((choice: 'accepted' | 'essential') => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ choice, at: new Date().toISOString() }));
    } catch {
      /* ignore */
    }
    setCookieBannerVisible(false);
  }, []);

  useEffect(() => {
    const syncRoute = () => {
      setRoute(parseCurrentRoute(window.location.hash, window.location.pathname));
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  // Ensure navigating to category/filtered/404 pages always resets scroll immediately to top
  useEffect(() => {
    if (route.kind !== 'home') {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
    }
  }, [route]);

  const navigateToHome = useCallback((scrollToId?: string) => {
    if (window.location.pathname && window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
      try {
        window.history.replaceState(null, '', '/#/');
      } catch {
        /* ignore */
      }
    } else if (window.location.hash && window.location.hash !== '#/' && window.location.hash !== '#') {
      window.location.hash = '/';
    }
    setRoute({ kind: 'home' });
    if (scrollToId) {
      window.setTimeout(() => {
        document.getElementById(scrollToId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const navigateToFilteredCatalog = useCallback((filter: DeliveryFilter) => {
    setActiveCategory('all');
    setActiveMacroFilter('all');
    setDeliveryFilter(filter);
    const slugMap: Record<DeliveryFilter, string> = {
      all: 'tutti',
      featured: 'in-evidenza',
      beginner: 'per-iniziare',
      shippable: 'spedibili',
      fair: 'ritiro-fiera',
      wishlist: 'preferiti',
    };
    const targetHash = `#/catalogo/${slugMap[filter]}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute({ kind: 'filtered', filter });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToMacro = useCallback((macroId: MacroCategoryId) => {
    setDeliveryFilter('all');
    const targetHash = `#/categoria/${macroId}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute({ kind: 'macro', macroId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const navigateToSubcategory = useCallback((macroId: MacroCategoryId, subcategoryId: SubcategoryId) => {
    setDeliveryFilter('all');
    const targetHash = `#/categoria/${macroId}/${subcategoryId}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute({ kind: 'subcategory', macroId, subcategoryId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<AccountTab>('orders');
  const [searchOpen, setSearchOpen] = useState(false);
  const [preselectedFair, setPreselectedFair] = useState('');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      /* ignore */
    }
  }, [wishlistIds]);

  const products = content.products;
  const selectedProduct = useMemo(
    () => (selectedProductId ? products.find((p) => p.id === selectedProductId) ?? null : null),
    [products, selectedProductId],
  );
  const substrates = useMemo(() => products.filter((p) => p.category === 'substrati'), [products]);
  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds],
  );
  const cartCount = useMemo(() => cartItems.reduce((acc, i) => acc + i.quantity, 0), [cartItems]);
  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce((acc, item) => {
        const unit = item.variant ? item.variant.price : item.product.price;
        return acc + unit * item.quantity;
      }, 0),
    [cartItems],
  );

  // Global Ctrl+K / Cmd+K quick search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Scroll-spy to highlight current section in top navigation
  useEffect(() => {
    const onScroll = () => {
      const offset = window.scrollY + 210;
      let current = '';
      for (const id of TRACKED_SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= offset) {
          current = id;
        }
      }
      setActiveSection(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 2800);
  };

  const handleToggleWishlist = (product: Product) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(product.id);
      if (exists) {
        showToast(`Rimosso dai preferiti: ${product.name}`);
        return prev.filter((id) => id !== product.id);
      }
      showToast(`Salvato nei preferiti: ${product.name}`);
      return [...prev, product.id];
    });
  };

  const handleAddToCart = (product: Product, variant?: ProductVariant) => {
    const chosenVariant = variant ?? (product.variants ? product.variants[0] : undefined);
    const key = chosenVariant ? `${product.id}__${chosenVariant.id}` : product.id;

    setCartItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { key, product, variant: chosenVariant, quantity: 1 }];
    });

    showToast(`Aggiunto al carrello: ${product.name}`);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0),
    );
  };

  const handleRemoveItem = (key: string) => {
    setCartItems((prev) => prev.filter((i) => i.key !== key));
  };

  const handleBookFair = (fairName: string) => {
    setPreselectedFair(fairName);
    setCartOpen(true);
  };

  const handleQuickAllCatalog = () => {
    setActiveCategory('all');
    setActiveMacroFilter('all');
    setDeliveryFilter('all');
    navigateToHome('catalogo');
  };

  const handleQuickShippable = () => {
    navigateToFilteredCatalog('shippable');
  };

  const handleQuickBeginners = () => {
    navigateToFilteredCatalog('beginner');
  };

  const handleQuickFairOnly = () => {
    navigateToFilteredCatalog('fair');
  };

  const handleOpenAccount = (tab: AccountTab = 'orders') => {
    setAccountTab(tab);
    setAccountOpen(true);
  };

  const currentMacroId = route.kind === 'macro' || route.kind === 'subcategory' ? route.macroId : null;
  const currentSubcategoryId = route.kind === 'subcategory' ? route.subcategoryId : null;
  const isMaintenanceEnabled = Boolean(content.maintenanceMode?.enabled);
  const showMaintenanceGate = (isMaintenanceEnabled && !isDev) || (isDev && maintenancePreview);

  if (showMaintenanceGate) {
    return (
      <div className="v2-app">
        <MaintenanceScreen />
        {(isDev || authModalOpen) && (
          <Suspense fallback={null}>
            <DevEditorStudio />
          </Suspense>
        )}
      </div>
    );
  }

  return (
    <div className={`v2-app ${isDev && visualMode ? 'dev-visual-mode-active' : ''}`}>
      {isDev && isMaintenanceEnabled && (
        <div className="v2-owner-private-banner" role="status">
          <div className="v2-owner-private-banner-text">
            <span className="v2-maint-pulse-dot" aria-hidden="true" />
            <strong>SITO IN MODALITÀ PRIVATA (MANUTENZIONE)</strong>
            <span>— I visitatori vedono la schermata di manutenzione; tu puoi lavorare normalmente.</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm v2-btn-rounded"
              style={{ padding: '4px 10px', fontSize: '0.74rem' }}
              onClick={() => setMaintenancePreview(true)}
            >
              Anteprima Schermata
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm v2-btn-rounded"
              style={{ padding: '4px 10px', fontSize: '0.74rem' }}
              onClick={() => setByPath('maintenanceMode.enabled', false)}
            >
              Riporta Online
            </button>
          </div>
        </div>
      )}

      <Navbar
        lang={lang}
        onToggleLang={setLang}
        activeMacro={currentMacroId}
        activeSubcategory={currentSubcategoryId}
        activeDeliveryFilter={deliveryFilter}
        activeSection={route.kind === 'home' ? activeSection : 'catalogo'}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        wishlistCount={wishlistIds.length}
        onOpenCart={() => setCartOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
        onOpenAccount={handleOpenAccount}
        onGoHome={() => navigateToHome()}
        onJumpHomeSection={(secId) => navigateToHome(secId)}
        onSelectMacro={navigateToMacro}
        onSelectSubcategory={navigateToSubcategory}
        onQuickAllCatalog={handleQuickAllCatalog}
        onQuickShippable={handleQuickShippable}
        onQuickBeginners={handleQuickBeginners}
        onQuickFairOnly={handleQuickFairOnly}
      />

      <main>
        {route.kind === 'home' ? (
          <>
            <Hero
              lang={lang}
              onExploreCatalog={handleQuickAllCatalog}
            />

            <CategoryBento
              onSelectMacro={navigateToMacro}
              onSelectSubcategory={navigateToSubcategory}
            />

            <AboutSection />

            <SubstratesBanner
              substrates={substrates}
              onQuickAdd={(p) => handleAddToCart(p)}
              onOpenProduct={(p) => setSelectedProductId(p.id)}
              onViewAllSubstrates={() => navigateToSubcategory('terraristica', 'substrati')}
            />

            <Suspense fallback={<SectionSkeleton height={420} label="Caricamento riproduttori..." />}>
              <BreedersShowcaseSection />
            </Suspense>

            <Suspense fallback={<SectionSkeleton height={380} label="Caricamento galleria..." />}>
              <GallerySection />
            </Suspense>

            <ShippingLagSection />

            <BreedersAndFairs onBookFair={handleBookFair} />
          </>
        ) : route.kind === 'filtered' ? (
          <div className="v2-filtered-catalog-page">
            <div className="container" style={{ paddingTop: '24px' }}>
              <BreadcrumbBar
                items={[
                  { label: 'Home', onClick: () => navigateToHome() },
                  {
                    label:
                      deliveryFilter === 'beginner'
                        ? 'Ideali per Iniziare'
                        : deliveryFilter === 'shippable'
                        ? 'Spedibili 24/48h'
                        : deliveryFilter === 'fair'
                        ? 'Solo Ritiro / Fiera'
                        : deliveryFilter === 'wishlist'
                        ? 'I Tuoi Preferiti'
                        : 'Catalogo Completo',
                  },
                ]}
              />
            </div>
            <Suspense fallback={<ProductGridSkeleton count={6} />}>
              <CatalogSection
                products={products}
                activeCategory={activeCategory}
                activeMacroFilter={activeMacroFilter}
                deliveryFilter={deliveryFilter}
                wishlistIds={wishlistIds}
                onChangeCategory={setActiveCategory}
                onChangeMacroFilter={setActiveMacroFilter}
                onChangeDeliveryFilter={setDeliveryFilter}
                onOpenProduct={(p) => setSelectedProductId(p.id)}
                onQuickAdd={(p) => handleAddToCart(p)}
                onToggleWishlist={handleToggleWishlist}
              />
            </Suspense>
          </div>
        ) : route.kind === 'not-found' ? (
          <NotFoundView
            missingPath={route.path}
            onGoHome={() => navigateToHome()}
            onExploreCatalog={() => navigateToHome('catalogo')}
          />
        ) : (
          <Suspense fallback={<ProductGridSkeleton count={6} label="Caricamento categoria..." />}>
            <CategoryExplorerView
              lang={lang}
              macroId={route.macroId}
              subcategoryId={route.kind === 'subcategory' ? route.subcategoryId : null}
              products={products}
              deliveryFilter={deliveryFilter}
              wishlistIds={wishlistIds}
              onGoHome={() => navigateToHome()}
              onSelectMacro={navigateToMacro}
              onSelectSubcategory={navigateToSubcategory}
              onChangeDeliveryFilter={setDeliveryFilter}
              onOpenProduct={(p) => setSelectedProductId(p.id)}
              onQuickAdd={(p) => handleAddToCart(p)}
              onToggleWishlist={handleToggleWishlist}
            />
          </Suspense>
        )}
      </main>

      <Footer
        onSelectMacro={navigateToMacro}
        onJumpHomeSection={(secId) => navigateToHome(secId)}
        onOpenLegal={(tab) => setLegalModal({ open: true, tab })}
        onOpenCookieSettings={() => setCookieBannerVisible(true)}
      />

      {legalModal.open && (
        <Suspense fallback={null}>
          <LegalModal
            open={legalModal.open}
            tab={legalModal.tab}
            onChangeTab={(tab) => setLegalModal({ open: true, tab })}
            onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
          />
        </Suspense>
      )}

      <CookieBanner
        visible={cookieBannerVisible}
        onAccept={handleCookieChoice}
        onOpenLegal={(tab) => setLegalModal({ open: true, tab })}
      />

      <QuickFloatingBar />

      <Suspense fallback={null}>
        <SpiderChatbot onOpenProduct={(p) => setSelectedProductId(p.id)} />
      </Suspense>

      <MobileBottomNav
        activeSection={route.kind === 'home' ? activeSection : 'catalogo'}
        cartCount={cartCount}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenCart={() => setCartOpen(true)}
      />

      {selectedProduct && (
        <Suspense fallback={null}>
          <ProductModal
            product={selectedProduct}
            allProducts={products}
            isWishlisted={wishlistIds.includes(selectedProduct.id)}
            onClose={() => setSelectedProductId(null)}
            onAddToCart={handleAddToCart}
            onSelectProduct={(p) => setSelectedProductId(p.id)}
            onToggleWishlist={handleToggleWishlist}
            onNavigateHome={() => navigateToHome()}
            onNavigateMacro={navigateToMacro}
            onNavigateSubcategory={navigateToSubcategory}
          />
        </Suspense>
      )}

      {cartOpen && (
        <Suspense fallback={null}>
          <CartDrawer
            open={cartOpen}
            items={cartItems}
            allProducts={products}
            preselectedFair={preselectedFair}
            onClose={() => setCartOpen(false)}
            onUpdateQty={handleUpdateQty}
            onRemove={handleRemoveItem}
            onClearCart={() => setCartItems([])}
            onQuickAdd={handleAddToCart}
            onOpenAccount={handleOpenAccount}
          />
        </Suspense>
      )}

      {wishlistOpen && (
        <Suspense fallback={null}>
          <WishlistDrawer
            open={wishlistOpen}
            products={wishlistProducts}
            onClose={() => setWishlistOpen(false)}
            onRemove={handleToggleWishlist}
            onAddToCart={(p) => handleAddToCart(p)}
            onOpenProduct={(p) => setSelectedProductId(p.id)}
            onShowInCatalog={() => {
              navigateToFilteredCatalog('wishlist');
            }}
          />
        </Suspense>
      )}

      {accountOpen && (
        <Suspense fallback={null}>
          <AccountModal
            open={accountOpen}
            initialTab={accountTab}
            wishlistProducts={wishlistProducts}
            allProducts={products}
            onClose={() => setAccountOpen(false)}
            onAddToCart={(p) => handleAddToCart(p)}
            onOpenProduct={(p) => setSelectedProductId(p.id)}
            onToggleWishlist={handleToggleWishlist}
          />
        </Suspense>
      )}

      {searchOpen && (
        <Suspense fallback={null}>
          <SearchModal
            open={searchOpen}
            products={products}
            onClose={() => setSearchOpen(false)}
            onSelectProduct={(p) => setSelectedProductId(p.id)}
          />
        </Suspense>
      )}

      {toastMessage && !cartOpen && (
        <div className="toast v2-toast" role="status" aria-live="polite">
          <Check size={16} color="var(--crimson-bright)" />
          <span>{toastMessage}</span>
          <button
            type="button"
            className="btn btn-primary btn-sm v2-btn-rounded"
            style={{ padding: '5px 10px', fontSize: '0.72rem' }}
            onClick={() => {
              setToastMessage(null);
              setCartOpen(true);
            }}
          >
            Vedi Carrello
          </button>
        </div>
      )}

      {(isDev || authModalOpen) && (
        <Suspense fallback={null}>
          <DevEditorStudio />
        </Suspense>
      )}
    </div>
  );
}

export function App() {
  return (
    <AccountProvider>
      <AppShell />
    </AccountProvider>
  );
}

export default App;
