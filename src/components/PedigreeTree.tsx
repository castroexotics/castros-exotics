import React, { useState } from 'react';
import { Camera, Dna, GitBranch, ImagePlus, Maximize2, Sparkles, X } from 'lucide-react';
import type { PedigreeAncestor, Product, ProductPedigree } from '../data/catalog';
import { useSiteContent } from '../context/SiteContentContext';

interface PedigreeTreeProps {
  product: Product;
}

type AncestorSlotKey =
  | 'sire'
  | 'dame'
  | 'paternalGrandsire'
  | 'paternalGranddame'
  | 'maternalGrandsire'
  | 'maternalGranddame';

interface LightboxData {
  role: string;
  name: string;
  morph: string;
  year?: string;
  sex?: 'M' | 'F';
  notes?: string;
  image: string;
}

const DEFAULT_ANCESTOR_META: Record<
  AncestorSlotKey,
  { role: string; shortRole: string; sex: 'M' | 'F'; fallbackName: string; fallbackMorph: string }
> = {
  sire: {
    role: 'Padre (Sire)',
    shortRole: 'Padre',
    sex: 'M',
    fallbackName: 'Padre Riproduttore',
    fallbackMorph: 'Morph / Linea da inserire',
  },
  dame: {
    role: 'Madre (Dame)',
    shortRole: 'Madre',
    sex: 'F',
    fallbackName: 'Madre Riproduttrice',
    fallbackMorph: 'Morph / Linea da inserire',
  },
  paternalGrandsire: {
    role: 'Nonno Paterno',
    shortRole: 'Nonno Pat.',
    sex: 'M',
    fallbackName: 'Nonno Paterno',
    fallbackMorph: 'Linea Paterna',
  },
  paternalGranddame: {
    role: 'Nonna Paterna',
    shortRole: 'Nonna Pat.',
    sex: 'F',
    fallbackName: 'Nonna Paterna',
    fallbackMorph: 'Linea Paterna',
  },
  maternalGrandsire: {
    role: 'Nonno Materno',
    shortRole: 'Nonno Mat.',
    sex: 'M',
    fallbackName: 'Nonno Materno',
    fallbackMorph: 'Linea Materna',
  },
  maternalGranddame: {
    role: 'Nonna Materna',
    shortRole: 'Nonna Mat.',
    sex: 'F',
    fallbackName: 'Nonna Materna',
    fallbackMorph: 'Linea Materna',
  },
};

