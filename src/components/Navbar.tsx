import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Camera,
  ChevronDown,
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
  const [shopMenuOpen, setShopMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const shopMenuRef = useRef<HTMLDivElement | null>(null);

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
              <img src={content.brand.logoImage} alt="Castro's Exotics Logo" className="brand-logo-img v2-logo-img" />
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

                  {/* 2-Level Hierarchy: 6 Macro-categories with Nested Subcategory Pills */}
                  <div className="v2-mega-grid v2-mega-hierarchy-grid">
                    {content.macroCategories.map((macro) => {
                      const subs = content.categories.filter((c) => c.id !== 'all' && c.macroId === macro.id);
                      const isMacroActive = activeMacro === macro.id;
                      return (
                        <div
                          key={macro.id}
                          className={`v2-mega-card v2-mega-macro-card ${isMacroActive ? 'active' : ''}`}
                        >
                          <button
                            type="button"
                            className="v2-mega-macro-head"
                            onClick={() => jumpToMacro(macro.id)}
                          >
                            <img
                              src={macro.image || content.brand.logoImage}
                              alt={macro.label}
                              loading="lazy"
                              decoding="async"
                              className="v2-mega-thumb"
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className="v2-mega-card-top">
                                <span className="v2-mega-card-title">
                                  {lang === 'it' ? macro.label : macro.labelEn}
                                </span>
                                <span className="v2-count-pill">{macroCounts[macro.id] ?? 0}</span>
                              </div>
                              <div className="v2-mega-card-sub">
                                {lang === 'it' ? macro.subtitle : macro.subtitleEn}
                              </div>
                            </div>
                          </button>

                          {subs.length > 0 && (
                            <div className="v2-mega-sub-pills">
                              {subs.map((sub) => {
                                const subId = sub.id as SubcategoryId;
                                const isSubActive = activeSubcategory === subId;
                                return (
                                  <button
                                    key={subId}
                                    type="button"
                                    className={`v2-mega-sub-pill ${isSubActive ? 'active' : ''}`}
                                    onClick={() => jumpToSubcategory(macro.id, subId)}
                                  >
                                    <span>{lang === 'it' ? sub.label : sub.labelEn}</span>
                                    <span className="v2-mega-sub-pill-count">{subCounts[subId] ?? 0}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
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
                        <span>{lang === 'it' ? 'Riproduttori & Coppie 2026' : '2026 Breeders & Pairs'}</span>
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
              aria-label={mobileOpen ? 'Chiudi menu' : 'Apri menu'}
            >
              {mobileOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {/* Clean Mobile Navigation Drawer */}
        <div className={`mobile-drawer v2-mobile-drawer ${mobileOpen ? 'open' : ''}`}>
          <div className="v2-mobile-drawer-top">
            <span className="v2-mobile-section-label" style={{ marginBottom: 0 }}>
              {lang === 'it' ? 'Da dove iniziare' : 'Start Here'}
            </span>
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
          </div>

          <div className="v2-mobile-guided-grid">
            <button
              type="button"
              className="v2-mobile-guided-btn"
              onClick={() => {
                setMobileOpen(false);
                onOpenAccount('orders');
              }}
            >
              <User size={15} color={currentUser ? '#10b981' : 'var(--crimson-bright)'} />
              <span>{currentUser ? `Ciao, ${currentUser.firstName}` : 'Account & Ordini'}</span>
            </button>
            <button
              type="button"
              className="v2-mobile-guided-btn"
              onClick={() => {
                setMobileOpen(false);
                onOpenWishlist();
              }}
            >
              <Heart size={15} color="var(--crimson-bright)" fill={wishlistCount > 0 ? 'currentColor' : 'none'} />
              <span>Preferiti ({wishlistCount})</span>
            </button>
            <button type="button" className="v2-mobile-guided-btn emerald" onClick={triggerBeginners}>
              <ShieldCheck size={15} />
              <span>{lang === 'it' ? 'Per Iniziare' : 'Beginners'}</span>
            </button>
            <button type="button" className="v2-mobile-guided-btn" onClick={triggerShippable}>
              <Truck size={15} color="#10b981" />
              <span>{lang === 'it' ? 'Spedibili 24/48h' : '24/48h Ship'}</span>
            </button>
          </div>

          <div className="v2-mobile-section-label" style={{ marginTop: '14px' }}>
            {lang === 'it' ? 'Macro-categorie & Sottocategorie' : 'Categories & Subcategories'}
          </div>
          <div className="v2-mobile-hierarchy-list">
            {content.macroCategories.map((macro) => {
              const subs = content.categories.filter((c) => c.id !== 'all' && c.macroId === macro.id);
              return (
                <div key={macro.id} className="v2-mobile-macro-group">
                  <button
                    type="button"
                    className={`v2-mobile-cat-btn ${activeMacro === macro.id ? 'active' : ''}`}
                    onClick={() => jumpToMacro(macro.id)}
                  >
                    <span>{lang === 'it' ? macro.label : macro.labelEn}</span>
                    <span className="v2-quick-count">{macroCounts[macro.id] ?? 0}</span>
                  </button>
                  {subs.length > 0 && (
                    <div className="v2-mobile-sub-pills">
                      {subs.map((sub) => {
                        const subId = sub.id as SubcategoryId;
                        return (
                          <button
                            key={subId}
                            type="button"
                            className={`v2-mega-sub-pill ${activeSubcategory === subId ? 'active' : ''}`}
                            onClick={() => jumpToSubcategory(macro.id, subId)}
                          >
                            <span>{lang === 'it' ? sub.label : sub.labelEn}</span>
                            <span className="v2-mega-sub-pill-count">{subCounts[subId] ?? 0}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="v2-mobile-section-label" style={{ marginTop: '16px' }}>
            {lang === 'it' ? 'Allevamento & Informazioni' : 'Breeding & Info'}
          </div>
          <div className="mobile-nav-list">
            <a
              href="#riproduttori"
              className="nav-link"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('riproduttori');
              }}
            >
              <Dna size={14} style={{ marginRight: '8px', verticalAlign: '-2px' }} />
              Riproduttori &amp; Coppie {content.breedersShowcase.currentYear}
            </a>
            <a
              href="#galleria"
              className="nav-link"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('galleria');
              }}
            >
              <Camera size={14} style={{ marginRight: '8px', verticalAlign: '-2px' }} />
              Galleria Allevamento &amp; Fiere
            </a>
            <a
              href="#spedizioni"
              className="nav-link"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('spedizioni');
              }}
            >
              <Truck size={14} style={{ marginRight: '8px', verticalAlign: '-2px' }} />
              Spedizioni, Meteo Live &amp; Garanzia
            </a>
            <a
              href="#fiere"
              className="nav-link"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('fiere');
              }}
            >
              <CalendarCheck size={14} style={{ marginRight: '8px', verticalAlign: '-2px' }} />
              Fiere 2026 &amp; Verona Reptiles
            </a>
            <a
              href="#chi-siamo"
              className="nav-link"
              onClick={(e) => {
                e.preventDefault();
                jumpToSection('chi-siamo');
              }}
            >
              <Sparkles size={14} style={{ marginRight: '8px', verticalAlign: '-2px' }} />
              Chi Siamo &amp; Supporto a Vita
            </a>
            <a
              href={content.brand.socials.youtube}
              target="_blank"
              rel="noreferrer"
              className="nav-link v2-mobile-yt-link"
            >
              <span className="v2-mobile-yt-dot">
                <Youtube size={13} />
              </span>
              Canale YouTube (@castrosexotics)
            </a>
          </div>

          <div style={{ marginTop: '16px' }}>
            <a
              href={`https://wa.me/${content.brand.whatsappDigits}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary btn-sm btn-full v2-btn-rounded"
            >
              <MessageCircle size={15} /> Chiedi Consiglio su WhatsApp
            </a>
          </div>
        </div>
      </header>
    </>
  );
};
