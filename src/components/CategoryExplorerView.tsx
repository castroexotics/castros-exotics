import React, { useMemo } from 'react';
import { ArrowLeft, ArrowUpRight, Layers, Plus } from 'lucide-react';
import {
  getProductMacroId,
  type MacroCategoryId,
  type Product,
  type SubcategoryId,
} from '../data/catalog';
import { useSiteContent } from '../context/SiteContentContext';
import { BreadcrumbBar, type BreadcrumbItem } from './BreadcrumbBar';
import { CatalogSection, type DeliveryFilter } from './CatalogSection';
import { ProgressiveImage } from './ProgressiveImage';

interface CategoryExplorerViewProps {
  lang: 'it' | 'en';
  macroId: MacroCategoryId;
  subcategoryId: SubcategoryId | null;
  products: Product[];
  deliveryFilter: DeliveryFilter;
  wishlistIds: string[];
  onGoHome: () => void;
  onSelectMacro: (macroId: MacroCategoryId) => void;
  onSelectSubcategory: (macroId: MacroCategoryId, subId: SubcategoryId) => void;
  onChangeDeliveryFilter: (filter: DeliveryFilter) => void;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
}

export const CategoryExplorerView: React.FC<CategoryExplorerViewProps> = ({
  lang,
  macroId,
  subcategoryId,
  products,
  deliveryFilter,
  wishlistIds,
  onGoHome,
  onSelectMacro,
  onSelectSubcategory,
  onChangeDeliveryFilter,
  onOpenProduct,
  onQuickAdd,
  onToggleWishlist,
}) => {
  const { content, isDev, setEditorOpen, setEditorTab, setEditingProductId } = useSiteContent();

  const macro = useMemo(
    () => content.macroCategories.find((m) => m.id === macroId) ?? content.macroCategories[0],
    [content.macroCategories, macroId],
  );

  const subcategories = useMemo(
    () => content.categories.filter((c) => c.id !== 'all' && c.macroId === macro.id),
    [content.categories, macro.id],
  );

  const activeSubcategory = useMemo(
    () => (subcategoryId ? subcategories.find((s) => s.id === subcategoryId) ?? null : null),
    [subcategories, subcategoryId],
  );

  const countsBySub = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of products) {
      map[p.category] = (map[p.category] ?? 0) + 1;
    }
    return map;
  }, [products]);

  const macroTotalCount = useMemo(
    () => products.filter((p) => getProductMacroId(p) === macro.id).length,
    [products, macro.id],
  );

  const macroLabel = lang === 'it' ? macro.label : macro.labelEn;
  const subLabel = activeSubcategory
    ? lang === 'it'
      ? activeSubcategory.label
      : activeSubcategory.labelEn
    : '';

  const breadcrumbItems: BreadcrumbItem[] = activeSubcategory
    ? [
        { label: 'Home', onClick: onGoHome },
        { label: macroLabel, onClick: () => onSelectMacro(macro.id) },
        { label: subLabel },
      ]
    : [
        { label: 'Home', onClick: onGoHome },
        { label: macroLabel },
      ];

  const handleAddDevProduct = () => {
    setEditingProductId('__NEW__');
    setEditorTab('products');
    setEditorOpen(true);
  };

  const viewAnimKey = activeSubcategory ? `${macro.id}__${activeSubcategory.id}` : macro.id;

  return (
    <div className="v2-explorer-page" key={viewAnimKey}>
      <div className="container">
        <div className="v2-explorer-top-bar v2-anim-breadcrumb">
          <BreadcrumbBar items={breadcrumbItems} variant="page" />
          <button
            type="button"
            className="v2-explorer-back-btn"
            onClick={() => (activeSubcategory ? onSelectMacro(macro.id) : onGoHome())}
          >
            <ArrowLeft size={14} />
            <span>
              {activeSubcategory
                ? lang === 'it'
                  ? `Tutte le sottocategorie di ${macroLabel}`
                  : `All ${macroLabel} subcategories`
                : lang === 'it'
                ? 'Torna alla Home'
                : 'Back to Home'}
            </span>
          </button>
        </div>

        {/* Editorial Hero Header for Macro or Subcategory */}
        <div className="v2-explorer-hero v2-anim-hero">
          <img
            src={activeSubcategory?.image || macro.image}
            alt={activeSubcategory ? subLabel : macroLabel}
            className="v2-explorer-hero-bg"
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />
          <div className="v2-explorer-hero-scrim" />
          <div className="v2-explorer-hero-content">
            <span className="eyebrow v2-explorer-eyebrow">
              {activeSubcategory ? macroLabel : macro.tag}
            </span>
            <h1 className="section-title v2-explorer-title">
              {activeSubcategory ? subLabel : macroLabel}
            </h1>
            <p className="v2-explorer-subtitle">
              {activeSubcategory
                ? activeSubcategory.subtitle
                : lang === 'it'
                ? macro.subtitle
                : macro.subtitleEn}
            </p>
            <div className="v2-explorer-meta-row">
              {activeSubcategory ? (
                <span className="v2-result-pill font-mono">
                  {countsBySub[activeSubcategory.id] ?? 0}{' '}
                  {(countsBySub[activeSubcategory.id] ?? 0) === 1 ? 'articolo' : 'articoli'}
                </span>
              ) : (
                <>
                  <span className="v2-result-pill font-mono">
                    <Layers size={12} style={{ marginRight: '5px', verticalAlign: '-1px' }} />
                    {subcategories.length}{' '}
                    {subcategories.length === 1 ? 'sottocategoria' : 'sottocategorie'}
                  </span>
                  <span className="v2-result-pill font-mono">
                    {macroTotalCount} {macroTotalCount === 1 ? 'disponibile' : 'disponibili'}
                  </span>
                </>
              )}
              {isDev && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm v2-btn-rounded"
                  onClick={handleAddDevProduct}
                >
                  <Plus size={13} /> Nuovo Prodotto (Dev)
                </button>
              )}
            </div>
          </div>
        </div>

        {/* LEVEL 2: Subcategory Cards View */}
        {!activeSubcategory ? (
          <section className="v2-explorer-subcats-section" aria-label={`Sottocategorie di ${macroLabel}`}>
            <div className="v2-explorer-section-head">
              <div>
                <span className="eyebrow">Sottocategorie</span>
                <h2 className="font-display v2-explorer-h2">
                  Scegli una sottocategoria di {macroLabel}
                </h2>
              </div>
            </div>

            <div className="v2-subcat-grid" data-count={Math.min(subcategories.length, 4)}>
              {subcategories.map((sub, idx) => {
                const subId = sub.id as SubcategoryId;
                const count = countsBySub[subId] ?? 0;
                const label = lang === 'it' ? sub.label : sub.labelEn;
                return (
                  <div
                    key={subId}
                    role="button"
                    tabIndex={0}
                    className="bento-card v2-bento-card v2-bento-minimal v2-bento-luminous v2-subcat-card v2-anim-stagger-card"
                    style={{ animationDelay: `${85 + idx * 65}ms` }}
                    onClick={() => onSelectSubcategory(macro.id, subId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectSubcategory(macro.id, subId);
                      }
                    }}
                  >
                    <ProgressiveImage
                      src={sub.image || macro.image}
                      alt={label}
                      className="bento-card-img"
                    />
                    <div className="bento-card-scrim" />
                    <span className="v2-bento-count-badge font-mono">{count} disp.</span>
                    <div className="bento-card-content v2-bento-clean-content">
                      <div className="v2-bento-title-row">
                        <h3 className="bento-title v2-bento-title-clean">{label}</h3>
                        <span className="v2-bento-arrow" aria-hidden="true">
                          <ArrowUpRight size={17} />
                        </span>
                      </div>
                      <p className="bento-sub v2-bento-sub-clean">{sub.subtitle}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick cross-navigation to other Macro-categories */}
            <div className="v2-macro-switcher">
              <span className="v2-macro-switcher-label font-mono">ALTRE MACRO-CATEGORIE</span>
              <div className="v2-macro-switcher-pills">
                {content.macroCategories
                  .filter((m) => m.id !== macro.id)
                  .map((other) => (
                    <button
                      key={other.id}
                      type="button"
                      className="cat-tab v2-cat-tab"
                      onClick={() => onSelectMacro(other.id)}
                    >
                      <span>{lang === 'it' ? other.label : other.labelEn}</span>
                    </button>
                  ))}
              </div>
            </div>
          </section>
        ) : (
          /* LEVEL 3: Subcategory Product Grid View */
          <section className="v2-explorer-products-section v2-anim-products">
            {subcategories.length > 1 && (
              <div className="v2-sibling-tabs" role="tablist" aria-label={`Sottocategorie di ${macroLabel}`}>
                {subcategories.map((sib) => {
                  const sibId = sib.id as SubcategoryId;
                  const isCurrent = sibId === activeSubcategory.id;
                  return (
                    <button
                      key={sibId}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      className={`cat-tab v2-cat-tab ${isCurrent ? 'active' : ''}`}
                      onClick={() => onSelectSubcategory(macro.id, sibId)}
                    >
                      <span>{lang === 'it' ? sib.label : sib.labelEn}</span>
                      <span className="v2-cat-tab-count">{countsBySub[sibId] ?? 0}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <CatalogSection
              products={products}
              activeCategory={activeSubcategory.id}
              deliveryFilter={deliveryFilter}
              wishlistIds={wishlistIds}
              embeddedSubcategory
              onChangeCategory={(cat) => {
                if (cat === 'all') {
                  onGoHome();
                } else {
                  const found = content.categories.find((c) => c.id === cat);
                  onSelectSubcategory(found?.macroId ?? macro.id, cat);
                }
              }}
              onChangeDeliveryFilter={onChangeDeliveryFilter}
              onOpenProduct={onOpenProduct}
              onQuickAdd={onQuickAdd}
              onToggleWishlist={onToggleWishlist}
              onBackToMacro={() => onSelectMacro(macro.id)}
              backToMacroLabel={`Torna a ${macroLabel}`}
            />
          </section>
        )}
      </div>
    </div>
  );
};
