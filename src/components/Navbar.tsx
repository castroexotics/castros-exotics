import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Camera,
  ChevronDown,
  ChevronRight,
  Compass,
  Dna,
  Heart,
  MapPin,
  Menu,
  MessageCircle,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  User,
  X,
  Youtube,
} from 'lucide-react';
import {
  getProductMacroId,
  type MacroCategoryId,
  type SubcategoryId,
} from '../data/catalog';
import type { DeliveryFilter } from './CatalogSection';
import type { AccountTab } from './AccountModal';
import { useSiteContent } from '../context/SiteContentContext';
import { useAccount } from '../context/AccountContext';
import { EditableImageButton, EditableText } from './EditableHelpers';

interface NavbarProps {
  lang: 'it' | 'en';
  onToggleLang: (lang: 'it' | 'en') => void;
  activeMacro: MacroCategoryId | null;
  activeSubcategory: SubcategoryId | null;
  activeDeliveryFilter: DeliveryFilter;
  activeSection: string;
  cartCount: number;
  cartSubtotal: number;
  wishlistCount: number;
  onOpenCart: () => void;
  onOpenSearch: () => void;
  onOpenWishlist: () => void;
  onOpenAccount: (tab?: AccountTab) => void;
  onGoHome: () => void;
  onJumpHomeSection: (sectionId: string) => void;
  onSelectMacro: (macroId: MacroCategoryId) => void;
  onSelectSubcategory: (macroId: MacroCategoryId, subId: SubcategoryId) => void;
  onQuickAllCatalog: () => void;
  onQuickShippable: () => void;
  onQuickBeginners: () => void;
  onQuickFairOnly: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  lang,
  onToggleLang,
  activeMacro,
  activeSubcategory,
  activeDeliveryFilter,
  activeSection,
  cartCount,
  cartSubtotal,
  wishlistCount,
  onOpenCart,
  onOpenSearch,
  onOpenWishlist,
  onOpenAccount,
  onGoHome,
  onJumpHomeSection,
  onSelectMacro,
  onSelectSubcategory,
  onQuickAllCatalog,
  onQuickShippable,
  onQuickBeginners,
  onQuickFairOnly,
}) => {
  const { content, visualMode } = useSiteContent();
  const { currentUser } = useAccount();
  const userInitials = currentUser
    ? `${currentUser.firstName[0] ?? ''}${currentUser.lastName[0] ?? ''}`.toUpperCase() || 'CE'
    : '';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedMacroId, setExpandedMacroId] = useState<MacroCategoryId | null>(null);
  const [shopMenuOpen, setShopMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const shopMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) {
      setExpandedMacroId(null);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const bentoImageById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const item of content.bento.items) {
      if (item.id && item.image) {
        map[item.id] = item.image;
      }
    }
    return map;
  }, [content.bento.items]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (shopMenuRef.current && !shopMenuRef.current.contains(e.target as Node)) {
        setShopMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShopMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const macroCounts = useMemo(() => {
    const map: Record<string, number> = { all: content.products.length };
    for (const p of content.products) {
      const mId = getProductMacroId(p);
      map[mId] = (map[mId] ?? 0) + 1;
    }
    return map;
  }, [content.products]);

  const subCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of content.products) {
      map[p.category] = (map[p.category] ?? 0) + 1;
    }
    return map;
  }, [content.products]);

  const beginnerCount = useMemo(
    () => content.products.filter((p) => p.care?.difficulty === 'Principiante').length,
    [content.products],
  );

  const shippableCount = useMemo(
    () => content.products.filter((p) => p.shippable).length,
    [content.products],
  );

  const jumpToMacro = (macroId: MacroCategoryId) => {
    setShopMenuOpen(false);
    setMobileOpen(false);
    onSelectMacro(macroId);
  };

  const jumpToSubcategory = (macroId: MacroCategoryId, subId: SubcategoryId) => {
    setShopMenuOpen(false);
    setMobileOpen(false);
    onSelectSubcategory(macroId, subId);
  };

  const jumpToSection = (id: string) => {
    setShopMenuOpen(false);
    setMobileOpen(false);
    onJumpHomeSection(id);
  };

  const triggerBeginners = () => {
    setShopMenuOpen(false);
    setMobileOpen(false);
    onQuickBeginners();
  };

  const triggerShippable = () => {
    setShopMenuOpen(false);
    setMobileOpen(false);
    onQuickShippable();
  };

  const triggerFairOnly = () => {
    setShopMenuOpen(false);
    setMobileOpen(false);
    onQuickFairOnly();
  };

  return (
    <>
      {/* Slim top announcement bar with seamless continuous dual-copy marquee */}
      <div className="announcement-bar v2-announcement">
        <div className="container announcement-inner">
          <div className="v2-announcement-marquee" aria-label="Annuncio promozionale">
            <div className={`announcement-text v2-announcement-track ${visualMode ? 'is-paused' : ''}`}>
              <span className="v2-announcement-item">
                <span className="pulse-dot" />
                <span>
                  {lang === 'it' ? (
                    <EditableText path="navbar.announcementIt" label="Barra Annunci (IT)" />
                  ) : (
                    <EditableText path="navbar.announcementEn" label="Barra Annunci (EN)" />
                  )}
                </span>
              </span>
              <span className="v2-announcement-item" aria-hidden="true">
                <span className="pulse-dot" />
                <span>{lang === 'it' ? content.navbar.announcementIt : content.navbar.announcementEn}</span>
              </span>
            </div>
          </div>
          <div className="announcement-right">
            <a
              href="#fiere"
              className="v2-announcement-cta"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('fiere');
              }}
            >
              {lang === 'it' ? (
                <EditableText path="navbar.announcementCtaIt" label="CTA Barra Annunci (IT)" />
              ) : (
                <EditableText path="navbar.announcementCtaEn" label="CTA Barra Annunci (EN)" />
              )}
              <ArrowRight size={12} />
            </a>
            <div className="lang-switch v2-lang-switch" role="group" aria-label="Language selector">
              <button
                type="button"
                className={`lang-btn ${lang === 'it' ? 'active' : ''}`}
                onClick={() => onToggleLang('it')}
              >
                IT
              </button>
              <button
                type="button"
                className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => onToggleLang('en')}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Single-Band Sticky Header */}
      <header className={`navbar v2-navbar v2-navbar-unified ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="container v2-navbar-inner v2-unified-inner">
          {/* Brand */}
          <a
            href="#/"
            className="brand-lockup"
            aria-label="Castro's Exotics Home"
            style={{ position: 'relative' }}
            onClick={(e) => {
              e.preventDefault();
              setShopMenuOpen(false);
              setMobileOpen(false);
              onGoHome();
            }}
          >
            <div style={{ position: 'relative' }}>
              <img
                src={content.brand.logoImage}
                alt="Castro's Exotics Logo"
                width={52}
                height={52}
                decoding="async"
                className="brand-logo-img v2-logo-img"
              />
              <EditableImageButton path="brand.logoImage" label="Logo Header" position="top-right" compact />
            </div>
            <div className="brand-wordmark">
              <span className="brand-wordmark-top">
                <EditableText path="brand.name" label="Nome Brand" crimsonX />
              </span>
              <span className="brand-wordmark-sub">
                <EditableText path="brand.wordmarkSubtitle" label="Sottotitolo Logo" />
              </span>
            </div>
          </a>

          {/* Single-Row Clean Navigation (Beginner + Expert friendly) */}
          <nav className="nav-links v2-nav-links v2-unified-nav" aria-label="Navigazione principale">
            <div className="v2-nav-dropdown-wrap" ref={shopMenuRef}>
              <button
                type="button"
                className={`v2-nav-pill v2-shop-trigger ${shopMenuOpen || Boolean(activeMacro) || (activeSection === 'catalogo' && activeDeliveryFilter !== 'beginner') ? 'active' : ''}`}
                aria-expanded={shopMenuOpen}
                onClick={() => setShopMenuOpen((prev) => !prev)}
              >
                <Compass size={14} />
                <span>{lang === 'it' ? 'Shop' : 'Shop'}</span>
                <span className="v2-nav-mini-count">{content.products.length}</span>
                <ChevronDown size={13} className={shopMenuOpen ? 'v2-rot-180' : undefined} />
              </button>

              {shopMenuOpen && (
                <div className="v2-mega-menu v2-unified-mega" role="menu">
                  {/* Guided Quick Paths for Beginners & Experts */}
                  <div className="v2-mega-guided-row">
                    <button type="button" className="v2-guided-pill emerald" onClick={triggerBeginners}>
                      <ShieldCheck size={14} />
                      <span>
                        {lang === 'it' ? `Ideali per Iniziare (${beginnerCount})` : `Beginner Friendly (${beginnerCount})`}
                      </span>
                    </button>
                    <button type="button" className="v2-guided-pill" onClick={triggerShippable}>
                      <Truck size={14} color="#10b981" />
                      <span>
                        {lang === 'it' ? `Spedibili 24/48h (${shippableCount})` : `Shippable 24/48h (${shippableCount})`}
                      </span>
                    </button>
                    <button type="button" className="v2-guided-pill" onClick={triggerFairOnly}>
                      <MapPin size={14} color="var(--gold)" />
                      <span>{lang === 'it' ? 'Ritiro in Fiera / Rimini' : 'Expo / Local Pickup'}</span>
                    </button>
                  </div>

                  {/* 2-Level Hierarchy: 6 Miniaturized Homepage Bento Macro-Category Cards */}
                  <div className="v2-mega-bento-grid">
                    {content.macroCategories.map((macro) => {
                      const subs = content.categories.filter((c) => c.id !== 'all' && c.macroId === macro.id);
                      const isMacroActive = activeMacro === macro.id;
                      const count = macroCounts[macro.id] ?? 0;
                      const cardImage = bentoImageById[macro.id] || macro.image || content.brand.logoImage;
                      const label = lang === 'it' ? macro.label : macro.labelEn;

                      return (
                        <div
                          key={macro.id}
                          role="button"
                          tabIndex={0}
                          className={`v2-mega-bento-card ${isMacroActive ? 'is-active' : ''}`}
                          onClick={() => jumpToMacro(macro.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              jumpToMacro(macro.id);
                            }
                          }}
                        >
                          <img
                            src={cardImage}
                            alt={label}
                            loading="lazy"
                            decoding="async"
                            className="v2-drawer-macro-img"
                          />
                          <div className="v2-drawer-macro-scrim v2-mega-bento-scrim" />

                          <div className="v2-drawer-macro-top">
                            <span className={`v2-drawer-macro-badge font-mono ${count === 0 ? 'is-incoming' : ''}`}>
                              {count > 0 ? (
                                <>
                                  <span className="v2-bento-live-dot" aria-hidden="true" />
                                  <span>{count}</span>
                                </>
                              ) : (
                                <Sparkles size={10} />
                              )}
                            </span>
                            <span className="v2-drawer-macro-arrow" aria-hidden="true">
                              <ArrowUpRight size={13} />
                            </span>
                          </div>

                          <div className="v2-mega-bento-content">
                            <div className="v2-mega-bento-title">{label}</div>
                            {subs.length > 0 && (
                              <div className="v2-mega-bento-chips">
                                {subs.map((sub) => {
                                  const subId = sub.id as SubcategoryId;
                                  const isSubActive = activeSubcategory === subId;
                                  const subLabel = (lang === 'it' ? sub.label : sub.labelEn).replace(
                                    /^Starter Kit\s+/i,
                                    'Kit ',
                                  );
                                  return (
                                    <button
                                      key={subId}
                                      type="button"
                                      className={`v2-mega-bento-chip ${isSubActive ? 'active' : ''}`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        jumpToSubcategory(macro.id, subId);
                                      }}
                                    >
                                      <span>{subLabel}</span>
                                      <span className="v2-mega-bento-chip-count">{subCounts[subId] ?? 0}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="v2-mega-footer">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="v2-mega-quick-link"
                        onClick={() => jumpToSection('riproduttori')}
                      >
                        <Dna size={13} color="var(--crimson-bright)" />
                        <span>
                          {lang === 'it'
                            ? `Riproduttori & Coppie ${content.breedersShowcase.currentYear}`
                            : `${content.breedersShowcase.currentYear} Breeders & Pairs`}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="v2-mega-quick-link"
                        onClick={() => jumpToSection('galleria')}
                      >
                        <Camera size={13} color="var(--gold)" />
                        <span>{lang === 'it' ? 'Galleria Allevamento & Fiere' : 'Breeding & Expo Gallery'}</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm v2-btn-rounded"
                      onClick={() => {
                        setShopMenuOpen(false);
                        setMobileOpen(false);
                        onQuickAllCatalog();
                      }}
                    >
                      {lang === 'it' ? `Tutto il Catalogo (${content.products.length})` : `Full Catalog (${content.products.length})`}
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              className={`v2-nav-pill v2-beginner-nav ${activeSection === 'catalogo' && activeDeliveryFilter === 'beginner' ? 'active' : ''}`}
              onClick={triggerBeginners}
              title="Specie docili e facili da allevare, perfette per iniziare"
            >
              <ShieldCheck size={14} color="#10b981" />
              <span>{lang === 'it' ? 'Per Iniziare' : 'Beginners'}</span>
            </button>

            <a
              href="#riproduttori"
              className={`v2-nav-pill ${activeSection === 'riproduttori' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('riproduttori');
              }}
              title="Rettili riproduttori e coppie ufficiali dell'anno corrente"
            >
              <Dna size={13} color="var(--crimson-bright)" />
              <span>{lang === 'it' ? 'Riproduttori' : 'Breeders'}</span>
            </a>

            <a
              href="#galleria"
              className={`v2-nav-pill ${activeSection === 'galleria' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('galleria');
              }}
              title="Galleria fotografica dell'allevamento e delle fiere"
            >
              {lang === 'it' ? 'Galleria' : 'Gallery'}
            </a>

            <a
              href="#spedizioni"
              className={`v2-nav-pill ${activeSection === 'spedizioni' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('spedizioni');
              }}
              title="Come spediamo gli animali vivi, meteo live e garanzia arrivo vivo"
            >
              {lang === 'it' ? 'Spedizioni' : 'Shipping'}
            </a>

            <a
              href="#fiere"
              className={`v2-nav-pill ${activeSection === 'fiere' ? 'active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('fiere');
              }}
              title="Calendario Fiere 2026 & Prenotazione Verona Reptiles"
            >
              <span className="v2-nav-live-dot" aria-hidden="true" />
              <span>{lang === 'it' ? 'Fiere' : 'Expos'}</span>
            </a>

            <a
              href={content.brand.socials.youtube}
              target="_blank"
              rel="noreferrer"
              className="v2-nav-yt-circle"
              aria-label="Canale YouTube Castro's Exotics"
              title="Canale YouTube @castrosexotics"
            >
              <Youtube size={17} />
            </a>
          </nav>

          {/* Right Action Cluster: Search + Preferiti + Account + Cart + Mobile Toggle */}
          <div className="nav-actions v2-nav-actions">
            <button
              type="button"
              className="v2-search-trigger v2-unified-search"
              onClick={onOpenSearch}
              aria-label="Cerca nel catalogo"
              title="Cerca specie, gechi o substrati (Ctrl+K)"
            >
              <Search size={15} />
              <span className="v2-search-placeholder">
                {lang === 'it' ? 'Cerca specie, kit...' : 'Search species...'}
              </span>
              <kbd className="v2-kbd">Ctrl K</kbd>
            </button>

            <button
              type="button"
              className={`v2-header-icon-btn v2-header-wish-btn ${wishlistCount > 0 ? 'has-items' : ''}`}
              onClick={onOpenWishlist}
              aria-label={`I tuoi preferiti (${wishlistCount})`}
              title={lang === 'it' ? `I tuoi Preferiti (${wishlistCount})` : `Favorites (${wishlistCount})`}
            >
              <Heart size={16} fill={wishlistCount > 0 ? 'currentColor' : 'none'} />
              {wishlistCount > 0 && <span className="v2-header-count-badge">{wishlistCount}</span>}
            </button>

            <button
              type="button"
              className={`v2-header-account-btn ${currentUser ? 'logged-in' : ''}`}
              onClick={() => onOpenAccount('orders')}
              aria-label={currentUser ? `Account ${currentUser.firstName}` : 'Accedi o crea account'}
              title={
                currentUser
                  ? `Account: ${currentUser.firstName} ${currentUser.lastName} (Ordini & Spedizione)`
                  : 'Accedi o crea un account per ordini e spedizioni'
              }
            >
              {currentUser ? (
                <>
                  <span className="v2-acc-avatar-mini">{userInitials}</span>
                  <span className="v2-acc-label">{currentUser.firstName}</span>
                </>
              ) : (
                <>
                  <User size={15} />
                  <span className="v2-acc-label">{lang === 'it' ? 'Account' : 'Account'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="icon-btn cart-btn v2-cart-btn"
              onClick={onOpenCart}
              aria-label="Apri carrello"
            >
              <ShoppingBag size={16} />
              <span className="v2-cart-label">
                {cartCount > 0 ? `€${cartSubtotal.toFixed(0)}` : lang === 'it' ? 'Carrello' : 'Cart'}
              </span>
              <span className="cart-badge v2-cart-badge">{cartCount}</span>
            </button>

            <button
              type="button"
              className="icon-btn mobile-menu-btn v2-mobile-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="v2-mobile-nav-drawer"
              aria-label={mobileOpen ? 'Chiudi menu' : 'Apri menu'}
            >
              {mobileOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
      </header>

      {/* Smooth Slide-In Mobile Navigation Drawer + Backdrop */}
      <div
        className={`v2-mobile-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden={!mobileOpen}
      />
      <aside
        id="v2-mobile-nav-drawer"
        className={`v2-mobile-sheet ${mobileOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'it' ? 'Menu di navigazione' : 'Navigation menu'}
        aria-hidden={!mobileOpen}
      >
        {/* Sticky Drawer Header */}
        <div className="v2-ms-header">
          <a
            href="#/"
            className="v2-ms-brand"
            onClick={(e) => {
              e.preventDefault();
              setMobileOpen(false);
              onGoHome();
            }}
          >
            <img
              src={content.brand.logoImage}
              alt="Castro's Exotics"
              width={36}
              height={36}
              loading="lazy"
              decoding="async"
              className="v2-ms-logo"
            />
            <div className="v2-ms-brand-text">
              <span className="v2-ms-brand-title">{content.brand.name}</span>
              <span className="v2-ms-brand-sub">{content.brand.wordmarkSubtitle}</span>
            </div>
          </a>

          <div className="v2-ms-header-actions">
            <div className="lang-switch v2-lang-switch" role="group" aria-label="Language selector mobile">
              <button
                type="button"
                className={`lang-btn ${lang === 'it' ? 'active' : ''}`}
                onClick={() => onToggleLang('it')}
              >
                IT
              </button>
              <button
                type="button"
                className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => onToggleLang('en')}
              >
                EN
              </button>
            </div>
            <button
              type="button"
              className="icon-btn v2-ms-close-btn"
              onClick={() => setMobileOpen(false)}
              aria-label={lang === 'it' ? 'Chiudi menu' : 'Close menu'}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Drawer Body */}
        <div className="v2-ms-body">
          {/* Quick Search Bar */}
          <button
            type="button"
            className="v2-ms-search-bar"
            onClick={() => {
              setMobileOpen(false);
              onOpenSearch();
            }}
          >
            <Search size={16} />
            <span>{lang === 'it' ? 'Cerca specie, gechi, substrati o kit...' : 'Search species, geckos, kits...'}</span>
            <ChevronRight size={15} className="v2-ms-search-arrow" />
          </button>

          {/* SECTION 1: Miniaturized Macro-Category Bento Cards */}
          <section className="v2-ms-section" aria-label={lang === 'it' ? 'Macro-categorie' : 'Categories'}>
            <div className="v2-ms-section-head">
              <span className="v2-mobile-section-label" style={{ marginBottom: 0 }}>
                {lang === 'it' ? 'Esplora Categorie' : 'Explore Categories'}
              </span>
              <button
                type="button"
                className="v2-ms-all-link"
                onClick={() => {
                  setMobileOpen(false);
                  onQuickAllCatalog();
                }}
              >
                <span>{lang === 'it' ? `Tutto (${content.products.length})` : `All (${content.products.length})`}</span>
                <ArrowRight size={12} />
              </button>
            </div>

            <div className="v2-drawer-macro-grid">
              {content.macroCategories.map((macro) => {
                const subs = content.categories.filter((c) => c.id !== 'all' && c.macroId === macro.id);
                const count = macroCounts[macro.id] ?? 0;
                const isActive = activeMacro === macro.id;
                const isExpanded = expandedMacroId === macro.id;
                const cardImage = bentoImageById[macro.id] || macro.image || content.brand.logoImage;
                const label = lang === 'it' ? macro.label : macro.labelEn;

                return (
                  <div
                    key={macro.id}
                    role="button"
                    tabIndex={0}
                    className={`v2-drawer-macro-card ${isActive ? 'is-active' : ''} ${isExpanded ? 'is-expanded' : ''}`}
                    onClick={() => jumpToMacro(macro.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        jumpToMacro(macro.id);
                      }
                    }}
                  >
                    <img
                      src={cardImage}
                      alt={label}
                      className="v2-drawer-macro-img"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="v2-drawer-macro-scrim" />

                    <div className="v2-drawer-macro-top">
                      <span className={`v2-drawer-macro-badge font-mono ${count === 0 ? 'is-incoming' : ''}`}>
                        {count > 0 ? (
                          <>
                            <span className="v2-bento-live-dot" aria-hidden="true" />
                            <span>{count}</span>
                          </>
                        ) : (
                          <Sparkles size={10} />
                        )}
                      </span>

                      {subs.length > 0 && (
                        <button
                          type="button"
                          className={`v2-drawer-macro-subtoggle ${isExpanded ? 'open' : ''}`}
                          aria-expanded={isExpanded}
                          aria-label={
                            lang === 'it'
                              ? `Sottocategorie di ${label}`
                              : `Subcategories of ${label}`
                          }
                          title={lang === 'it' ? 'Mostra sottocategorie' : 'Show subcategories'}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedMacroId((cur) => (cur === macro.id ? null : macro.id));
                          }}
                        >
                          <ChevronDown size={13} />
                        </button>
                      )}
                    </div>

                    <div className="v2-drawer-macro-bottom">
                      <span className="v2-drawer-macro-title">{label}</span>
                      <span className="v2-drawer-macro-arrow" aria-hidden="true">
                        <ArrowUpRight size={13} />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Smooth Expandable Subcategory Panel */}
            {expandedMacroId && (() => {
              const selectedMacro = content.macroCategories.find((m) => m.id === expandedMacroId);
              const subs = content.categories.filter((c) => c.id !== 'all' && c.macroId === expandedMacroId);
              if (!selectedMacro || subs.length === 0) return null;
              return (
                <div className="v2-drawer-sub-panel" role="region" aria-label={selectedMacro.label}>
                  <div className="v2-drawer-sub-panel-head">
                    <span className="v2-drawer-sub-panel-title">
                      {lang === 'it' ? selectedMacro.label : selectedMacro.labelEn}
                    </span>
                    <button
                      type="button"
                      className="v2-drawer-sub-panel-all"
                      onClick={() => jumpToMacro(selectedMacro.id)}
                    >
                      {lang === 'it' ? 'Apri sezione' : 'Open all'} <ArrowRight size={11} />
                    </button>
                  </div>
                  <div className="v2-drawer-sub-chips">
                    {subs.map((sub) => {
                      const subId = sub.id as SubcategoryId;
                      const isSubActive = activeSubcategory === subId;
                      return (
                        <button
                          key={subId}
                          type="button"
                          className={`v2-drawer-sub-chip ${isSubActive ? 'active' : ''}`}
                          onClick={() => jumpToSubcategory(selectedMacro.id, subId)}
                        >
                          <span>{lang === 'it' ? sub.label : sub.labelEn}</span>
                          <span className="v2-drawer-sub-chip-count">{subCounts[subId] ?? 0}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Quick Guided Filters */}
            <div className="v2-ms-quick-row">
              <button type="button" className="v2-ms-quick-pill emerald" onClick={triggerBeginners}>
                <ShieldCheck size={14} />
                <span>{lang === 'it' ? `Per Iniziare (${beginnerCount})` : `Beginners (${beginnerCount})`}</span>
              </button>
              <button type="button" className="v2-ms-quick-pill" onClick={triggerShippable}>
                <Truck size={14} color="#10b981" />
                <span>{lang === 'it' ? `Spedibili (${shippableCount})` : `Shippable (${shippableCount})`}</span>
              </button>
            </div>
          </section>

          <div className="v2-ms-divider" />

          {/* SECTION 2: Secondary Navigation (Breeding, Fairs, Info) */}
          <section className="v2-ms-section" aria-label={lang === 'it' ? 'Allevamento e Informazioni' : 'Breeding and Info'}>
            <div className="v2-mobile-section-label">
              {lang === 'it' ? 'Allevamento & Informazioni' : 'Breeding & Info'}
            </div>
            <div className="v2-ms-nav-list">
              <a
                href="#riproduttori"
                className={`v2-ms-nav-item ${activeSection === 'riproduttori' ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  jumpToSection('riproduttori');
                }}
              >
                <span className="v2-ms-nav-icon crimson">
                  <Dna size={15} />
                </span>
                <span className="v2-ms-nav-text">
                  <strong>{lang === 'it' ? `Riproduttori & Coppie ${content.breedersShowcase.currentYear}` : `${content.breedersShowcase.currentYear} Breeders & Pairs`}</strong>
                  <small>{lang === 'it' ? 'Progetti genetici e linee selezionate' : 'Genetic projects & selected bloodlines'}</small>
                </span>
                <ChevronRight size={15} className="v2-ms-nav-chevron" />
              </a>

              <a
                href="#galleria"
                className={`v2-ms-nav-item ${activeSection === 'galleria' ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  jumpToSection('galleria');
                }}
              >
                <span className="v2-ms-nav-icon gold">
                  <Camera size={15} />
                </span>
                <span className="v2-ms-nav-text">
                  <strong>{lang === 'it' ? 'Galleria Allevamento & Fiere' : 'Breeding & Expo Gallery'}</strong>
                  <small>{lang === 'it' ? 'Terrari bioattivi e scatti reali' : 'Bioactive setups & real shots'}</small>
                </span>
                <ChevronRight size={15} className="v2-ms-nav-chevron" />
              </a>

              <a
                href="#spedizioni"
                className={`v2-ms-nav-item ${activeSection === 'spedizioni' ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  jumpToSection('spedizioni');
                }}
              >
                <span className="v2-ms-nav-icon emerald">
                  <Truck size={15} />
                </span>
                <span className="v2-ms-nav-text">
                  <strong>{lang === 'it' ? 'Spedizioni, Meteo & Garanzia LAG' : 'Shipping, Weather & LAG'}</strong>
                  <small>{lang === 'it' ? 'Corriere termico 24/48h · Gratis da €100' : 'Thermal 24/48h courier · Free over €100'}</small>
                </span>
                <ChevronRight size={15} className="v2-ms-nav-chevron" />
              </a>

              <a
                href="#fiere"
                className={`v2-ms-nav-item ${activeSection === 'fiere' ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  jumpToSection('fiere');
                }}
              >
                <span className="v2-ms-nav-icon crimson">
                  <CalendarCheck size={15} />
                </span>
                <span className="v2-ms-nav-text">
                  <strong>{lang === 'it' ? 'Fiere 2026 & Verona Reptiles' : '2026 Expos & Verona Reptiles'}</strong>
                  <small>{lang === 'it' ? 'Prenota il ritiro allo stand' : 'Book your booth pickup'}</small>
                </span>
                <ChevronRight size={15} className="v2-ms-nav-chevron" />
              </a>

              <a
                href="#chi-siamo"
                className={`v2-ms-nav-item ${activeSection === 'chi-siamo' ? 'active' : ''}`}
                onClick={(e) => {
                  e.preventDefault();
                  jumpToSection('chi-siamo');
                }}
              >
                <span className="v2-ms-nav-icon neutral">
                  <Sparkles size={15} />
                </span>
                <span className="v2-ms-nav-text">
                  <strong>{lang === 'it' ? 'Chi Siamo & Supporto a Vita' : 'About Us & Lifetime Support'}</strong>
                  <small>{lang === 'it' ? 'Dal 2014 a Rimini · 4.9 ★ Google' : 'Est. 2014 in Rimini · 4.9 ★ Google'}</small>
                </span>
                <ChevronRight size={15} className="v2-ms-nav-chevron" />
              </a>

              <a
                href={content.brand.socials.youtube}
                target="_blank"
                rel="noreferrer"
                className="v2-ms-nav-item"
              >
                <span className="v2-ms-nav-icon yt">
                  <Youtube size={15} />
                </span>
                <span className="v2-ms-nav-text">
                  <strong>Canale YouTube</strong>
                  <small>@castrosexotics · Guide &amp; schede</small>
                </span>
                <ArrowUpRight size={15} className="v2-ms-nav-chevron" />
              </a>
            </div>
          </section>

          <div className="v2-ms-divider" />

          {/* SECTION 3: Personal Area (Account & Wishlist) */}
          <section className="v2-ms-section" aria-label={lang === 'it' ? 'Area Personale' : 'Personal Area'}>
            <div className="v2-ms-utility-grid">
              <button
                type="button"
                className="v2-ms-utility-btn"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAccount('orders');
                }}
              >
                <User size={16} color={currentUser ? '#10b981' : 'var(--crimson-bright)'} />
                <span>{currentUser ? `Ciao, ${currentUser.firstName}` : lang === 'it' ? 'Account & Ordini' : 'Account & Orders'}</span>
              </button>
              <button
                type="button"
                className="v2-ms-utility-btn"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenWishlist();
                }}
              >
                <Heart size={16} color="var(--crimson-bright)" fill={wishlistCount > 0 ? 'currentColor' : 'none'} />
                <span>{lang === 'it' ? 'Preferiti' : 'Favorites'}</span>
                {wishlistCount > 0 && <span className="v2-ms-mini-badge">{wishlistCount}</span>}
              </button>
            </div>
          </section>
        </div>

        {/* Sticky Thumb-Friendly Drawer Footer (Cart Request + WhatsApp) */}
        <div className="v2-ms-footer">
          <button
            type="button"
            className="v2-ms-cart-cta"
            onClick={() => {
              setMobileOpen(false);
              onOpenCart();
            }}
          >
            <ShoppingBag size={16} />
            <span className="v2-ms-cart-cta-label">
              {cartCount > 0
                ? `${lang === 'it' ? 'Richiesta' : 'Request'} · €${cartSubtotal.toFixed(0)}`
                : lang === 'it'
                  ? 'Carrello'
                  : 'Cart'}
            </span>
            <span className="v2-ms-cart-cta-count">{cartCount}</span>
          </button>

          <a
            href={`https://wa.me/${content.brand.whatsappDigits}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-primary btn-sm v2-btn-rounded v2-ms-wa-cta"
          >
            <MessageCircle size={16} />
            <span>WhatsApp</span>
          </a>
        </div>
      </aside>
    </>
  );
};