export const PedigreeTree: React.FC<PedigreeTreeProps> = ({ product }) => {
  const { isDev, openImagePicker, updateContent } = useSiteContent();
  const [lightbox, setLightbox] = useState<LightboxData | null>(null);

  const pedigree: ProductPedigree = product.pedigree ?? {
    code: product.slug.toUpperCase().slice(0, 12),
    generationNote: product.lineage || '3 Generazioni Tracciate · Allevamento CB',
  };

  const handleUploadSlotPhoto = (slotKey: AncestorSlotKey, current: PedigreeAncestor | undefined) => {
    const meta = DEFAULT_ANCESTOR_META[slotKey];
    openImagePicker({
      label: `Pedigree ${product.name} — ${meta.role}`,
      currentUrl: current?.image ?? '',
      onSelect: (newUrl) => {
        updateContent((site) => ({
          ...site,
          products: site.products.map((p) => {
            if (p.id !== product.id) return p;
            const prevPed: ProductPedigree = p.pedigree ?? {};
            const prevNode: PedigreeAncestor = prevPed[slotKey] ?? {
              name: meta.fallbackName,
              morph: meta.fallbackMorph,
              sex: meta.sex,
            };
            return {
              ...p,
              pedigree: {
                ...prevPed,
                [slotKey]: { ...prevNode, image: newUrl },
              },
            };
          }),
        }));
      },
    });
  };

  const renderAncestorCard = (slotKey: AncestorSlotKey, compact = false) => {
    const meta = DEFAULT_ANCESTOR_META[slotKey];
    const node = pedigree[slotKey];
    const sex = node?.sex ?? meta.sex;
    const name = node?.name || meta.fallbackName;
    const morph = node?.morph || meta.fallbackMorph;
    const image = node?.image?.trim() || '';
    const hasPhoto = Boolean(image);

    return (
      <div className={`v2-ped-node ${compact ? 'is-compact' : ''} is-sex-${sex.toLowerCase()}`}>
        <div
          className={`v2-ped-photo-stage ${hasPhoto ? 'has-photo' : 'is-placeholder'}`}
          onClick={() => {
            if (hasPhoto) {
              setLightbox({
                role: meta.role,
                name,
                morph,
                year: node?.year,
                sex,
                notes: node?.notes,
                image,
              });
            } else if (isDev) {
              handleUploadSlotPhoto(slotKey, node);
            }
          }}
          role={hasPhoto || isDev ? 'button' : undefined}
          tabIndex={hasPhoto || isDev ? 0 : undefined}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (hasPhoto) {
                setLightbox({
                  role: meta.role,
                  name,
                  morph,
                  year: node?.year,
                  sex,
                  notes: node?.notes,
                  image,
                });
              } else if (isDev) {
                handleUploadSlotPhoto(slotKey, node);
              }
            }
          }}
        >
          {hasPhoto ? (
            <>
              <img src={image} alt={`${meta.role} — ${name}`} loading="lazy" />
              <span className="v2-ped-zoom-hint" aria-hidden="true">
                <Maximize2 size={12} />
              </span>
            </>
          ) : (
            <div className="v2-ped-empty-slot">
              <Camera size={compact ? 16 : 20} strokeWidth={1.6} />
              <span>{compact ? 'Foto in arrivo' : 'Spazio foto riproduttore'}</span>
            </div>
          )}

          <span className={`v2-ped-sex-pill is-${sex.toLowerCase()}`}>
            {sex === 'M' ? '♂' : '♀'} {compact ? meta.shortRole : meta.role}
          </span>

          {isDev && (
            <button
              type="button"
              className="v2-slot-dev-upload"
              title={`Carica o sostituisci foto per ${meta.role}`}
              onClick={(e) => {
                e.stopPropagation();
                handleUploadSlotPhoto(slotKey, node);
              }}
            >
              <ImagePlus size={12} />
              <span>{hasPhoto ? 'Cambia' : 'Carica Foto'}</span>
            </button>
          )}
        </div>

        <div className="v2-ped-node-body">
          <div className="v2-ped-node-name">{name}</div>
          <div className="v2-ped-node-morph">{morph}</div>
          {(node?.year || node?.notes) && (
            <div className="v2-ped-node-meta">
              {node?.year && <span className="font-mono">{node.year}</span>}
              {!compact && node?.notes && <span className="v2-ped-node-note">{node.notes}</span>}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <section id="modal-pedigree-tree" className="v2-pedigree-section" aria-label="Albero genealogico esemplare">
      <div className="v2-pedigree-header">
        <div>
          <div className="v2-pedigree-eyebrow">
            <Dna size={13} />
            <span>ALBERO GENEALOGICO COMPLETO</span>
            {pedigree.code && <span className="v2-ped-code-chip">{pedigree.code}</span>}
          </div>
          <h3 className="v2-pedigree-title">Genealogia &amp; Linee di Sangue</h3>
          <p className="v2-pedigree-sub">
            {pedigree.generationNote || 'Tracciabilità completa dei riproduttori e delle generazioni precedenti.'}
          </p>
        </div>

        <div className="v2-pedigree-legend">
          <span className="v2-ped-legend-item male">
            <span>♂</span> Linea Paterna
          </span>
          <span className="v2-ped-legend-item female">
            <span>♀</span> Linea Materna
          </span>
        </div>
      </div>

      {/* Generation 0: Current Specimen Root */}
      <div className="v2-ped-tier-label">
        <GitBranch size={12} />
        <span>ESEMPLARE IN SCHEDA</span>
      </div>
      <div className="v2-ped-root-wrap">
        <div className="v2-ped-root-card">
          <img src={product.image} alt={product.name} loading="lazy" decoding="async" className="v2-ped-root-thumb" />
          <div className="v2-ped-root-info">
            <span className="font-mono v2-ped-root-kicker">
              {pedigree.isParthenogenetic ? 'LINEA PARTENOGENETICA CB' : 'GENERAZIONE ATTUALE'}
            </span>
            <div className="v2-ped-root-name">{product.name}</div>
            <div className="v2-ped-root-sci">{product.scientificName}</div>
          </div>
        </div>
      </div>

      {pedigree.isParthenogenetic ? (
        /* Parthenogenetic single maternal branch */
        <div className="v2-ped-partheno-flow">
          <div className="v2-ped-stem-v" aria-hidden="true" />
          <div className="v2-ped-tier-label">
            <Sparkles size={12} />
            <span>GENERAZIONE 1 · COLONIA MADRE</span>
          </div>
          <div className="v2-ped-partheno-col">{renderAncestorCard('dame')}</div>
          <div className="v2-ped-stem-v" aria-hidden="true" />
          <div className="v2-ped-tier-label">
            <span>GENERAZIONE 2 · LINEA FONDATRICE</span>
          </div>
          <div className="v2-ped-partheno-col">{renderAncestorCard('maternalGranddame')}</div>
        </div>
      ) : (
        /* Full 3-Generation Bi-Parental Pedigree Tree */
        <>
          <div className="v2-ped-branch-split" aria-hidden="true">
            <span className="v2-ped-stem-top" />
            <span className="v2-ped-bar-h" />
            <span className="v2-ped-drop left" />
            <span className="v2-ped-drop right" />
          </div>

          <div className="v2-ped-branches-grid">
            {/* Paternal Side */}
            <div className="v2-ped-branch-col">
              <div className="v2-ped-tier-label">
                <span>GENITORI · LINEA PATERNA (♂)</span>
              </div>
              {renderAncestorCard('sire')}

              <div className="v2-ped-branch-split sub" aria-hidden="true">
                <span className="v2-ped-stem-top" />
                <span className="v2-ped-bar-h" />
                <span className="v2-ped-drop left" />
                <span className="v2-ped-drop right" />
              </div>

              <div className="v2-ped-tier-label sub">
                <span>NONNI PATERNI</span>
              </div>
              <div className="v2-ped-grandparents-grid">
                {renderAncestorCard('paternalGrandsire', true)}
                {renderAncestorCard('paternalGranddame', true)}
              </div>
            </div>

            {/* Maternal Side */}
            <div className="v2-ped-branch-col">
              <div className="v2-ped-tier-label">
                <span>GENITORI · LINEA MATERNA (♀)</span>
              </div>
              {renderAncestorCard('dame')}

              <div className="v2-ped-branch-split sub" aria-hidden="true">
                <span className="v2-ped-stem-top" />
                <span className="v2-ped-bar-h" />
                <span className="v2-ped-drop left" />
                <span className="v2-ped-drop right" />
              </div>

              <div className="v2-ped-tier-label sub">
                <span>NONNI MATERNI</span>
              </div>
              <div className="v2-ped-grandparents-grid">
                {renderAncestorCard('maternalGrandsire', true)}
                {renderAncestorCard('maternalGranddame', true)}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Lightbox for full-size ancestor photo inspection */}
      {lightbox && (
        <div
          className="v2-lightbox-backdrop"
          onClick={(e) => {
            e.stopPropagation();
            setLightbox(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.name}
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
            <img src={lightbox.image} alt={lightbox.name} className="v2-lightbox-img" />
            <div className="v2-lightbox-caption">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span className={`v2-ped-sex-pill inline is-${(lightbox.sex ?? 'M').toLowerCase()}`}>
                  {lightbox.sex === 'F' ? '♀' : '♂'} {lightbox.role}
                </span>
                {lightbox.year && (
                  <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {lightbox.year}
                  </span>
                )}
              </div>
              <h4 style={{ margin: '6px 0 2px', fontSize: '1.15rem' }}>{lightbox.name}</h4>
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{lightbox.morph}</div>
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
