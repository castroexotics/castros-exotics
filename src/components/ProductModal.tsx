import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Dna,
  Droplets,
  Heart,
  Layers,
  Maximize2,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Ruler,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Thermometer,
  Truck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  getProductMacroId,
  type MacroCategoryId,
  type Product,
  type ProductVariant,
  type SubcategoryId,
} from '../data/catalog';
import { useSiteContent } from '../context/SiteContentContext';
import { PriceDisplay } from './PriceDisplay';
import { PedigreeTree } from './PedigreeTree';
import { BreadcrumbBar, type BreadcrumbItem } from './BreadcrumbBar';
import { getPrestigeTier } from '../utils/prestigeTier';

interface ProductModalProps {
  product: Product | null;
  allProducts: Product[];
  isWishlisted: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, variant?: ProductVariant) => void;
  onSelectProduct: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onNavigateHome?: () => void;
  onNavigateMacro?: (macroId: MacroCategoryId) => void;
  onNavigateSubcategory?: (macroId: MacroCategoryId, subId: SubcategoryId) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  allProducts,
  isWishlisted,
  onClose,
  onAddToCart,
  onSelectProduct,
  onToggleWishlist,
  onNavigateHome,
  onNavigateMacro,
  onNavigateSubcategory,
}) => {
  const { content, isDev, openProductInEditor } = useSiteContent();
  const { brand } = content;
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(undefined);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragStateRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const allPhotos = useMemo(() => {
    if (!product) return [];
    const raw = [product.image, ...(product.gallery ?? [])].filter(
      (u): u is string => typeof u === 'string' && u.trim().length > 0,
    );
    return Array.from(new Set(raw));
  }, [product]);

  const resetZoomPan = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const stepPhoto = useCallback(
    (delta: number) => {
      if (allPhotos.length <= 1) return;
      setActivePhotoIdx((idx) => (idx + delta + allPhotos.length) % allPhotos.length);
      resetZoomPan();
    },
    [allPhotos.length, resetZoomPan],
  );

  const adjustZoom = useCallback((delta: number) => {
    setZoom((prev) => {
      const next = Math.min(3.5, Math.max(1, Number((prev + delta).toFixed(2))));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  useEffect(() => {
    if (product?.variants && product.variants.length > 0) {
      setSelectedVariant(product.variants[0]);
    } else {
      setSelectedVariant(undefined);
    }
    setCopiedLink(false);
    setActivePhotoIdx(0);
    setLightboxOpen(false);
    resetZoomPan();
  }, [product, resetZoomPan]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (lightboxOpen) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          setLightboxOpen(false);
          resetZoomPan();
          return;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepPhoto(1);
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepPhoto(-1);
          return;
        }
        if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          adjustZoom(0.5);
          return;
        }
        if (e.key === '-') {
          e.preventDefault();
          adjustZoom(-0.5);
          return;
        }
        if (e.key === '0') {
          e.preventDefault();
          resetZoomPan();
          return;
        }
        return;
      }
      if (e.key === 'Escape') onClose();
    };
    if (product) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose, lightboxOpen, stepPhoto, adjustZoom, resetZoomPan]);

  // Smart habitat pairing ("Completa l'Habitat") inspired by The Bio Dude & Fear Not Tarantulas
  const habitatPairings = useMemo(() => {
    if (!product) return [];
    const pickByIds = (ids: string[]) =>
      ids
        .map((id) => allProducts.find((p) => p.id === id && p.id !== product.id))
        .filter((p): p is Product => Boolean(p));

    if (
      product.category === 'migali' ||
      product.category === 'true-spiders' ||
      product.category === 'scorpioni' ||
      product.category === 'amblypygi' ||
      product.category === 'kit-migali' ||
      product.category === 'kit-phidippus' ||
      product.category === 'kit-scorpioni'
    ) {
      const preferred = pickByIds(['substrato-aracnidi-1kg', 'phoetalia-pallida', 'foglie-quercia-4l']);
      return preferred.slice(0, 2);
    }
    if (
      product.category === 'isopodi' ||
      product.category === 'millepiedi' ||
      product.category === 'blatte-ornamentali'
    ) {
      const preferred = pickByIds(['substrato-bioattivo-isopodi-1kg', 'ossa-di-seppia', 'foglie-quercia-4l']);
      return preferred.slice(0, 2);
    }
    if (getProductMacroId(product) === 'rettili') {
      const preferred = pickByIds([
        'sfondo-spalmabile-bioattivo-1kg',
        'porcellionides-pruinosus-orange',
        'substrato-incubazione-rettili',
      ]);
      return preferred.slice(0, 2);
    }
    if (product.category === 'piante') {
      const preferred = pickByIds([
        'substrato-bioattivo-isopodi-1kg',
        'sfondo-spalmabile-bioattivo-1kg',
        'foglie-quercia-4l',
      ]);
      return preferred.slice(0, 2);
    }
    if (product.category === 'poecilidi' || product.category === 'neocaridine') {
      return allProducts.filter((p) => p.category === 'piante' && p.id !== product.id).slice(0, 2);
    }
    // Substrates & supplements: recommend bioactive companions or other substrates
    const preferred = pickByIds(['foglie-quercia-4l', 'ossa-di-seppia', 'porcellionides-pruinosus-orange']);
    return preferred.slice(0, 2);
  }, [product, allProducts]);

  if (!product) return null;

  const activePrice = selectedVariant ? selectedVariant.price : product.price;
  const prestigeTier = getPrestigeTier(activePrice);
  const productMacroId = getProductMacroId(product);
  const productMacro = content.macroCategories.find((m) => m.id === productMacroId);
  const productSub = content.categories.find((c) => c.id === product.category);
  const showPedigree = productMacroId === 'rettili' || Boolean(product.pedigree);

  const modalBreadcrumbItems: BreadcrumbItem[] = [
    {
      label: 'Home',
      onClick: () => {
        onClose();
        onNavigateHome?.();
      },
    },
    {
      label: productMacro?.label ?? productMacroId,
      onClick: () => {
        onClose();
        onNavigateMacro?.(productMacroId);
      },
    },
    {
      label: productSub?.label ?? product.categoryLabel,
      onClick: () => {
        onClose();
        onNavigateSubcategory?.(productMacroId, product.category);
      },
    },
    { label: product.name },
  ];
  const whatsappText = encodeURIComponent(
    `Ciao Alessandro! Vorrei informazioni / prenotare: ${product.name}${
      selectedVariant ? ` (${selectedVariant.label})` : ''
    } — €${activePrice.toFixed(2)}.`,
  );

  const handleCopyShare = () => {
    const shareText = `${product.name} (${product.scientificName}) — €${activePrice.toFixed(2)} | ${brand.name}`;
    navigator.clipboard?.writeText(shareText).catch(() => undefined);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={product.name}>
      <div
        className={`modal-panel v2-modal-panel v2-tier-${prestigeTier} ${showPedigree ? 'has-pedigree' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <BreadcrumbBar items={modalBreadcrumbItems} variant="modal" />
        <div className="modal-product-grid v2-modal-grid-balanced">
          <div className="v2-modal-left-col">
            <div className="modal-product-media v2-modal-media v2-modal-media-full">
              <div
                className="v2-modal-media-stage"
                role="button"
                tabIndex={0}
                title="Clicca per aprire l'immagine a schermo intero e zoomare"
                aria-label={`Apri ${product.name} a schermo intero`}
                onClick={() => {
                  resetZoomPan();
                  setLightboxOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    resetZoomPan();
                    setLightboxOpen(true);
                  }
                }}
              >
                <img
                  src={allPhotos[activePhotoIdx] || product.image}
                  alt={`${product.name}${allPhotos.length > 1 ? ` (${activePhotoIdx + 1}/${allPhotos.length})` : ''}`}
                  className="v2-modal-img-contain"
                  decoding="async"
                />

                <div className="product-badges">
                  {product.badges.map((b) => (
                    <span key={b} className="badge badge-crimson">
                      {b}
                    </span>
                  ))}
                </div>

                {allPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="v2-carousel-arrow prev"
                      aria-label="Foto precedente"
                      onClick={(e) => {
                        e.stopPropagation();
                        stepPhoto(-1);
                      }}
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      className="v2-carousel-arrow next"
                      aria-label="Foto successiva"
                      onClick={(e) => {
                        e.stopPropagation();
                        stepPhoto(1);
                      }}
                    >
                      <ChevronRight size={18} />
                    </button>
                    <span className="v2-carousel-counter font-mono">
                      {activePhotoIdx + 1} / {allPhotos.length}
                    </span>
                  </>
                )}

                <div className="v2-modal-stock-pill">
                  <span className={`v2-stock-dot ${product.status === 'available' ? 'live' : 'soon'}`} />
                  <span>
                    {product.status === 'available'
                      ? 'Disponibile • Allevamento CB'
                      : product.status === 'preorder'
                      ? 'Pre-ordine Aperto'
                      : 'In Arrivo a Breve'}
                  </span>
                </div>

                <button
                  type="button"
                  className="v2-fullscreen-trigger"
                  aria-label="Apri immagine a schermo intero"
                  onClick={(e) => {
                    e.stopPropagation();
                    resetZoomPan();
                    setLightboxOpen(true);
                  }}
                >
                  <Maximize2 size={14} />
                  <span>Schermo intero</span>
                </button>
              </div>

              {allPhotos.length > 1 && (
                <div className="v2-modal-thumbs" role="tablist" aria-label="Galleria foto prodotto">
                  {allPhotos.map((src, idx) => (
                    <button
                      key={`${src}-${idx}`}
                      type="button"
                      role="tab"
                      aria-selected={idx === activePhotoIdx}
                      className={`v2-modal-thumb-btn ${idx === activePhotoIdx ? 'active' : ''}`}
                      onClick={() => setActivePhotoIdx(idx)}
                    >
                      <img src={src} alt={`${product.name} miniatura ${idx + 1}`} loading="lazy" decoding="async" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Balanced Left-Column Extras directly under the product photo (eliminates dead vertical space) */}
            <div className="v2-modal-left-extras">
              {product.care ? (
                <>
                  <div className="v2-husbandry-card" aria-label="Requisiti di Stabulazione">
                    <div className="v2-husbandry-head">
                      <div className="v2-husbandry-title-wrap">
                        <Sparkles size={14} color="#fb923c" />
                        <span className="v2-husbandry-title">Requisiti di Stabulazione</span>
                      </div>
                      <span
                        className={`v2-husbandry-diff ${
                          product.care.difficulty === 'Principiante'
                            ? 'easy'
                            : product.care.difficulty === 'Intermedio'
                            ? 'mid'
                            : 'hard'
                        }`}
                      >
                        <ShieldCheck size={13} />
                        <span>{product.care.difficulty}</span>
                      </span>
                    </div>

                    <div className={`v2-husbandry-main-grid ${product.care.adultSize ? 'cols-3' : 'cols-2'}`}>
                      <div className="v2-husbandry-kpi is-temp">
                        <span className="v2-husbandry-badge is-temp" aria-hidden="true">
                          <Thermometer size={16} />
                        </span>
                        <div className="v2-husbandry-kpi-body">
                          <span className="v2-husbandry-kpi-lbl">Temperatura</span>
                          <strong className="v2-husbandry-kpi-val font-mono">{product.care.temp}</strong>
                        </div>
                      </div>

                      <div className="v2-husbandry-kpi is-hum">
                        <span className="v2-husbandry-badge is-hum" aria-hidden="true">
                          <Droplets size={16} />
                        </span>
                        <div className="v2-husbandry-kpi-body">
                          <span className="v2-husbandry-kpi-lbl">Umidità</span>
                          <strong className="v2-husbandry-kpi-val font-mono">{product.care.humidity}</strong>
                        </div>
                      </div>

                      {product.care.adultSize && (
                        <div className="v2-husbandry-kpi is-size">
                          <span className="v2-husbandry-badge is-size" aria-hidden="true">
                            <Ruler size={16} />
                          </span>
                          <div className="v2-husbandry-kpi-body">
                            <span className="v2-husbandry-kpi-lbl">Taglia Adulta</span>
                            <strong className="v2-husbandry-kpi-val font-mono">{product.care.adultSize}</strong>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className={`v2-husbandry-sub-grid ${product.care.terrariumSize ? 'cols-2' : 'cols-1'}`}>
                      <div className="v2-husbandry-sub-cell is-habitat">
                        <span className="v2-husbandry-sub-icon is-habitat" aria-hidden="true">
                          <Layers size={15} />
                        </span>
                        <div className="v2-husbandry-kpi-body">
                          <span className="v2-husbandry-kpi-lbl">Habitat</span>
                          <strong className="v2-husbandry-sub-val">{product.care.habitat}</strong>
                        </div>
                      </div>

                      {product.care.terrariumSize && (
                        <div className="v2-husbandry-sub-cell is-terrarium">
                          <span className="v2-husbandry-sub-icon is-terrarium" aria-hidden="true">
                            <Box size={15} />
                          </span>
                          <div className="v2-husbandry-kpi-body">
                            <span className="v2-husbandry-kpi-lbl">Terrario / Box Min.</span>
                            <strong className="v2-husbandry-sub-val font-mono">{product.care.terrariumSize}</strong>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="v2-modal-trust-pill">
                    <Check size={14} color="var(--crimson-bright)" style={{ flexShrink: 0 }} />
                    <span>Include supporto post-vendita a vita diretto con Alessandro Castro</span>
                  </div>
                </>
              ) : habitatPairings.length > 0 ? (
                <div className="v2-pairing-box">
                  <div className="v2-pairing-head">
                    <Sparkles size={13} color="var(--crimson-bright)" />
                    <span className="font-mono">COMPLETA L&apos;HABITAT CONSIGLIATO</span>
                  </div>
                  <div className="v2-pairing-list">
                    {habitatPairings.map((item) => (
                      <div key={item.id} className="v2-pairing-row">
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          decoding="async"
                          className="v2-pairing-thumb"
                          onClick={() => onSelectProduct(item)}
                        />
                        <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => onSelectProduct(item)}>
                          <div className="v2-pairing-name">{item.name}</div>
                          <PriceDisplay amount={item.price} size="sm" />
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm v2-btn-rounded"
                          style={{ padding: '6px 10px', fontSize: '0.72rem' }}
                          onClick={() => onAddToCart(item)}
                        >
                          <Plus size={13} /> Aggiungi
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="v2-modal-trust-pill">
                  <Check size={14} color="var(--crimson-bright)" style={{ flexShrink: 0 }} />
                  <span>Include supporto post-vendita a vita diretto con Alessandro Castro</span>
                </div>
              )}
            </div>
          </div>

          <div className="modal-product-info">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', minWidth: 0 }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="product-cat-label">{product.categoryLabel}</div>
                <h2 className="font-display v2-modal-title" style={{ margin: '4px 0 2px', fontSize: '1.75rem', lineHeight: 1.1, overflowWrap: 'anywhere' }}>
                  {product.name}
                </h2>
                <div className="product-sci" style={{ margin: 0, fontSize: '1.12rem' }}>
                  {product.scientificName}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexShrink: 0, flexWrap: 'nowrap' }}>
                <button
                  type="button"
                  className={`icon-btn v2-modal-icon-btn ${isWishlisted ? 'saved' : ''}`}
                  onClick={() => onToggleWishlist(product)}
                  aria-label="Salva nei preferiti"
                  title={isWishlisted ? 'Rimuovi dai preferiti' : 'Salva nei preferiti'}
                >
                  <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
                </button>
                <button
                  type="button"
                  className="icon-btn v2-modal-icon-btn"
                  onClick={handleCopyShare}
                  aria-label="Copia dettagli"
                  title={copiedLink ? 'Copiato!' : 'Copia info esemplare'}
                >
                  {copiedLink ? <Check size={16} color="#10b981" /> : <Share2 size={16} />}
                </button>
                {isDev && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm v2-btn-rounded"
                    title="Modifica questo prodotto in Dev Studio"
                    onClick={() => {
                      onClose();
                      openProductInEditor(product.id);
                    }}
                  >
                    <Pencil size={13} /> Dev
                  </button>
                )}
                <button type="button" className="icon-btn v2-modal-icon-btn" onClick={onClose} aria-label="Chiudi scheda">
                  <X size={18} />
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap' }}>
              <PriceDisplay
                amount={activePrice}
                size="lg"
                deal={Boolean(product.compareAtPrice && !selectedVariant)}
              />
              {product.compareAtPrice && !selectedVariant && (
                <span className="price-compare v2-price-compare" style={{ fontSize: '0.94rem' }}>
                  €{product.compareAtPrice.toFixed(2).replace('.', ',')}
                </span>
              )}
              {product.isVertebrate && activePrice >= brand.shipping.installmentMin && (
                <span className="badge badge-gold">
                  RATEIZZABILE • CAPARRA {brand.shipping.depositPercent}%
                </span>
              )}
            </div>

            {(product.lineage || showPedigree) && (
              <div className="v2-lineage-box v2-lineage-flex">
                <div>
                  <span className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--crimson-bright)' }}>
                    GENETICA / LINEA:{' '}
                  </span>
                  {product.lineage || 'Linea Selezionata CB — Pedigree Tracciato'}
                </div>
                {showPedigree && (
                  <button
                    type="button"
                    className="v2-pedigree-jump-pill"
                    onClick={() => {
                      document
                        .getElementById('modal-pedigree-tree')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                  >
                    <Dna size={12} />
                    <span>Albero Genealogico</span>
                    <ChevronDown size={12} />
                  </button>
                )}
              </div>
            )}

            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
              {product.description}
            </p>

            {product.variants && product.variants.length > 0 && (
              <div>
                <div className="care-label" style={{ marginBottom: '8px' }}>
                  Seleziona Variante / Formato
                </div>
                <div className="variant-list">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`variant-btn v2-variant-btn ${selectedVariant?.id === v.id ? 'active' : ''}`}
                      onClick={() => setSelectedVariant(v)}
                    >
                      <span>{v.label}</span>
                      <span style={{ marginLeft: '8px' }}>
                        <PriceDisplay amount={v.price} size="sm" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={`v2-delivery-notice ${product.isVertebrate ? 'fair' : 'ship'}`}>
              {product.isVertebrate ? (
                <>
                  <AlertTriangle size={17} color="#f5a300" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>
                    <strong>Consegna Vertebrati:</strong> ritiro a mano in sede (Rimini) o nelle fiere di settore con
                    caparra {brand.shipping.depositPercent}% (no spedizione per tutela dell&apos;animale).
                  </span>
                </>
              ) : (
                <>
                  <Truck size={17} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>
                    <strong>Spedizione Termica 24/48h:</strong> partenze ogni {brand.shipping.days} in box termico (€
                    {brand.shipping.flatRate} flat, gratis sopra €{brand.shipping.freeThreshold}). Garanzia LAG attiva{' '}
                    {brand.shipping.lagMinTemp}°C–{brand.shipping.lagMaxTemp}°C.
                  </span>
                </>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '2px' }}>
              <button
                type="button"
                className="btn btn-primary v2-btn-rounded"
                style={{ flex: 1 }}
                onClick={() => {
                  onAddToCart(product, selectedVariant);
                  onClose();
                }}
              >
                <ShoppingBag size={17} />
                {product.isVertebrate ? 'Aggiungi per Prenotazione' : 'Aggiungi al Carrello'}
              </button>

              <a
                href={`https://wa.me/${brand.whatsappDigits}?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline v2-btn-rounded"
              >
                <MessageCircle size={17} />
                WhatsApp
              </a>
            </div>

            {/* Smart Cross-Sell: Completa l'Habitat (stays on right when care card fills the left column) */}
            {product.care && habitatPairings.length > 0 && (
              <div className="v2-pairing-box">
                <div className="v2-pairing-head">
                  <Sparkles size={13} color="var(--crimson-bright)" />
                  <span className="font-mono">COMPLETA L&apos;HABITAT CONSIGLIATO</span>
                </div>
                <div className="v2-pairing-list">
                  {habitatPairings.map((item) => (
                    <div key={item.id} className="v2-pairing-row">
                      <img
                        src={item.image}
                        alt={item.name}
                        width={54}
                        height={54}
                        loading="lazy"
                        decoding="async"
                        className="v2-pairing-thumb"
                        onClick={() => onSelectProduct(item)}
                      />
                      <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => onSelectProduct(item)}>
                        <div className="v2-pairing-name">{item.name}</div>
                        <PriceDisplay amount={item.price} size="sm" />
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm v2-btn-rounded"
                        style={{ padding: '6px 10px', fontSize: '0.72rem' }}
                        onClick={() => onAddToCart(item)}
                      >
                        <Plus size={13} /> Aggiungi
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!product.care && habitatPairings.length > 0 && (
              <div className="v2-modal-trust-pill">
                <Check size={14} color="var(--crimson-bright)" style={{ flexShrink: 0 }} />
                <span>Include supporto post-vendita a vita diretto con Alessandro Castro</span>
              </div>
            )}
          </div>
        </div>

        {showPedigree && <PedigreeTree product={product} />}
      </div>

      {/* Fullscreen Zoom & Carousel Lightbox */}
      {lightboxOpen && (
        <div
          className="v2-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Immagine a schermo intero: ${product.name}`}
          onClick={(e) => {
            e.stopPropagation();
            setLightboxOpen(false);
            resetZoomPan();
          }}
        >
          {/* Top Lightbox Toolbar */}
          <div className="v2-lightbox-bar" onClick={(e) => e.stopPropagation()}>
            <div className="v2-lightbox-title-wrap">
              <strong className="v2-lightbox-title">{product.name}</strong>
              {allPhotos.length > 1 && (
                <span className="v2-lightbox-counter font-mono">
                  {activePhotoIdx + 1} / {allPhotos.length}
                </span>
              )}
            </div>

            <div className="v2-lightbox-controls">
              <button
                type="button"
                className="v2-lightbox-btn"
                aria-label="Riduci zoom"
                title="Zoom - (-)"
                disabled={zoom <= 1}
                onClick={() => adjustZoom(-0.5)}
              >
                <ZoomOut size={16} />
              </button>
              <span className="v2-lightbox-zoom-pct font-mono">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="v2-lightbox-btn"
                aria-label="Aumenta zoom"
                title="Zoom + (+)"
                disabled={zoom >= 3.5}
                onClick={() => adjustZoom(0.5)}
              >
                <ZoomIn size={16} />
              </button>
              <button
                type="button"
                className="v2-lightbox-btn"
                aria-label="Ripristina zoom"
                title="Ripristina 100% (0)"
                disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
                onClick={resetZoomPan}
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="v2-lightbox-btn close"
                aria-label="Chiudi schermo intero"
                title="Chiudi (ESC)"
                onClick={() => {
                  setLightboxOpen(false);
                  resetZoomPan();
                }}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Interactive Zoomable / Pannable Stage */}
          <div
            className={`v2-lightbox-stage ${zoom > 1 ? 'is-zoomed' : ''}`}
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => {
              e.preventDefault();
              adjustZoom(e.deltaY < 0 ? 0.25 : -0.25);
            }}
            onDoubleClick={() => {
              if (zoom > 1) {
                resetZoomPan();
              } else {
                setZoom(2.25);
              }
            }}
            onPointerDown={(e) => {
              if (zoom <= 1) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              dragStateRef.current = {
                active: true,
                startX: e.clientX,
                startY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              };
            }}
            onPointerMove={(e) => {
              if (!dragStateRef.current.active) return;
              const dx = e.clientX - dragStateRef.current.startX;
              const dy = e.clientY - dragStateRef.current.startY;
              setPan({
                x: dragStateRef.current.origX + dx,
                y: dragStateRef.current.origY + dy,
              });
            }}
            onPointerUp={() => {
              dragStateRef.current.active = false;
            }}
            onPointerCancel={() => {
              dragStateRef.current.active = false;
            }}
          >
            {allPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  className="v2-lightbox-nav prev"
                  aria-label="Foto precedente"
                  onClick={() => stepPhoto(-1)}
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  className="v2-lightbox-nav next"
                  aria-label="Foto successiva"
                  onClick={() => stepPhoto(1)}
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}

            <img
              src={allPhotos[activePhotoIdx] || product.image}
              alt={product.name}
              draggable={false}
              className="v2-lightbox-img"
              style={{
                transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              }}
            />

            <div className="v2-lightbox-hint font-mono">
              {zoom > 1
                ? 'Trascina per spostare · Doppio clic per ripristinare'
                : 'Doppio clic o rotellina per zoomare' + (allPhotos.length > 1 ? ' · Frecce per scorrere' : '')}
            </div>
          </div>

          {/* Bottom Filmstrip if multiple photos exist */}
          {allPhotos.length > 1 && (
            <div className="v2-lightbox-thumbs" onClick={(e) => e.stopPropagation()}>
              {allPhotos.map((src, idx) => (
                <button
                  key={`lb-${src}-${idx}`}
                  type="button"
                  className={`v2-lightbox-thumb ${idx === activePhotoIdx ? 'active' : ''}`}
                  onClick={() => {
                    setActivePhotoIdx(idx);
                    resetZoomPan();
                  }}
                >
                  <img src={src} alt={`${product.name} foto ${idx + 1}`} loading="lazy" decoding="async" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
