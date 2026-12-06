import React, { useMemo, useState } from 'react';
import {
  Camera,
  Dna,
  HeartHandshake,
  ImagePlus,
  Maximize2,
  MessageCircle,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { PairingStatus } from '../data/catalog';
import { useSiteContent } from '../context/SiteContentContext';
import { EditableText } from './EditableHelpers';
import { ProgressiveImage } from './ProgressiveImage';

const STATUS_META: Record<PairingStatus, { label: string; tone: string }> = {
  pairing: { label: 'In Accoppiamento', tone: 'amber' },
  incubating: { label: 'Uova in Incubazione', tone: 'emerald' },
  expected: { label: 'Schiuse Attese', tone: 'purple' },
  planned: { label: 'Progetto Pianificato', tone: 'blue' },
};

interface LightboxPhoto {
  image: string;
  title: string;
  subtitle: string;
  badge: string;
  notes?: string;
}

export const BreedersShowcaseSection: React.FC = () => {
  const { content, isDev, openImagePicker, setByPath, setEditorTab, setEditorOpen } = useSiteContent();
  const { breedersShowcase, brand } = content;
  const [activeTab, setActiveTab] = useState<'pairs' | 'breeders'>('pairs');
  const [sexFilter, setSexFilter] = useState<'all' | 'M' | 'F'>('all');
  const [lightbox, setLightbox] = useState<LightboxPhoto | null>(null);

  const filteredBreeders = useMemo(() => {
    if (sexFilter === 'all') return breedersShowcase.breeders;
    return breedersShowcase.breeders.filter((b) => b.sex === sexFilter);
  }, [breedersShowcase.breeders, sexFilter]);

  const maleCount = useMemo(
    () => breedersShowcase.breeders.filter((b) => b.sex === 'M').length,
    [breedersShowcase.breeders],
  );
  const femaleCount = useMemo(
    () => breedersShowcase.breeders.filter((b) => b.sex === 'F').length,
    [breedersShowcase.breeders],
  );

  const openPhotoUpload = (path: string, label: string, currentUrl: string) => {
    openImagePicker({
      label,
      currentUrl,
      onSelect: (newUrl) => setByPath(path, newUrl),
    });
  };

  return (
    <section id="riproduttori" className="section section-dark-alt v2-breeders-section">
      <div className="container">
        <div className="v2-showcase-header">
          <div className="v2-showcase-head-copy">
            <span className="eyebrow">
              <EditableText path="breedersShowcase.eyebrow" label="Eyebrow Riproduttori" />
            </span>
            <h2 className="section-title">
              <EditableText path="breedersShowcase.title" label="Titolo Riproduttori" />
            </h2>
            <p className="v2-showcase-lead">
              <EditableText path="breedersShowcase.subtitle" label="Sottotitolo Riproduttori" multiline />
            </p>
          </div>

          <div className="v2-showcase-controls">
            <div className="v2-seg-tabs" role="tablist" aria-label="Vista riproduttori">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'pairs'}
                className={`v2-seg-btn ${activeTab === 'pairs' ? 'active' : ''}`}
                onClick={() => setActiveTab('pairs')}
              >
                <HeartHandshake size={14} />
                <span>Coppie {breedersShowcase.currentYear}</span>
                <span className="v2-seg-count">{breedersShowcase.pairs.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'breeders'}
                className={`v2-seg-btn ${activeTab === 'breeders' ? 'active' : ''}`}
                onClick={() => setActiveTab('breeders')}
              >
                <Dna size={14} />
                <span>I Nostri Riproduttori</span>
                <span className="v2-seg-count">{breedersShowcase.breeders.length}</span>
              </button>
            </div>

            {isDev && (
              <button
                type="button"
                className="btn btn-outline btn-sm v2-btn-rounded"
                onClick={() => {
                  setEditorTab('breeding');
                  setEditorOpen(true);
                }}
              >
                <Wrench size={13} /> Gestisci in Dev Studio
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: COPPIE DELL'ANNO CORRENTE */}
        {activeTab === 'pairs' && (
          <div className="v2-pairs-grid">
            {breedersShowcase.pairs.map((pair, idx) => {
              const statusMeta = STATUS_META[pair.status] ?? STATUS_META.planned;
              const sireHasImg = Boolean(pair.sire.image?.trim());
              const dameHasImg = Boolean(pair.dame.image?.trim());
              const waMsg = encodeURIComponent(
                `Ciao Alessandro! Vorrei informazioni o entrare in lista d'attesa per la coppia ${pair.code}: ${pair.title} (${pair.scientificName}).`,
              );

              return (
                <article key={pair.id} className="v2-pair-card">
                  <div className="v2-pair-head">
                    <div>
                      <div className="v2-pair-meta-row">
                        <span className="v2-pair-code font-mono">{pair.code}</span>
                        <span className="v2-pair-year font-mono">STAGIONE {pair.year}</span>
                      </div>
                      <h3 className="v2-pair-title">
                        <EditableText
                          path={`breedersShowcase.pairs.${idx}.title`}
                          label={`Titolo Coppia ${pair.code}`}
                        />
                      </h3>
                      <div className="v2-pair-sci">{pair.scientificName}</div>
                    </div>

                    <span className={`v2-pair-status tone-${statusMeta.tone}`}>
                      <span className="v2-status-dot" />
                      {statusMeta.label}
                    </span>
                  </div>

                  {/* Dual Portrait Stage: Sire × Dame */}
                  <div className="v2-pair-stage">
                    {/* Sire (Male) */}
                    <div className="v2-pair-parent">
                      <div
                        className={`v2-photo-frame ${sireHasImg ? 'has-photo' : 'is-placeholder'}`}
                        onClick={() => {
                          if (sireHasImg) {
                            setLightbox({
                              image: pair.sire.image,
                              title: pair.sire.name,
                              subtitle: `${pair.sire.morph} · ${pair.sire.lineage}`,
                              badge: `♂ Maschio · ${pair.code}`,
                              notes: `${pair.title} (${pair.scientificName})`,
                            });
                          } else if (isDev) {
                            openPhotoUpload(
                              `breedersShowcase.pairs.${idx}.sire.image`,
                              `Foto Maschio ${pair.code}: ${pair.sire.name}`,
                              pair.sire.image,
                            );
                          }
                        }}
                        role={sireHasImg || isDev ? 'button' : undefined}
                        tabIndex={sireHasImg || isDev ? 0 : undefined}
                      >
                        {sireHasImg ? (
                          <>
                            <ProgressiveImage src={pair.sire.image} alt={`${pair.sire.name} (Maschio)`} />
                            <span className="v2-ped-zoom-hint" aria-hidden="true">
                              <Maximize2 size={12} />
                            </span>
                          </>
                        ) : (
                          <div className="v2-upload-template-slot male">
                            <div className="v2-slot-icon-ring">
                              <Camera size={20} strokeWidth={1.6} />
                            </div>
                            <span className="v2-slot-title">Foto Maschio ♂</span>
                            <span className="v2-slot-sub">
                              {isDev ? 'Clicca per caricare foto' : 'Foto riproduttore in arrivo'}
                            </span>
                          </div>
                        )}
                        <span className="v2-ped-sex-pill is-m">♂ Sire</span>
                        {isDev && (
                          <button
                            type="button"
                            className="v2-slot-dev-upload"
                            onClick={(e) => {
                              e.stopPropagation();
                              openPhotoUpload(
                                `breedersShowcase.pairs.${idx}.sire.image`,
                                `Foto Maschio ${pair.code}: ${pair.sire.name}`,
                                pair.sire.image,
                              );
                            }}
                          >
                            <ImagePlus size={12} /> {sireHasImg ? 'Cambia' : 'Carica Foto'}
                          </button>
                        )}
                      </div>
                      <div className="v2-parent-caption">
                        <div className="v2-parent-name">{pair.sire.name}</div>
                        <div className="v2-parent-morph">{pair.sire.morph}</div>
                        <div className="v2-parent-lineage font-mono">
                          {pair.sire.year} · {pair.sire.lineage}
                        </div>
                      </div>
                    </div>

                    {/* Center Pairing Emblem */}
                    <div className="v2-pair-cross" aria-hidden="true">
                      <span>×</span>
                    </div>

                    {/* Dame (Female) */}
                    <div className="v2-pair-parent">
                      <div
                        className={`v2-photo-frame ${dameHasImg ? 'has-photo' : 'is-placeholder'}`}
                        onClick={() => {
                          if (dameHasImg) {
                            setLightbox({
                              image: pair.dame.image,
                              title: pair.dame.name,
                              subtitle: `${pair.dame.morph} · ${pair.dame.lineage}`,
                              badge: `♀ Femmina · ${pair.code}`,
                              notes: `${pair.title} (${pair.scientificName})`,
                            });
                          } else if (isDev) {
                            openPhotoUpload(
                              `breedersShowcase.pairs.${idx}.dame.image`,
                              `Foto Femmina ${pair.code}: ${pair.dame.name}`,
                              pair.dame.image,
                            );
                          }
                        }}
                        role={dameHasImg || isDev ? 'button' : undefined}
                        tabIndex={dameHasImg || isDev ? 0 : undefined}
                      >
                        {dameHasImg ? (
                          <>
                            <ProgressiveImage src={pair.dame.image} alt={`${pair.dame.name} (Femmina)`} />
                            <span className="v2-ped-zoom-hint" aria-hidden="true">
                              <Maximize2 size={12} />
                            </span>
                          </>
                        ) : (
                          <div className="v2-upload-template-slot female">
                            <div className="v2-slot-icon-ring">
                              <Camera size={20} strokeWidth={1.6} />
                            </div>
                            <span className="v2-slot-title">Foto Femmina ♀</span>
                            <span className="v2-slot-sub">
                              {isDev ? 'Clicca per caricare foto' : 'Foto riproduttrice in arrivo'}
                            </span>
                          </div>
                        )}
                        <span className="v2-ped-sex-pill is-f">♀ Dame</span>
                        {isDev && (
                          <button
                            type="button"
                            className="v2-slot-dev-upload"
                            onClick={(e) => {
                              e.stopPropagation();
                              openPhotoUpload(
                                `breedersShowcase.pairs.${idx}.dame.image`,
                                `Foto Femmina ${pair.code}: ${pair.dame.name}`,
                                pair.dame.image,
                              );
                            }}
                          >
                            <ImagePlus size={12} /> {dameHasImg ? 'Cambia' : 'Carica Foto'}
                          </button>
                        )}
                      </div>
                      <div className="v2-parent-caption">
                        <div className="v2-parent-name">{pair.dame.name}</div>
                        <div className="v2-parent-morph">{pair.dame.morph}</div>
                        <div className="v2-parent-lineage font-mono">
                          {pair.dame.year} · {pair.dame.lineage}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Goal & Waitlist Footer */}
                  <div className="v2-pair-footer">
                    <div className="v2-pair-goal">
                      <Sparkles size={13} color="var(--gold)" style={{ flexShrink: 0, marginTop: '2px' }} />
                      <div>
                        <div className="v2-pair-goal-text">{pair.goal}</div>
                        {pair.notes && <div className="v2-pair-notes">{pair.notes}</div>}
                      </div>
                    </div>
                    <a
                      href={`https://wa.me/${brand.whatsappDigits}?text=${waMsg}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline btn-sm v2-btn-rounded v2-pair-cta"
                    >
                      <MessageCircle size={13} /> Lista Attesa
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* TAB 2: INDIVIDUAL BREEDING ADULTS */}
        {activeTab === 'breeders' && (
          <>
            <div className="v2-subfilter-row">
              <button
                type="button"
                className={`v2-subfilter-pill ${sexFilter === 'all' ? 'active' : ''}`}
                onClick={() => setSexFilter('all')}
              >
                Tutti ({breedersShowcase.breeders.length})
              </button>
              <button
                type="button"
                className={`v2-subfilter-pill ${sexFilter === 'M' ? 'active' : ''}`}
                onClick={() => setSexFilter('M')}
              >
                ♂ Maschi ({maleCount})
              </button>
              <button
                type="button"
                className={`v2-subfilter-pill ${sexFilter === 'F' ? 'active' : ''}`}
                onClick={() => setSexFilter('F')}
              >
                ♀ Femmine ({femaleCount})
              </button>
            </div>

            <div className="v2-breeders-grid">
              {filteredBreeders.map((breeder) => {
                const realIdx = breedersShowcase.breeders.findIndex((b) => b.id === breeder.id);
                const hasImg = Boolean(breeder.image?.trim());
                return (
                  <article
                    key={breeder.id}
                    className={`v2-breeder-card ${breeder.featured ? 'is-featured' : ''}`}
                  >
                    <div
                      className={`v2-photo-frame v2-breeder-media ${hasImg ? 'has-photo' : 'is-placeholder'}`}
                      onClick={() => {
                        if (hasImg) {
                          setLightbox({
                            image: breeder.image,
                            title: breeder.name,
                            subtitle: `${breeder.scientificName} · ${breeder.morph}`,
                            badge: `${breeder.sex === 'M' ? '♂ Maschio' : '♀ Femmina'} · ${breeder.code}`,
                            notes: breeder.notes,
                          });
                        } else if (isDev && realIdx >= 0) {
                          openPhotoUpload(
                            `breedersShowcase.breeders.${realIdx}.image`,
                            `Foto Riproduttore: ${breeder.name}`,
                            breeder.image,
                          );
                        }
                      }}
                      role={hasImg || isDev ? 'button' : undefined}
                      tabIndex={hasImg || isDev ? 0 : undefined}
                    >
                      {hasImg ? (
                        <>
                          <ProgressiveImage src={breeder.image} alt={breeder.name} />
                          <span className="v2-ped-zoom-hint" aria-hidden="true">
                            <Maximize2 size={12} />
                          </span>
                        </>
                      ) : (
                        <div className={`v2-upload-template-slot ${breeder.sex === 'M' ? 'male' : 'female'}`}>
                          <div className="v2-slot-icon-ring">
                            <Camera size={22} strokeWidth={1.6} />
                          </div>
                          <span className="v2-slot-title">
                            Foto Riproduttore {breeder.sex === 'M' ? '♂' : '♀'}
                          </span>
                          <span className="v2-slot-sub">
                            {isDev ? 'Clicca per caricare dal PC' : 'Galleria fotografica in aggiornamento'}
                          </span>
                        </div>
                      )}

                      <span className={`v2-ped-sex-pill is-${breeder.sex.toLowerCase()}`}>
                        {breeder.sex === 'M' ? '♂ Maschio' : '♀ Femmina'} · {breeder.year}
                      </span>
                      <span className="v2-breeder-code font-mono">{breeder.code}</span>

                      {isDev && realIdx >= 0 && (
                        <button
                          type="button"
                          className="v2-slot-dev-upload"
                          onClick={(e) => {
                            e.stopPropagation();
                            openPhotoUpload(
                              `breedersShowcase.breeders.${realIdx}.image`,
                              `Foto Riproduttore: ${breeder.name}`,
                              breeder.image,
                            );
                          }}
                        >
                          <ImagePlus size={12} /> {hasImg ? 'Cambia' : 'Carica Foto'}
                        </button>
                      )}
                    </div>

                    <div className="v2-breeder-body">
                      <div className="v2-breeder-morph-row">
                        <span className="v2-breeder-morph-chip">{breeder.morph}</span>
                        {breeder.weight && <span className="font-mono v2-breeder-weight">{breeder.weight}</span>}
                      </div>
                      <h3 className="v2-breeder-name">{breeder.name}</h3>
                      <div className="v2-breeder-sci">{breeder.scientificName}</div>
                      <div className="v2-breeder-lineage font-mono">{breeder.lineage}</div>
                      {breeder.notes && <p className="v2-breeder-notes">{breeder.notes}</p>}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Lightbox Overlay */}
      {lightbox && (
        <div
          className="v2-lightbox-backdrop"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
        >
          <div className="v2-lightbox-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="icon-btn v2-lightbox-close"
              onClick={() => setLightbox(null)}
              aria-label="Chiudi anteprima"
            >
              <X size={18} />
            </button>
            <img src={lightbox.image} alt={lightbox.title} className="v2-lightbox-img" />
            <div className="v2-lightbox-caption">
              <span className="v2-pair-code font-mono">{lightbox.badge}</span>
              <h4 style={{ margin: '6px 0 2px', fontSize: '1.15rem' }}>{lightbox.title}</h4>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{lightbox.subtitle}</div>
              {lightbox.notes && (
                <p style={{ margin: '6px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{lightbox.notes}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
