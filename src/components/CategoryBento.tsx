import React, { useMemo } from 'react';
import { ArrowUpRight, Camera, Sparkles } from 'lucide-react';
import { getProductMacroId, type MacroCategoryId, type SubcategoryId } from '../data/catalog';
import type { BentoItem } from '../data/siteContent';
import { useSiteContent } from '../context/SiteContentContext';
import { EditableImageButton, EditableText } from './EditableHelpers';
import { ProgressiveImage } from './ProgressiveImage';

interface CategoryBentoProps {
  onSelectMacro: (macroId: MacroCategoryId) => void;
  onSelectSubcategory: (macroId: MacroCategoryId, subId: SubcategoryId) => void;
}

export const CategoryBento: React.FC<CategoryBentoProps> = ({
  onSelectMacro,
  onSelectSubcategory,
}) => {
  const { content } = useSiteContent();
  const { bento, gallerySection } = content;

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of content.products) {
      const mId = getProductMacroId(p);
      map[mId] = (map[mId] ?? 0) + 1;
    }
    return map;
  }, [content.products]);

  const subsByMacro = useMemo(() => {
    const map: Record<string, { id: SubcategoryId; label: string }[]> = {};
    for (const c of content.categories) {
      if (c.id !== 'all' && c.macroId) {
        if (!map[c.macroId]) map[c.macroId] = [];
        map[c.macroId].push({ id: c.id as SubcategoryId, label: c.label });
      }
    }
    return map;
  }, [content.categories]);

  const handlePick = (item: BentoItem) => {
    if (item.targetSection || item.id === 'galleria') {
      const targetId = item.targetSection || 'galleria';
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    onSelectMacro(item.id);
  };

  return (
    <section id="catalogo" className="section section-dark-alt v2-bento-section" aria-label="Categorie">
      <div className="container">
        <div className="bento-grid">
          {bento.items.map((item, idx) => {
            const isGallery = item.id === 'galleria' || Boolean(item.targetSection);
            const sizeClass =
              item.size === 'wide'
                ? 'bento-card-wide'
                : item.size === 'lg'
                ? 'bento-card-lg'
                : 'bento-card-md';
            const itemCount = counts[item.id] ?? 0;
            const subs = !isGallery ? subsByMacro[item.id] ?? [] : [];

            return (
              <div
                key={`${item.id}-${idx}`}
                role="button"
                tabIndex={0}
                className={`bento-card v2-bento-card v2-bento-minimal v2-bento-luminous ${sizeClass} ${isGallery ? 'v2-bento-gallery-card' : ''}`}
                onClick={() => handlePick(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handlePick(item);
                  }
                }}
              >
                <ProgressiveImage src={item.image} alt={item.title} className="bento-card-img" />
                <div className="bento-card-scrim" />
                <span className={`v2-bento-count-badge font-mono ${!isGallery && itemCount === 0 ? 'is-incoming' : ''}`}>
                  {isGallery ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Camera size={11} /> {gallerySection.items.length} scatti
                    </span>
                  ) : itemCount > 0 ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <span className="v2-bento-live-dot" aria-hidden="true" />
                      {itemCount} disponibili
                    </span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Sparkles size={11} /> Nuovi arrivi
                    </span>
                  )}
                </span>
                <EditableImageButton
                  path={`bento.items.${idx}.image`}
                  label={`Immagine Collezione: ${item.title}`}
                  position="top-right"
                />
                <div className="bento-card-content v2-bento-clean-content">
                  {isGallery && (
                    <span className="v2-bento-gallery-kicker font-mono">
                      <EditableText path={`bento.items.${idx}.tag`} label={`Tag Galleria`} />
                    </span>
                  )}
                  <div className="v2-bento-title-row">
                    <h3 className="bento-title v2-bento-title-clean">
                      <EditableText path={`bento.items.${idx}.title`} label={`Titolo Collezione ${idx + 1}`} />
                    </h3>
                    <span className="v2-bento-arrow" aria-hidden="true">
                      <span className="v2-bento-arrow-label">Esplora</span>
                      <ArrowUpRight size={15} />
                    </span>
                  </div>
                  <p className="bento-sub v2-bento-sub-clean">
                    <EditableText path={`bento.items.${idx}.subtitle`} label={`Descrizione Collezione ${idx + 1}`} />
                  </p>
                  {subs.length > 0 && (
                    <div className="v2-bento-sub-chips" aria-label={`Sottocategorie di ${item.title}`}>
                      {subs.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          className="v2-bento-sub-chip"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectSubcategory(item.id as MacroCategoryId, sub.id);
                          }}
                        >
                          {sub.label.replace(/^Starter Kit\s+/i, 'Kit ')}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
