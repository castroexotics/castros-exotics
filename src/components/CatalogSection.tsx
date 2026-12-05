import React, { useMemo, useState } from 'react';
import {
  Droplets,
  Eye,
  Heart,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Ruler,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Thermometer,
  Truck,
} from 'lucide-react';
import {
  getProductMacroId,
  type CategoryId,
  type MacroCategoryId,
  type Product,
} from '../data/catalog';
import { useSiteContent } from '../context/SiteContentContext';
import { EditableText } from './EditableHelpers';
import { PriceDisplay } from './PriceDisplay';
import { ProgressiveImage } from './ProgressiveImage';
import { getPrestigeTier } from '../utils/prestigeTier';

export type DeliveryFilter = 'all' | 'shippable' | 'fair' | 'beginner' | 'featured' | 'wishlist';
type SortMode = 'featured' | 'price-asc' | 'price-desc';

interface CatalogSectionProps {
  products: Product[];
  activeCategory: CategoryId;
  activeMacroFilter?: MacroCategoryId | 'all';
  deliveryFilter: DeliveryFilter;
  wishlistIds: string[];
  embeddedSubcategory?: boolean;
  onChangeCategory: (cat: CategoryId) => void;
  onChangeMacroFilter?: (macro: MacroCategoryId | 'all') => void;
  onChangeDeliveryFilter: (filter: DeliveryFilter) => void;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onBackToMacro?: () => void;
  backToMacroLabel?: string;
}

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
  activeCategory,
  activeMacroFilter = 'all',
  deliveryFilter,
  wishlistIds,
  embeddedSubcategory = false,
  onChangeCategory,
  onChangeMacroFilter,
  onChangeDeliveryFilter,
  onOpenProduct,
  onQuickAdd,
  onToggleWishlist,
  onBackToMacro,
  backToMacroLabel,
}) => {
  const { content, isDev, visualMode, openProductInEditor, setEditorOpen, setEditorTab, setEditingProductId } =
    useSiteContent();
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [query, setQuery] = useState('');

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: products.length };
    for (const p of products) {
      map[p.category] = (map[p.category] ?? 0) + 1;
    }
    return map;
  }, [products]);

  const macroCounts = useMemo(() => {
    const map: Record<string, number> = { all: products.length };
    for (const p of products) {
      const mId = getProductMacroId(p);
      map[mId] = (map[mId] ?? 0) + 1;
    }
    return map;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (!embeddedSubcategory && activeCategory === 'all' && activeMacroFilter !== 'all') {
        if (getProductMacroId(p) !== activeMacroFilter) return false;
      }
      if (deliveryFilter === 'shippable' && !p.shippable) return false;
      if (deliveryFilter === 'fair' && !p.isVertebrate) return false;
      if (deliveryFilter === 'beginner' && p.care?.difficulty !== 'Principiante') return false;
      if (deliveryFilter === 'featured' && !p.featured) return false;
      if (deliveryFilter === 'wishlist' && !wishlistIds.includes(p.id)) return false;
      if (q) {
        const hay = `${p.name} ${p.scientificName} ${p.categoryLabel} ${p.shortDescription} ${p.lineage ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortMode === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [products, activeCategory, activeMacroFilter, embeddedSubcategory, deliveryFilter, wishlistIds, sortMode, query]);

  const hasActiveFilters =
    (!embeddedSubcategory && (activeCategory !== 'all' || activeMacroFilter !== 'all')) ||
    deliveryFilter !== 'all' ||
    query.trim() !== '';

  const resetAll = () => {
    if (!embeddedSubcategory) {
      onChangeCategory('all');
      onChangeMacroFilter?.('all');
    }
    onChangeDeliveryFilter('all');
    setQuery('');
  };

  const getBadgeClass = (text: string) => {
    const upper = text.toUpperCase();
    if (upper.includes('OFFERTA') || upper.includes('HOLDBACK') || upper.includes('ZUURMOND')) return 'badge badge-gold';
    if (upper.includes('SPEDIZIONE')) return 'badge badge-emerald';
    if (upper.includes('FORMULA') || upper.includes('BEST')) return 'badge badge-crimson';
    return 'badge';
  };

  const getDifficultyClass = (diff: 'Principiante' | 'Intermedio' | 'Esperto') => {
    if (diff === 'Principiante') return 'easy';
    if (diff === 'Intermedio') return 'mid';
    return 'hard';
  };

  return (
    <section id={embeddedSubcategory ? undefined : 'catalogo'} className={embeddedSubcategory ? 'v2-embedded-catalog' : 'section'}>
      <div className={embeddedSubcategory ? '' : 'container'}>
        {!embeddedSubcategory && (
          <div className="section-header">
            <div>
              <span className="eyebrow">
                <EditableText path="catalogSection.eyebrow" label="Catalogo Eyebrow" />
              </span>
              <h2 className="section-title">
                <EditableText path="catalogSection.title" label="Catalogo Titolo" />
              </h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {isDev && visualMode && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm v2-btn-rounded"
                  onClick={() => {
                    setEditingProductId('__NEW__');
                    setEditorTab('products');
                    setEditorOpen(true);
                  }}
                >
                  <Plus size={14} /> Nuovo Prodotto (Dev)
                </button>
              )}
              <div className="v2-result-pill font-mono">
                {filteredProducts.length} {filteredProducts.length === 1 ? 'articolo' : 'articoli'}
              </div>
              {hasActiveFilters && (
                <button type="button" className="v2-reset-link" onClick={resetAll}>
                  <RotateCcw size={13} /> Azzera filtri
                </button>
              )}
            </div>
          </div>
        )}

        <div className="catalog-toolbar v2-catalog-toolbar">
          {!embeddedSubcategory && (
            <div className="category-tabs v2-category-tabs" role="tablist" aria-label="Filtra per macro-categoria">
              <button
                type="button"
                role="tab"
                aria-selected={activeMacroFilter === 'all' && activeCategory === 'all'}
                className={`cat-tab v2-cat-tab ${activeMacroFilter === 'all' && activeCategory === 'all' ? 'active' : ''}`}
                onClick={() => {
                  onChangeCategory('all');
                  onChangeMacroFilter?.('all');
                }}
              >
                <span>Tutto il Catalogo</span>
                <span className="v2-cat-tab-count">{macroCounts.all ?? 0}</span>
              </button>
              {content.macroCategories.map((macro) => (
                <button
                  key={macro.id}
                  type="button"
                  role="tab"
                  aria-selected={activeMacroFilter === macro.id && activeCategory === 'all'}
                  className={`cat-tab v2-cat-tab ${activeMacroFilter === macro.id && activeCategory === 'all' ? 'active' : ''}`}
                  onClick={() => {
                    onChangeCategory('all');
                    onChangeMacroFilter?.(macro.id);
                  }}
                >
                  <span>{macro.label}</span>
                  <span className="v2-cat-tab-count">{macroCounts[macro.id] ?? 0}</span>
                </button>
              ))}
            </div>
          )}

          <div className="catalog-filters-row">
            <div className="filter-chips">
              <button
                type="button"
                className={`chip v2-chip ${deliveryFilter === 'all' ? 'active' : ''}`}
                onClick={() => onChangeDeliveryFilter('all')}
              >
                <SlidersHorizontal size={13} /> Tutti
              </button>
              <button
                type="button"
                className={`chip v2-chip ${deliveryFilter === 'shippable' ? 'active' : ''}`}
                onClick={() => onChangeDeliveryFilter('shippable')}
              >
                <Truck size={13} /> Spedibile 24/48h
              </button>
              <button
                type="button"
                className={`chip v2-chip ${deliveryFilter === 'fair' ? 'active' : ''}`}
                onClick={() => onChangeDeliveryFilter('fair')}
              >
                <MapPin size={13} /> Solo Ritiro / Fiera
              </button>
              <button
                type="button"
                className={`chip v2-chip ${deliveryFilter === 'beginner' ? 'active' : ''}`}
                onClick={() => onChangeDeliveryFilter('beginner')}
                title="Specie docili e robuste ideali per chi inizia"
              >
                <ShieldCheck size={13} /> Per Neofiti
              </button>
              <button
                type="button"
                className={`chip v2-chip ${deliveryFilter === 'featured' ? 'active' : ''}`}
                onClick={() => onChangeDeliveryFilter('featured')}
              >
                <Sparkles size={13} /> In Evidenza
              </button>
              {wishlistIds.length > 0 && (
                <button
                  type="button"
                  className={`chip v2-chip v2-chip-heart ${deliveryFilter === 'wishlist' ? 'active' : ''}`}
                  onClick={() => onChangeDeliveryFilter('wishlist')}
                >
                  <Heart size={13} fill={deliveryFilter === 'wishlist' ? 'currentColor' : 'none'} />
                  Preferiti ({wishlistIds.length})
                </button>
              )}
            </div>

            <div className="catalog-search-sort">
              <div className="search-input-wrap">
                <Search size={15} />
                <input
                  type="search"
                  className="field-input v2-input"
                  placeholder="Filtra per specie, morph o linea..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              <select
                className="field-select v2-input"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Ordina prodotti"
              >
                <option value="featured">Ordina: In evidenza</option>
                <option value="price-asc">Prezzo: Crescente</option>
                <option value="price-desc">Prezzo: Decrescente</option>
              </select>
            </div>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="info-panel v2-empty-panel" style={{ textAlign: 'center', padding: '56px 24px' }}>
            {activeCategory !== 'all' && deliveryFilter === 'all' && query.trim() === '' && (categoryCounts[activeCategory] ?? 0) === 0 ? (
              <>
                <h3 className="font-display" style={{ margin: '0 0 8px', fontSize: '1.4rem' }}>
                  Nuovi arrivi in preparazione per{' '}
                  {content.categories.find((c) => c.id === activeCategory)?.label ?? 'questa categoria'}
                </h3>
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 20px' }}>
                  La categoria è attiva: presto troverai qui i primi esemplari e articoli selezionati.
                </p>
              </>
            ) : (
              <>
                <h3 className="font-display" style={{ margin: '0 0 8px', fontSize: '1.4rem' }}>
                  Nessun articolo trovato con questi filtri
                </h3>
                <p style={{ color: 'var(--text-secondary)', margin: '0 0 20px' }}>
                  Prova a rimuovere la ricerca o a visualizzare l&apos;intero catalogo Castro&apos;s Exotics.
                </p>
              </>
            )}
            <div style={{ display: 'inline-flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
              {embeddedSubcategory && onBackToMacro && (
                <button type="button" className="btn btn-outline btn-sm v2-btn-rounded" onClick={onBackToMacro}>
                  {backToMacroLabel || 'Torna alla Macro-categoria'}
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm v2-btn-rounded"
                onClick={() => (embeddedSubcategory ? onChangeCategory('all') : resetAll())}
              >
                Mostra Tutto il Catalogo
              </button>
              {isDev && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm v2-btn-rounded"
                  onClick={() => {
                    setEditingProductId('__NEW__');
                    setEditorTab('products');
                    setEditorOpen(true);
                  }}
                >
                  <Plus size={14} /> Aggiungi in Dev Studio
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="product-grid v2-product-grid">
            {filteredProducts.map((product) => {
              const isSaved = wishlistIds.includes(product.id);
              const discountPct =
                product.compareAtPrice && product.compareAtPrice > product.price
                  ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
                  : null;
              const isIncoming = product.status === 'incoming';
              const prestigeTier = getPrestigeTier(product.price);

              return (
                <article
                  key={product.id}
                  className={`product-card v2-product-card v2-tier-${prestigeTier}`}
                  style={{ position: 'relative' }}
                >
                  {isDev && visualMode && (
                    <button
                      type="button"
                      className="dev-card-edit-btn"
                      title={`Modifica ${product.name}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openProductInEditor(product.id);
                      }}
                    >
                      <Pencil size={12} /> Modifica
                    </button>
                  )}

                  <div className="product-media v2-product-media" onClick={() => onOpenProduct(product)}>
                    <ProgressiveImage src={product.image} alt={product.name} />
                    <div className="v2-media-top-scrim" />

                    {product.badges[0] && (
                      <div className="product-badges v2-product-badges">
                        <span className={getBadgeClass(product.badges[0])}>{product.badges[0]}</span>
                      </div>
                    )}

                    {!visualMode && (
                      <button
                        type="button"
                        className={`v2-wishlist-btn ${isSaved ? 'saved' : ''}`}
                        aria-label={isSaved ? 'Rimuovi dai preferiti' : 'Salva nei preferiti'}
                        title={isSaved ? 'Rimuovi dai preferiti' : 'Salva nei preferiti'}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onToggleWishlist(product);
                        }}
                      >
                        <Heart size={14} fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    )}

                    <div className="product-quick-overlay">
                      <span className="font-mono" style={{ fontSize: '0.68rem', color: '#fff' }}>
                        SCHEDA &amp; PARAMETRI
                      </span>
                      <Eye size={15} color="#fff" />
                    </div>
                  </div>

                  <div className="product-body v2-product-body-clean">
                    <div className="product-meta-row">
                      <span className={`v2-delivery-tag ${product.isVertebrate ? 'fair' : 'ship'}`}>
                        {product.isVertebrate ? 'Ritiro / Fiera' : '24/48h UE'}
                      </span>
                      {product.care ? (
                        <span className={`v2-diff-pill ${getDifficultyClass(product.care.difficulty)}`}>
                          <span className="v2-diff-dot" />
                          {product.care.difficulty}
                        </span>
                      ) : (
                        <span className="v2-cat-micro font-mono">{product.categoryLabel}</span>
                      )}
                    </div>

                    <h3 className="product-name v2-product-name-clean" onClick={() => onOpenProduct(product)}>
                      {product.name}
                    </h3>
                    <div className="product-sci v2-product-sci-clean">{product.scientificName}</div>

                    {/* Prominent synthetic husbandry table on card preview */}
                    {product.care && (
                      <div
                        className={`v2-care-preview-table ${product.care.adultSize ? 'cols-3' : 'cols-2'}`}
                        title={`Stabulazione · Habitat: ${product.care.habitat}`}
                      >
                        <div className="v2-care-preview-cell is-temp">
                          <span className="v2-care-icon-pill is-temp" aria-hidden="true">
                            <Thermometer size={13} />
                          </span>
                          <div className="v2-care-preview-text">
                            <span className="v2-care-preview-lbl">Temp.</span>
                            <strong className="v2-care-preview-val">
                              {product.care.temp
                                .replace(/\s*\(spot\)/gi, '')
                                .replace(/°C\s*[–-]\s*/g, '–')}
                            </strong>
                          </div>
                        </div>

                        <div className="v2-care-preview-cell is-hum">
                          <span className="v2-care-icon-pill is-hum" aria-hidden="true">
                            <Droplets size={13} />
                          </span>
                          <div className="v2-care-preview-text">
                            <span className="v2-care-preview-lbl">Umidità</span>
                            <strong className="v2-care-preview-val">
                              {product.care.humidity.replace(/%\s*[–-]\s*/g, '–')}
                            </strong>
                          </div>
                        </div>

                        {product.care.adultSize && (
                          <div className="v2-care-preview-cell is-size">
                            <span className="v2-care-icon-pill is-size" aria-hidden="true">
                              <Ruler size={13} />
                            </span>
                            <div className="v2-care-preview-text">
                              <span className="v2-care-preview-lbl">Adulto</span>
                              <strong className="v2-care-preview-val">
                                {product.care.adultSize.replace(/\s*[–-]\s*/g, '–')}
                              </strong>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="product-footer v2-product-footer-clean">
                      <div className="price-block">
                        {product.compareAtPrice && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span className="price-compare v2-price-compare">
                              €{product.compareAtPrice.toFixed(2).replace('.', ',')}
                            </span>
                            {discountPct && <span className="v2-discount-tag">-{discountPct}%</span>}
                          </div>
                        )}
                        <PriceDisplay
                          amount={product.price}
                          fromPrefix={Boolean(product.variants && product.variants.length > 0)}
                          size="md"
                          deal={Boolean(discountPct)}
                        />
                      </div>

                      {isIncoming ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm v2-btn-rounded"
                          onClick={() => onOpenProduct(product)}
                        >
                          Dettagli
                        </button>
                      ) : product.variants && product.variants.length > 0 ? (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm v2-btn-rounded"
                          onClick={() => onOpenProduct(product)}
                        >
                          Opzioni
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm v2-btn-rounded"
                          onClick={() => onQuickAdd(product)}
                          aria-label={`Aggiungi ${product.name} al carrello`}
                        >
                          <Plus size={15} /> Aggiungi
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
