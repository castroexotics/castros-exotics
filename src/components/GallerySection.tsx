import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  MapPin,
  Maximize2,
  Plus,
  Wrench,
  X,
} from 'lucide-react';
import type { GalleryCategoryId, GalleryPhoto } from '../data/catalog';
import { useSiteContent } from '../context/SiteContentContext';
import { EditableText } from './EditableHelpers';
import { ProgressiveImage } from './ProgressiveImage';

const GALLERY_CATEGORY_LABELS: Record<GalleryCategoryId, string> = {
  allevamento: 'Allevamento',
  fiere: 'Fiere & Stand',
  terrari: 'Terrari & Setup',
};

export const GallerySection: React.FC = () => {
  const { content, isDev, openImagePicker, setByPath, updateContent, setEditorTab, setEditorOpen } = useSiteContent();
  const { gallerySection } = content;
  const [filter, setFilter] = useState<'all' | GalleryCategoryId>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: gallerySection.items.length, allevamento: 0, fiere: 0, terrari: 0 };
    for (const item of gallerySection.items) {
      map[item.category] = (map[item.category] ?? 0) + 1;
    }
    return map;
  }, [gallerySection.items]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') return gallerySection.items;
    return gallerySection.items.filter((i) => i.category === filter);
  }, [gallerySection.items, filter]);

  const populatedItems = useMemo(
    () => filteredItems.filter((item) => Boolean(item.image?.trim())),
    [filteredItems],
  );

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight' && populatedItems.length > 1) {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % populatedItems.length));
      }
      if (e.key === 'ArrowLeft' && populatedItems.length > 1) {
        setLightboxIdx((prev) => (prev === null ? null : (prev - 1 + populatedItems.length) % populatedItems.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, populatedItems.length]);

  const handleQuickAddSlot = () => {
    const targetCat: GalleryCategoryId = filter === 'all' ? 'allevamento' : filter;
    const fresh: GalleryPhoto = {
      id: `gal-${Date.now().toString(36)}`,
      title: targetCat === 'fiere' ? 'Nuovo Scatto Fiera' : 'Nuovo Scatto Allevamento',
      category: targetCat,
      location: targetCat === 'fiere' ? 'Fiera 2026' : 'Sede Rimini (RN)',
      date: '2026',
      caption: 'Aggiungi una breve didascalia dal Dev Studio.',
      image: '',
      layout: 'standard',
    };
    updateContent((site) => ({
      ...site,
      gallerySection: {
        ...site.gallerySection,
        items: [...site.gallerySection.items, fresh],
      },
    }));
  };

  const activeLightboxItem = lightboxIdx !== null ? populatedItems[lightboxIdx] : null;

  return (
    <section id="galleria" className="section v2-gallery-section">
      <div className="container">
        <div className="v2-showcase-header">
          <div className="v2-showcase-head-copy">
            <span className="eyebrow">
              <EditableText path="gallerySection.eyebrow" label="Eyebrow Galleria" />
            </span>
            <h2 className="section-title">
              <EditableText path="gallerySection.title" label="Titolo Galleria" />
            </h2>
            <p className="v2-showcase-lead">
              <EditableText path="gallerySection.subtitle" label="Sottotitolo Galleria" multiline />
            </p>
          </div>

          <div className="v2-showcase-controls">
            <div className="v2-subfilter-row" style={{ margin: 0 }}>
              <button
                type="button"
                className={`v2-subfilter-pill ${filter === 'all' ? 'active' : ''}`}
                onClick={() => setFilter('all')}
              >
                Tutte ({counts.all})
              </button>
              <button
                type="button"
                className={`v2-subfilter-pill ${filter === 'allevamento' ? 'active' : ''}`}
                onClick={() => setFilter('allevamento')}
              >
                Allevamento ({counts.allevamento})
              </button>
              <button
                type="button"
                className={`v2-subfilter-pill ${filter === 'fiere' ? 'active' : ''}`}
                onClick={() => setFilter('fiere')}
              >
                Fiere &amp; Stand ({counts.fiere})
              </button>
              {counts.terrari > 0 && (
                <button
                  type="button"
                  className={`v2-subfilter-pill ${filter === 'terrari' ? 'active' : ''}`}
                  onClick={() => setFilter('terrari')}
                >
                  Terrari ({counts.terrari})
                </button>
              )}
            </div>

            {isDev && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm v2-btn-rounded"
                  onClick={handleQuickAddSlot}
                >
                  <Plus size={13} /> Nuovo Slot Foto
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm v2-btn-rounded"
                  onClick={() => {
                    setEditorTab('breeding');
                    setEditorOpen(true);
                  }}
                >
                  <Wrench size={13} /> Gestisci Galleria
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="v2-gallery-grid">
          {filteredItems.map((item) => {
            const realIdx = gallerySection.items.findIndex((g) => g.id === item.id);
            const hasImg = Boolean(item.image?.trim());
            const catLabel = GALLERY_CATEGORY_LABELS[item.category] ?? item.category;

            const openLightbox = () => {
              const pIdx = populatedItems.findIndex((p) => p.id === item.id);
              if (pIdx >= 0) setLightboxIdx(pIdx);
            };

            const openUpload = () => {
              if (realIdx < 0) return;
              openImagePicker({
                label: `Galleria: ${item.title}`,
                currentUrl: item.image,
                onSelect: (newUrl) => setByPath(`gallerySection.items.${realIdx}.image`, newUrl),
              });
            };

            return (
              <article key={item.id} className="v2-gallery-card">
                <div
                  className={`v2-gallery-media ${hasImg ? 'has-photo' : 'is-placeholder'}`}
                  onClick={() => {
                    if (hasImg) openLightbox();
                    else if (isDev) openUpload();
                  }}
                  role={hasImg || isDev ? 'button' : undefined}
                  tabIndex={hasImg || isDev ? 0 : undefined}
                >
                  {hasImg ? (
                    <>
                      <ProgressiveImage src={item.image} alt={item.title} />
                      <div className="v2-gallery-scrim" />
                      <span className="v2-ped-zoom-hint" aria-hidden="true">
                        <Maximize2 size={13} />
                      </span>
                    </>
                  ) : (
                    <div className={`v2-upload-template-slot gallery ${item.category === 'fiere' ? 'fair' : 'farm'}`}>
                      <div className="v2-slot-icon-ring">
                        <Camera size={22} strokeWidth={1.6} />
                      </div>
                      <span className="v2-slot-title">{catLabel}</span>
                      <span className="v2-slot-sub">
                        {isDev ? 'Clicca per caricare una foto' : 'Scatto fotografico in arrivo'}
                      </span>
                    </div>
                  )}

                  <span className={`v2-gallery-cat-badge cat-${item.category}`}>{catLabel}</span>

                  {isDev && realIdx >= 0 && (
                    <button
                      type="button"
                      className="v2-slot-dev-upload"
                      onClick={(e) => {
                        e.stopPropagation();
                        openUpload();
                      }}
                    >
                      <ImagePlus size={12} /> {hasImg ? 'Cambia' : 'Carica Foto'}
                    </button>
                  )}
                </div>

                <div className="v2-gallery-body">
                  <div className="v2-gallery-meta font-mono">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin size={11} color="var(--crimson-bright)" /> {item.location}
                    </span>
                    <span>{item.date}</span>
                  </div>
                  <h3 className="v2-gallery-title">
                    {realIdx >= 0 ? (
                      <EditableText path={`gallerySection.items.${realIdx}.title`} label={`Titolo Foto ${item.title}`} />
                    ) : (
                      item.title
                    )}
                  </h3>
                  <p className="v2-gallery-caption">
                    {realIdx >= 0 ? (
                      <EditableText
                        path={`gallerySection.items.${realIdx}.caption`}
                        label={`Didascalia ${item.title}`}
                        multiline
                      />
                    ) : (
                      item.caption
                    )}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Multi-photo Lightbox */}
      {activeLightboxItem && (
        <div
          className="v2-lightbox-backdrop"
          onClick={() => setLightboxIdx(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxItem.title}
        >
          <div className="v2-lightbox-card wide" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="icon-btn v2-lightbox-close"
              onClick={() => setLightboxIdx(null)}
              aria-label="Chiudi galleria"
            >
              <X size={18} />
            </button>

            {populatedItems.length > 1 && (
              <>
                <button
                  type="button"
                  className="icon-btn v2-lightbox-nav prev"
                  onClick={() =>
                    setLightboxIdx((prev) =>
                      prev === null ? null : (prev - 1 + populatedItems.length) % populatedItems.length,
                    )
                  }
                  aria-label="Foto precedente"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  className="icon-btn v2-lightbox-nav next"
                  onClick={() =>
                    setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % populatedItems.length))
                  }
                  aria-label="Foto successiva"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}

            <img src={activeLightboxItem.image} alt={activeLightboxItem.title} className="v2-lightbox-img" />
            <div className="v2-lightbox-caption">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span className="v2-pair-code font-mono">
                  {GALLERY_CATEGORY_LABELS[activeLightboxItem.category]} · {activeLightboxItem.location}
                </span>
                <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {(lightboxIdx ?? 0) + 1} / {populatedItems.length}
                </span>
              </div>
              <h4 style={{ margin: '6px 0 4px', fontSize: '1.15rem' }}>{activeLightboxItem.title}</h4>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {activeLightboxItem.caption}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
