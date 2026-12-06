import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Camera,
  ChevronRight,
  Dna,
  GitBranch,
  HeartHandshake,
  Maximize2,
  MessageCircle,
  Scale,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { BreederSpecimen, BreedingPair, PairingStatus } from '../data/catalog';
import { useSiteContent } from '../context/SiteContentContext';
import {
  BREEDER_SEX_META,
  BREEDER_STATUS_META,
  buildGenealogyTree,
  buildPairGenealogyTree,
  getBreederBirthLabel,
  getBreederOffspring,
  getBreederPairs,
  getBreederStatus,
  getGenealogyGenerations,
  resolveParentSlot,
  type GenealogyNode,
} from '../utils/genealogy';

export type GenealogyModalTarget =
  | { kind: 'breeder'; breederId: string }
  | { kind: 'pair'; pair: BreedingPair };

interface BreederGenealogyModalProps {
  initialTarget: GenealogyModalTarget | null;
  onClose: () => void;
}

const PAIR_STATUS_LABELS: Record<PairingStatus, string> = {
  pairing: 'In Accoppiamento',
  incubating: 'Uova in Incubazione',
  expected: 'Schiuse Attese',
  planned: 'Progetto Pianificato',
};

const GEN_TIER_TITLES = [
  'Generazione 1 · Genitori',
  'Generazione 2 · Nonni',
  'Generazione 3 · Bisnonni',
  'Generazione 4 · Trisnonni',
];

export const BreederGenealogyModal: React.FC<BreederGenealogyModalProps> = ({ initialTarget, onClose }) => {
  const { content } = useSiteContent();
  const { breeders, pairs } = content.breedersShowcase;
  const { brand } = content;

  const [history, setHistory] = useState<GenealogyModalTarget[]>(() => (initialTarget ? [initialTarget] : []));
  const [zoomPhoto, setZoomPhoto] = useState<{ src: string; title: string; subtitle?: string } | null>(null);

  useEffect(() => {
    setHistory(initialTarget ? [initialTarget] : []);
    setZoomPhoto(null);
  }, [initialTarget]);

  const currentTarget = history.length > 0 ? history[history.length - 1] : null;

  useEffect(() => {
    if (!currentTarget) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomPhoto) {
          setZoomPhoto(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [currentTarget, zoomPhoto, onClose]);

  const pushTarget = (next: GenealogyModalTarget) => {
    setHistory((prev) => {
      const top = prev[prev.length - 1];
      if (
        top &&
        top.kind === next.kind &&
        ((top.kind === 'breeder' && next.kind === 'breeder' && top.breederId === next.breederId) ||
          (top.kind === 'pair' && next.kind === 'pair' && top.pair.id === next.pair.id))
      ) {
        return prev;
      }
      return [...prev, next];
    });
  };

  const popHistory = () => {
    setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  const jumpHistory = (index: number) => {
    setHistory((prev) => prev.slice(0, index + 1));
  };

  const getTargetLabel = (t: GenealogyModalTarget): string => {
    if (t.kind === 'pair') return `${t.pair.code} · ${t.pair.title}`;
    const b = breeders.find((item) => item.id === t.breederId);
    return b ? b.name : 'Esemplare';
  };

  const activeBreeder: BreederSpecimen | undefined = useMemo(() => {
    if (!currentTarget || currentTarget.kind !== 'breeder') return undefined;
    return breeders.find((b) => b.id === currentTarget.breederId);
  }, [currentTarget, breeders]);

  const activePair: BreedingPair | undefined = useMemo(() => {
    if (!currentTarget || currentTarget.kind !== 'pair') return undefined;
    return pairs.find((p) => p.id === currentTarget.pair.id) ?? currentTarget.pair;
  }, [currentTarget, pairs]);

  const treeRoot: GenealogyNode | null = useMemo(() => {
    if (activeBreeder) return buildGenealogyTree(activeBreeder, breeders, 4);
    if (activePair) return buildPairGenealogyTree(activePair, breeders, 4);
    return null;
  }, [activeBreeder, activePair, breeders]);

  const generations = useMemo(() => (treeRoot ? getGenealogyGenerations(treeRoot) : []), [treeRoot]);

  const linkedPairs = useMemo(
    () => (activeBreeder ? getBreederPairs(activeBreeder, pairs) : []),
    [activeBreeder, pairs],
  );

  const offspring = useMemo(
    () => (activeBreeder ? getBreederOffspring(activeBreeder.id, breeders) : []),
    [activeBreeder, breeders],
  );

  if (!currentTarget) return null;

  const renderAncestorNode = (node: GenealogyNode) => {
    const canNavigate = Boolean(node.breederId && breeders.some((b) => b.id === node.breederId));
    const sexMeta = BREEDER_SEX_META[node.sex];
    const statusMeta = node.status ? BREEDER_STATUS_META[node.status] : null;
    const isFemale = node.sex === 'F';
    const isMale = node.sex === 'M';

    return (
      <div
        key={node.key}
        className={`v2-gen-node sex-${node.sex.toLowerCase()} ${canNavigate ? 'is-clickable' : 'is-static'}`}
        onClick={() => {
          if (canNavigate && node.breederId) {
            pushTarget({ kind: 'breeder', breederId: node.breederId });
          }
        }}
        role={canNavigate ? 'button' : undefined}
        tabIndex={canNavigate ? 0 : undefined}
        onKeyDown={(e) => {
          if (canNavigate && node.breederId && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            pushTarget({ kind: 'breeder', breederId: node.breederId });
          }
        }}
      >
        <div className="v2-gen-node-top">
          <span className={`v2-gen-role-pill ${isMale ? 'is-m' : isFemale ? 'is-f' : 'is-u'}`}>
            {sexMeta.symbol} {node.role}
          </span>
          {node.isExternal ? (
            <span className="v2-gen-ext-tag font-mono">Esterno</span>
          ) : (
            statusMeta &&
            node.status !== 'active' && (
              <span className={`v2-gen-status-dot tone-${statusMeta.tone} font-mono`}>
                {statusMeta.shortLabel}
              </span>
            )
          )}
        </div>

        <div className="v2-gen-node-main">
          {node.image ? (
            <img src={node.image} alt={node.name} className="v2-gen-node-thumb" loading="lazy" />
          ) : (
            <div className="v2-gen-node-thumb is-empty">
              <Dna size={15} />
            </div>
          )}
          <div className="v2-gen-node-text">
            <div className="v2-gen-node-name">
              {node.name}
              {node.code && <span className="v2-gen-node-code font-mono">{node.code}</span>}
            </div>
            {node.morph && <div className="v2-gen-node-morph">{node.morph}</div>}
            <div className="v2-gen-node-meta font-mono">
              {[node.year, node.lineage].filter(Boolean).join(' · ') || 'Linea tracciata'}
            </div>
          </div>
        </div>

        {canNavigate && (
          <div className="v2-gen-node-cta">
            <span>Apri scheda &amp; antenati</span>
            <ChevronRight size={13} />
          </div>
        )}
      </div>
    );
  };

  const renderTreeSection = (title: string, subtitle: string) => (
    <section className="v2-gen-tree-section">
      <div className="v2-gen-sec-head">
        <div>
          <div className="v2-gen-sec-eyebrow font-mono">
            <GitBranch size={13} /> ALBERO GENEALOGICO INTERATTIVO
          </div>
          <h4 className="v2-gen-sec-title">{title}</h4>
          <p className="v2-gen-sec-sub">{subtitle}</p>
        </div>
        {generations.length > 0 && (
          <span className="v2-gen-depth-badge font-mono">
            {generations.length} {generations.length === 1 ? 'Generazione' : 'Generazioni'} ·{' '}
            {generations.reduce((s, lvl) => s + lvl.length, 0)} Antenati
          </span>
        )}
      </div>

      {generations.length === 0 ? (
        <div className="v2-gen-empty-tree">
          <Dna size={22} />
          <div>
            <strong>Esemplare Capostipite / Fondatore</strong>
            <p>
              Nessun genitore registrato in archivio per questo esemplare: rappresenta la generazione iniziale della sua
              linea in allevamento.
            </p>
          </div>
        </div>
      ) : (
        <div className="v2-gen-tiers">
          {generations.map((nodes, idx) => (
            <div key={idx} className="v2-gen-tier">
              {idx > 0 && <div className="v2-gen-tier-connector" aria-hidden="true" />}
              <div className="v2-gen-tier-head font-mono">
                <span>{GEN_TIER_TITLES[idx] ?? `Generazione ${idx + 1}`}</span>
                <span>{nodes.length}</span>
              </div>
              <div className={`v2-gen-nodes-grid cols-${Math.min(nodes.length, 4)}`}>
                {nodes.map((n) => renderAncestorNode(n))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div
      className="v2-gen-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={getTargetLabel(currentTarget)}
    >
      <div className="v2-gen-modal" onClick={(e) => e.stopPropagation()}>
        {/* Sticky Top Bar with Breadcrumbs & Close */}
        <header className="v2-gen-modal-topbar">
          <div className="v2-gen-topbar-left">
            {history.length > 1 && (
              <button type="button" className="v2-gen-back-btn" onClick={popHistory}>
                <ArrowLeft size={14} /> Indietro
              </button>
            )}
            <nav className="v2-gen-breadcrumbs" aria-label="Percorso genealogico">
              {history.map((item, idx) => {
                const isLast = idx === history.length - 1;
                return (
                  <React.Fragment key={idx}>
                    {idx > 0 && <ChevronRight size={12} className="v2-gen-crumb-sep" />}
                    <button
                      type="button"
                      disabled={isLast}
                      className={`v2-gen-crumb ${isLast ? 'is-current' : ''}`}
                      onClick={() => jumpHistory(idx)}
                    >
                      {getTargetLabel(item)}
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            className="icon-btn v2-gen-close-btn"
            onClick={onClose}
            aria-label="Chiudi scheda genealogica"
          >
            <X size={18} />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="v2-gen-modal-body">
          {/* MODE A: BREEDER SPECIMEN PROFILE */}
          {activeBreeder && (() => {
            const status = getBreederStatus(activeBreeder);
            const statusMeta = BREEDER_STATUS_META[status];
            const sexMeta = BREEDER_SEX_META[activeBreeder.sex];
            const birthLabel = getBreederBirthLabel(activeBreeder);
            const hasPhoto = Boolean(activeBreeder.image?.trim());

            return (
              <>
                <div className="v2-gen-profile-hero">
                  <div
                    className={`v2-gen-profile-photo ${hasPhoto ? 'has-photo' : 'is-empty'}`}
                    onClick={() =>
                      hasPhoto &&
                      setZoomPhoto({
                        src: activeBreeder.image,
                        title: activeBreeder.name,
                        subtitle: `${activeBreeder.scientificName} · ${activeBreeder.morph}`,
                      })
                    }
                    role={hasPhoto ? 'button' : undefined}
                    tabIndex={hasPhoto ? 0 : undefined}
                  >
                    {hasPhoto ? (
                      <>
                        <img src={activeBreeder.image} alt={activeBreeder.name} />
                        <span className="v2-ped-zoom-hint" aria-hidden="true">
                          <Maximize2 size={13} />
                        </span>
                      </>
                    ) : (
                      <div className="v2-gen-photo-placeholder">
                        <Camera size={24} />
                        <span>Foto in aggiornamento</span>
                      </div>
                    )}
                  </div>

                  <div className="v2-gen-profile-info">
                    <div className="v2-gen-badge-row">
                      <span className="v2-pair-code font-mono">{activeBreeder.code}</span>
                      <span className={`v2-gen-role-pill is-${activeBreeder.sex.toLowerCase()}`}>
                        {sexMeta.symbol} {sexMeta.label}
                      </span>
                      <span className={`v2-gen-status-pill tone-${statusMeta.tone}`}>
                        {statusMeta.label}
                      </span>
                    </div>

                    <h3 className="v2-gen-profile-name">{activeBreeder.name}</h3>
                    <div className="v2-gen-profile-sci">{activeBreeder.scientificName}</div>

                    <div className="v2-gen-morph-banner">
                      <Sparkles size={14} color="var(--gold)" style={{ flexShrink: 0 }} />
                      <span>{activeBreeder.morph}</span>
                    </div>

                    <div className="v2-gen-spec-grid">
                      {birthLabel && (
                        <div className="v2-gen-spec-item">
                          <Calendar size={13} />
                          <div>
                            <span className="v2-gen-spec-lbl">Nascita / Anno</span>
                            <strong>{birthLabel}</strong>
                          </div>
                        </div>
                      )}
                      {activeBreeder.weight && (
                        <div className="v2-gen-spec-item">
                          <Scale size={13} />
                          <div>
                            <span className="v2-gen-spec-lbl">Peso</span>
                            <strong>{activeBreeder.weight}</strong>
                          </div>
                        </div>
                      )}
                      {activeBreeder.lineage && (
                        <div className="v2-gen-spec-item is-wide">
                          <Dna size={13} />
                          <div>
                            <span className="v2-gen-spec-lbl">Linea Genetica / Provenienza</span>
                            <strong>{activeBreeder.lineage}</strong>
                          </div>
                        </div>
                      )}
                    </div>

                    {activeBreeder.notes && <p className="v2-gen-profile-notes">{activeBreeder.notes}</p>}
                  </div>
                </div>

                {renderTreeSection(
                  `Genealogia di ${activeBreeder.name}`,
                  'Clicca su qualsiasi antenato registrato nel database per esplorare la sua scheda e risalire l’intero albero genealogico.',
                )}

                {/* Linked Breeding Pairs */}
                {linkedPairs.length > 0 && (
                  <section className="v2-gen-rel-section">
                    <div className="v2-gen-sec-eyebrow font-mono">
                      <HeartHandshake size={13} /> COPPIE &amp; PROGETTI DI ALLEVAMENTO ({linkedPairs.length})
                    </div>
                    <div className="v2-gen-rel-grid">
                      {linkedPairs.map((pair) => {
                        const rSire = resolveParentSlot(pair.sire, breeders);
                        const rDame = resolveParentSlot(pair.dame, breeders);
                        return (
                          <button
                            key={pair.id}
                            type="button"
                            className="v2-gen-rel-card"
                            onClick={() => pushTarget({ kind: 'pair', pair })}
                          >
                            <div className="v2-gen-rel-top">
                              <span className="v2-pair-code font-mono">{pair.code}</span>
                              <span className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                                Stagione {pair.year} · {PAIR_STATUS_LABELS[pair.status] || pair.status}
                              </span>
                            </div>
                            <div className="v2-gen-rel-title">{pair.title}</div>
                            <div className="v2-gen-rel-sub">
                              ♂ {rSire.name} × ♀ {rDame.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Direct Offspring in DB */}
                {offspring.length > 0 && (
                  <section className="v2-gen-rel-section">
                    <div className="v2-gen-sec-eyebrow font-mono">
                      <Users size={13} /> DISCENDENZA REGISTRATA IN ARCHIVIO ({offspring.length})
                    </div>
                    <div className="v2-gen-rel-grid">
                      {offspring.map((child) => (
                        <button
                          key={child.id}
                          type="button"
                          className="v2-gen-rel-card is-child"
                          onClick={() => pushTarget({ kind: 'breeder', breederId: child.id })}
                        >
                          {child.image ? (
                            <img src={child.image} alt={child.name} className="v2-gen-node-thumb" loading="lazy" />
                          ) : (
                            <span className="v2-gen-node-thumb is-empty">
                              <Dna size={14} />
                            </span>
                          )}
                          <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                            <div className="v2-gen-rel-title">
                              {BREEDER_SEX_META[child.sex].symbol} {child.name}{' '}
                              <span className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                                {child.code}
                              </span>
                            </div>
                            <div className="v2-gen-rel-sub">
                              {child.morph}
                              {getBreederBirthLabel(child) ? ` · ${getBreederBirthLabel(child)}` : ''}
                            </div>
                          </div>
                          <ChevronRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </>
            );
          })()}

          {/* MODE B: BREEDING PAIR FULL GENEALOGY */}
          {activePair && (() => {
            const rSire = resolveParentSlot(activePair.sire, breeders);
            const rDame = resolveParentSlot(activePair.dame, breeders);
            const waMsg = encodeURIComponent(
              `Ciao Alessandro! Vorrei informazioni o entrare in lista d'attesa per la coppia ${activePair.code}: ${activePair.title} (${activePair.scientificName}).`,
            );

            return (
              <>
                <div className="v2-gen-pair-banner">
                  <div>
                    <div className="v2-gen-badge-row">
                      <span className="v2-pair-code font-mono">{activePair.code}</span>
                      <span className="v2-pair-year font-mono">STAGIONE {activePair.year}</span>
                      <span className="v2-gen-status-pill tone-emerald">
                        {PAIR_STATUS_LABELS[activePair.status] || activePair.status}
                      </span>
                    </div>
                    <h3 className="v2-gen-profile-name" style={{ marginTop: '8px' }}>
                      {activePair.title}
                    </h3>
                    <div className="v2-gen-profile-sci">{activePair.scientificName}</div>
                    <div className="v2-gen-morph-banner" style={{ marginTop: '10px' }}>
                      <Sparkles size={14} color="var(--gold)" style={{ flexShrink: 0 }} />
                      <span>{activePair.goal}</span>
                    </div>
                    {activePair.notes && <p className="v2-gen-profile-notes">{activePair.notes}</p>}
                  </div>

                  <a
                    href={`https://wa.me/${brand.whatsappDigits}?text=${waMsg}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-sm v2-btn-rounded"
                    style={{ alignSelf: 'flex-start', flexShrink: 0 }}
                  >
                    <MessageCircle size={14} /> Lista Attesa WhatsApp
                  </a>
                </div>

                {/* Quick Pair Notes if any */}
                {(rSire.notes || rDame.notes) && (
                  <div className="v2-gen-pair-slot-notes">
                    {rSire.notes && (
                      <div>
                        <strong style={{ color: '#93c5fd' }}>Nota ♂ {rSire.name}:</strong> {rSire.notes}
                      </div>
                    )}
                    {rDame.notes && (
                      <div>
                        <strong style={{ color: '#f9a8d4' }}>Nota ♀ {rDame.name}:</strong> {rDame.notes}
                      </div>
                    )}
                  </div>
                )}

                {renderTreeSection(
                  'Albero Genealogico della Coppia (Generazioni Proiettate)',
                  'Clicca su Padre, Madre o qualsiasi antenato collegato per aprire la scheda completa e seguire la linea di sangue.',
                )}
              </>
            );
          })()}
        </div>
      </div>

      {/* Photo Zoom Lightbox inside Modal */}
      {zoomPhoto && (
        <div
          className="v2-lightbox-backdrop"
          style={{ zIndex: 280 }}
          onClick={(e) => {
            e.stopPropagation();
            setZoomPhoto(null);
          }}
        >
          <div className="v2-lightbox-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="icon-btn v2-lightbox-close"
              onClick={() => setZoomPhoto(null)}
              aria-label="Chiudi zoom foto"
            >
              <X size={18} />
            </button>
            <img src={zoomPhoto.src} alt={zoomPhoto.title} className="v2-lightbox-img" />
            <div className="v2-lightbox-caption">
              <h4 style={{ margin: '0 0 2px', fontSize: '1.1rem' }}>{zoomPhoto.title}</h4>
              {zoomPhoto.subtitle && (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>{zoomPhoto.subtitle}</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
