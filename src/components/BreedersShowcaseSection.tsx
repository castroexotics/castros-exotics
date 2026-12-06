import React, { useMemo, useState } from 'react';
import {
  Camera,
  ChevronRight,
  Dna,
  GitBranch,
  HeartHandshake,
  ImagePlus,
  Maximize2,
  MessageCircle,
  Search,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { BreederSex, BreederStatus, PairingStatus } from '../data/catalog';
import { useSiteContent } from '../context/SiteContentContext';
import {
  BREEDER_SEX_META,
  BREEDER_STATUS_META,
  getBreederBirthLabel,
  getBreederStatus,
  getGenealogyStats,
  resolveParentSlot,
} from '../utils/genealogy';
import { EditableText } from './EditableHelpers';
import { ProgressiveImage } from './ProgressiveImage';
import { BreederGenealogyModal, type GenealogyModalTarget } from './BreederGenealogyModal';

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
  const breeders = breedersShowcase.breeders;
  const pairs = breedersShowcase.pairs;

  const [activeTab, setActiveTab] = useState<'pairs' | 'breeders' | 'genealogy'>('pairs');
  const [pairSeasonFilter, setPairSeasonFilter] = useState<string>('all');
  const [sexFilter, setSexFilter] = useState<'all' | BreederSex>('all');
  const [speciesFilter, setSpeciesFilter] = useState<string>('all');
  const [showArchivedBreeders, setShowArchivedBreeders] = useState(false);

  // Filters for Alberi Genealogici tab
  const [genSearch, setGenSearch] = useState('');
  const [genSpecies, setGenSpecies] = useState('all');
  const [genStatus, setGenStatus] = useState<'all' | BreederStatus>('all');

  const [lightbox, setLightbox] = useState<LightboxPhoto | null>(null);
  const [modalTarget, setModalTarget] = useState<GenealogyModalTarget | null>(null);

  const pairSeasons = useMemo(() => {
    const set = new Set<number>();
    pairs.forEach((p) => {
      if (p.year) set.add(p.year);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [pairs]);

  const filteredPairs = useMemo(
    () =>
      pairs
        .map((pair, idx) => ({ pair, idx }))
        .filter(({ pair }) => pairSeasonFilter === 'all' || String(pair.year) === pairSeasonFilter),
    [pairs, pairSeasonFilter],
  );

  const speciesOptions = useMemo(() => {
    const set = new Set<string>();
    breeders.forEach((b) => {
      if (b.scientificName?.trim()) set.add(b.scientificName.trim());
    });
    return Array.from(set).sort();
  }, [breeders]);

  const archivedCount = useMemo(
    () => breeders.filter((b) => getBreederStatus(b) !== 'active').length,
    [breeders],
  );

  const visibleBreedersBase = useMemo(() => {
    const actives = breeders.filter((b) => getBreederStatus(b) === 'active');
    if (showArchivedBreeders || actives.length === 0) return breeders;
    return actives;
  }, [breeders, showArchivedBreeders]);

  const filteredBreeders = useMemo(() => {
    return visibleBreedersBase.filter((b) => {
      if (sexFilter !== 'all' && b.sex !== sexFilter) return false;
      if (speciesFilter !== 'all' && b.scientificName.trim() !== speciesFilter) return false;
      return true;
    });
  }, [visibleBreedersBase, sexFilter, speciesFilter]);

  const maleCount = useMemo(() => visibleBreedersBase.filter((b) => b.sex === 'M').length, [visibleBreedersBase]);
  const femaleCount = useMemo(() => visibleBreedersBase.filter((b) => b.sex === 'F').length, [visibleBreedersBase]);
  const unknownSexCount = useMemo(() => visibleBreedersBase.filter((b) => b.sex === 'U').length, [visibleBreedersBase]);

  const breederById = useMemo(() => {
    const map = new Map<string, (typeof breeders)[number]>();
    breeders.forEach((b) => map.set(b.id, b));
    return map;
  }, [breeders]);

  const filteredGenealogyList = useMemo(() => {
    const q = genSearch.trim().toLowerCase();
    return breeders.filter((b) => {
      if (genSpecies !== 'all' && b.scientificName.trim() !== genSpecies) return false;
      if (genStatus !== 'all' && getBreederStatus(b) !== genStatus) return false;
      if (q) {
        const sireName = (b.sireId ? breederById.get(b.sireId)?.name : b.sireManual?.name) ?? '';
        const dameName = (b.dameId ? breederById.get(b.dameId)?.name : b.dameManual?.name) ?? '';
        const hay = [
          b.code,
          b.name,
          b.scientificName,
          b.morph,
          b.lineage,
          b.year,
          b.birthDate ?? '',
          sireName,
          dameName,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [breeders, breederById, genSearch, genSpecies, genStatus]);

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
            <div className="v2-seg-tabs" role="tablist" aria-label="Vista riproduttori e genealogie">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'pairs'}
                className={`v2-seg-btn ${activeTab === 'pairs' ? 'active' : ''}`}
                onClick={() => setActiveTab('pairs')}
              >
                <HeartHandshake size={14} />
                <span>Coppie {breedersShowcase.currentYear}</span>
                <span className="v2-seg-count">{pairs.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'breeders'}
                className={`v2-seg-btn ${activeTab === 'breeders' ? 'active' : ''}`}
                onClick={() => setActiveTab('breeders')}
              >
                <Dna size={14} />
                <span>Riproduttori</span>
                <span className="v2-seg-count">{visibleBreedersBase.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'genealogy'}
                className={`v2-seg-btn ${activeTab === 'genealogy' ? 'active' : ''}`}
                onClick={() => setActiveTab('genealogy')}
              >
                <GitBranch size={14} />
                <span>Alberi Genealogici</span>
                <span className="v2-seg-count">{breeders.length}</span>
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

        {/* ==================== TAB 1: COPPIE ==================== */}
        {activeTab === 'pairs' && (
          <>
            {pairSeasons.length > 1 && (
              <div className="v2-subfilter-row">
                <button
                  type="button"
                  className={`v2-subfilter-pill ${pairSeasonFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setPairSeasonFilter('all')}
                >
                  Tutte le stagioni ({pairs.length})
                </button>
                {pairSeasons.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    className={`v2-subfilter-pill ${pairSeasonFilter === String(yr) ? 'active' : ''}`}
                    onClick={() => setPairSeasonFilter(String(yr))}
                  >
                    Stagione {yr} ({pairs.filter((p) => p.year === yr).length})
                  </button>
                ))}
              </div>
            )}

            <div className="v2-pairs-grid">
              {filteredPairs.map(({ pair, idx }) => {
                const statusMeta = STATUS_META[pair.status] ?? STATUS_META.planned;
                const resolvedSire = resolveParentSlot(pair.sire, breeders);
                const resolvedDame = resolveParentSlot(pair.dame, breeders);
                const sireHasImg = Boolean(resolvedSire.image?.trim());
                const dameHasImg = Boolean(resolvedDame.image?.trim());
                const sireBreederIdx = resolvedSire.breeder
                  ? breeders.findIndex((b) => b.id === resolvedSire.breeder!.id)
                  : -1;
                const dameBreederIdx = resolvedDame.breeder
                  ? breeders.findIndex((b) => b.id === resolvedDame.breeder!.id)
                  : -1;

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

                    {/* Dual Portrait Stage: Sire × Dame (Live synced with Breeder DB!) */}
                    <div className="v2-pair-stage">
                      {/* Sire (Male) */}
                      <div className="v2-pair-parent">
                        <div
                          className={`v2-photo-frame ${sireHasImg ? 'has-photo' : 'is-placeholder'}`}
                          onClick={() => {
                            if (resolvedSire.breeder) {
                              setModalTarget({ kind: 'breeder', breederId: resolvedSire.breeder.id });
                            } else if (sireHasImg) {
                              setLightbox({
                                image: resolvedSire.image,
                                title: resolvedSire.name,
                                subtitle: `${resolvedSire.morph} · ${resolvedSire.lineage}`,
                                badge: `♂ Maschio · ${pair.code}`,
                                notes: `${pair.title} (${pair.scientificName})`,
                              });
                            } else if (isDev) {
                              openPhotoUpload(
                                `breedersShowcase.pairs.${idx}.sire.image`,
                                `Foto Maschio ${pair.code}: ${resolvedSire.name}`,
                                resolvedSire.image,
                              );
                            }
                          }}
                          role={resolvedSire.breeder || sireHasImg || isDev ? 'button' : undefined}
                          tabIndex={resolvedSire.breeder || sireHasImg || isDev ? 0 : undefined}
                        >
                          {sireHasImg ? (
                            <>
                              <ProgressiveImage src={resolvedSire.image} alt={`${resolvedSire.name} (Maschio)`} />
                              <span className="v2-ped-zoom-hint" aria-hidden="true">
                                {resolvedSire.breeder ? <GitBranch size={12} /> : <Maximize2 size={12} />}
                              </span>
                            </>
                          ) : (
                            <div className="v2-upload-template-slot male">
                              <div className="v2-slot-icon-ring">
                                <Camera size={20} strokeWidth={1.6} />
                              </div>
                              <span className="v2-slot-title">Foto Maschio ♂</span>
                              <span className="v2-slot-sub">
                                {resolvedSire.breeder
                                  ? 'Clicca per scheda & genealogia'
                                  : isDev
                                    ? 'Clicca per caricare foto'
                                    : 'Foto riproduttore in arrivo'}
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
                                const targetPath =
                                  sireBreederIdx >= 0
                                    ? `breedersShowcase.breeders.${sireBreederIdx}.image`
                                    : `breedersShowcase.pairs.${idx}.sire.image`;
                                openPhotoUpload(
                                  targetPath,
                                  `Foto Maschio ${pair.code}: ${resolvedSire.name}`,
                                  resolvedSire.image,
                                );
                              }}
                            >
                              <ImagePlus size={12} /> {sireHasImg ? 'Cambia' : 'Carica Foto'}
                            </button>
                          )}
                        </div>
                        <div
                          className={`v2-parent-caption ${resolvedSire.breeder ? 'is-clickable' : ''}`}
                          onClick={() =>
                            resolvedSire.breeder &&
                            setModalTarget({ kind: 'breeder', breederId: resolvedSire.breeder.id })
                          }
                        >
                          <div className="v2-parent-name">
                            {resolvedSire.name}
                            {resolvedSire.breeder && <ChevronRight size={13} className="v2-parent-chevron" />}
                          </div>
                          <div className="v2-parent-morph">{resolvedSire.morph}</div>
                          <div className="v2-parent-lineage font-mono">
                            {[resolvedSire.year, resolvedSire.weight, resolvedSire.lineage].filter(Boolean).join(' · ')}
                          </div>
                          {resolvedSire.notes && <div className="v2-parent-slot-note">{resolvedSire.notes}</div>}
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
                            if (resolvedDame.breeder) {
                              setModalTarget({ kind: 'breeder', breederId: resolvedDame.breeder.id });
                            } else if (dameHasImg) {
                              setLightbox({
                                image: resolvedDame.image,
                                title: resolvedDame.name,
                                subtitle: `${resolvedDame.morph} · ${resolvedDame.lineage}`,
                                badge: `♀ Femmina · ${pair.code}`,
                                notes: `${pair.title} (${pair.scientificName})`,
                              });
                            } else if (isDev) {
                              openPhotoUpload(
                                `breedersShowcase.pairs.${idx}.dame.image`,
                                `Foto Femmina ${pair.code}: ${resolvedDame.name}`,
                                resolvedDame.image,
                              );
                            }
                          }}
                          role={resolvedDame.breeder || dameHasImg || isDev ? 'button' : undefined}
                          tabIndex={resolvedDame.breeder || dameHasImg || isDev ? 0 : undefined}
                        >
                          {dameHasImg ? (
                            <>
                              <ProgressiveImage src={resolvedDame.image} alt={`${resolvedDame.name} (Femmina)`} />
                              <span className="v2-ped-zoom-hint" aria-hidden="true">
                                {resolvedDame.breeder ? <GitBranch size={12} /> : <Maximize2 size={12} />}
                              </span>
                            </>
                          ) : (
                            <div className="v2-upload-template-slot female">
                              <div className="v2-slot-icon-ring">
                                <Camera size={20} strokeWidth={1.6} />
                              </div>
                              <span className="v2-slot-title">Foto Femmina ♀</span>
                              <span className="v2-slot-sub">
                                {resolvedDame.breeder
                                  ? 'Clicca per scheda & genealogia'
                                  : isDev
                                    ? 'Clicca per caricare foto'
                                    : 'Foto riproduttrice in arrivo'}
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
                                const targetPath =
                                  dameBreederIdx >= 0
                                    ? `breedersShowcase.breeders.${dameBreederIdx}.image`
                                    : `breedersShowcase.pairs.${idx}.dame.image`;
                                openPhotoUpload(
                                  targetPath,
                                  `Foto Femmina ${pair.code}: ${resolvedDame.name}`,
                                  resolvedDame.image,
                                );
                              }}
                            >
                              <ImagePlus size={12} /> {dameHasImg ? 'Cambia' : 'Carica Foto'}
                            </button>
                          )}
                        </div>
                        <div
                          className={`v2-parent-caption ${resolvedDame.breeder ? 'is-clickable' : ''}`}
                          onClick={() =>
                            resolvedDame.breeder &&
                            setModalTarget({ kind: 'breeder', breederId: resolvedDame.breeder.id })
                          }
                        >
                          <div className="v2-parent-name">
                            {resolvedDame.name}
                            {resolvedDame.breeder && <ChevronRight size={13} className="v2-parent-chevron" />}
                          </div>
                          <div className="v2-parent-morph">{resolvedDame.morph}</div>
                          <div className="v2-parent-lineage font-mono">
                            {[resolvedDame.year, resolvedDame.weight, resolvedDame.lineage].filter(Boolean).join(' · ')}
                          </div>
                          {resolvedDame.notes && <div className="v2-parent-slot-note">{resolvedDame.notes}</div>}
                        </div>
                      </div>
                    </div>

                    {/* Goal, Genealogy Button & Waitlist Footer */}
                    <div className="v2-pair-footer">
                      <div className="v2-pair-goal">
                        <Sparkles size={13} color="var(--gold)" style={{ flexShrink: 0, marginTop: '2px' }} />
                        <div>
                          <div className="v2-pair-goal-text">{pair.goal}</div>
                          {pair.notes && <div className="v2-pair-notes">{pair.notes}</div>}
                        </div>
                      </div>
                      <div className="v2-pair-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm v2-btn-rounded v2-pair-gen-btn"
                          onClick={() => setModalTarget({ kind: 'pair', pair })}
                        >
                          <GitBranch size={13} /> Genealogia
                        </button>
                        <a
                          href={`https://wa.me/${brand.whatsappDigits}?text=${waMsg}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline btn-sm v2-btn-rounded v2-pair-cta"
                        >
                          <MessageCircle size={13} /> Lista Attesa
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {/* ==================== TAB 2: INDIVIDUAL BREEDING ADULTS ==================== */}
        {activeTab === 'breeders' && (
          <>
            <div className="v2-subfilter-row">
              <button
                type="button"
                className={`v2-subfilter-pill ${sexFilter === 'all' ? 'active' : ''}`}
                onClick={() => setSexFilter('all')}
              >
                Tutti ({visibleBreedersBase.length})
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
              {unknownSexCount > 0 && (
                <button
                  type="button"
                  className={`v2-subfilter-pill ${sexFilter === 'U' ? 'active' : ''}`}
                  onClick={() => setSexFilter('U')}
                >
                  ? Indet. ({unknownSexCount})
                </button>
              )}

              {speciesOptions.length > 1 && (
                <select
                  className="field-select v2-inline-filter-select"
                  value={speciesFilter}
                  onChange={(e) => setSpeciesFilter(e.target.value)}
                  aria-label="Filtra per specie"
                >
                  <option value="all">Tutte le specie</option>
                  {speciesOptions.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              )}

              {archivedCount > 0 && (
                <label className="v2-archive-toggle">
                  <input
                    type="checkbox"
                    checked={showArchivedBreeders}
                    onChange={(e) => setShowArchivedBreeders(e.target.checked)}
                  />
                  <span>Includi ceduti / archivio ({archivedCount})</span>
                </label>
              )}
            </div>

            <div className="v2-breeders-grid">
              {filteredBreeders.map((breeder) => {
                const realIdx = breeders.findIndex((b) => b.id === breeder.id);
                const hasImg = Boolean(breeder.image?.trim());
                const status = getBreederStatus(breeder);
                const statusMeta = BREEDER_STATUS_META[status];
                const sexMeta = BREEDER_SEX_META[breeder.sex];
                const birthLabel = getBreederBirthLabel(breeder);
                const stats = getGenealogyStats(breeder, breeders);

                return (
                  <article
                    key={breeder.id}
                    className={`v2-breeder-card is-interactive ${breeder.featured ? 'is-featured' : ''}`}
                    onClick={() => setModalTarget({ kind: 'breeder', breederId: breeder.id })}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setModalTarget({ kind: 'breeder', breederId: breeder.id });
                      }
                    }}
                  >
                    <div className={`v2-photo-frame v2-breeder-media ${hasImg ? 'has-photo' : 'is-placeholder'}`}>
                      {hasImg ? (
                        <>
                          <ProgressiveImage src={breeder.image} alt={breeder.name} />
                          <span className="v2-ped-zoom-hint" aria-hidden="true">
                            <GitBranch size={12} />
                          </span>
                        </>
                      ) : (
                        <div className={`v2-upload-template-slot ${breeder.sex === 'F' ? 'female' : 'male'}`}>
                          <div className="v2-slot-icon-ring">
                            <Camera size={22} strokeWidth={1.6} />
                          </div>
                          <span className="v2-slot-title">Foto Riproduttore {sexMeta.symbol}</span>
                          <span className="v2-slot-sub">Clicca per aprire scheda e genealogia</span>
                        </div>
                      )}

                      <span className={`v2-ped-sex-pill is-${breeder.sex.toLowerCase()}`}>
                        {sexMeta.short}
                        {birthLabel ? ` · ${birthLabel}` : ''}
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
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {status !== 'active' && (
                            <span className={`v2-gen-status-pill tone-${statusMeta.tone} is-xs`}>
                              {statusMeta.shortLabel}
                            </span>
                          )}
                          {breeder.weight && <span className="font-mono v2-breeder-weight">{breeder.weight}</span>}
                        </div>
                      </div>
                      <h3 className="v2-breeder-name">{breeder.name}</h3>
                      <div className="v2-breeder-sci">{breeder.scientificName}</div>
                      <div className="v2-breeder-lineage font-mono">{breeder.lineage}</div>
                      {breeder.notes && <p className="v2-breeder-notes">{breeder.notes}</p>}

                      <div className="v2-breeder-card-foot">
                        <span className="v2-breeder-gen-chip font-mono">
                          <GitBranch size={12} />
                          {stats.generations > 0
                            ? `${stats.generations} Gen · ${stats.ancestorCount} antenati`
                            : 'Capostipite'}
                        </span>
                        <span className="v2-breeder-open-cue">
                          Scheda &amp; Albero <ChevronRight size={13} />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {/* ==================== TAB 3: ALBERI GENEALOGICI (PUBLIC DIRECTORY) ==================== */}
        {activeTab === 'genealogy' && (
          <div className="v2-genealogy-directory">
            <div className="v2-gen-dir-toolbar">
              <div className="search-input-wrap v2-gen-dir-search">
                <Search size={15} />
                <input
                  type="search"
                  className="field-input"
                  placeholder="Cerca esemplare, codice, morph, specie o genitore..."
                  value={genSearch}
                  onChange={(e) => setGenSearch(e.target.value)}
                />
              </div>

              <div className="v2-gen-dir-filters">
                {speciesOptions.length > 1 && (
                  <select
                    className="field-select v2-inline-filter-select"
                    value={genSpecies}
                    onChange={(e) => setGenSpecies(e.target.value)}
                    aria-label="Filtra alberi per specie"
                  >
                    <option value="all">Tutte le specie</option>
                    {speciesOptions.map((sp) => (
                      <option key={sp} value={sp}>
                        {sp}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  className="field-select v2-inline-filter-select"
                  value={genStatus}
                  onChange={(e) => setGenStatus(e.target.value as 'all' | BreederStatus)}
                  aria-label="Filtra alberi per stato"
                >
                  <option value="all">Tutti gli stati ({breeders.length})</option>
                  <option value="active">Attivi in allevamento</option>
                  <option value="sold">Ceduti</option>
                  <option value="archive">Archivio genealogico</option>
                </select>
              </div>
            </div>

            {filteredGenealogyList.length === 0 ? (
              <div className="v2-gen-dir-empty">
                <GitBranch size={24} />
                <div>Nessun esemplare trovato nell&apos;archivio genealogico con questi filtri.</div>
              </div>
            ) : (
              <div className="v2-gen-dir-table" role="list" aria-label="Archivio alberi genealogici">
                {filteredGenealogyList.map((breeder) => {
                  const status = getBreederStatus(breeder);
                  const statusMeta = BREEDER_STATUS_META[status];
                  const sexMeta = BREEDER_SEX_META[breeder.sex];
                  const birthLabel = getBreederBirthLabel(breeder);
                  const stats = getGenealogyStats(breeder, breeders);
                  const sireName = breeder.sireId
                    ? breederById.get(breeder.sireId)?.name
                    : breeder.sireManual?.name;
                  const dameName = breeder.dameId
                    ? breederById.get(breeder.dameId)?.name
                    : breeder.dameManual?.name;

                  return (
                    <button
                      key={breeder.id}
                      type="button"
                      role="listitem"
                      className="v2-gen-dir-row"
                      onClick={() => setModalTarget({ kind: 'breeder', breederId: breeder.id })}
                    >
                      <div className="v2-gen-dir-subject">
                        {breeder.image ? (
                          <img
                            src={breeder.image}
                            alt={breeder.name}
                            className="v2-gen-dir-thumb"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <span className="v2-gen-dir-thumb is-empty">
                            <Dna size={17} />
                          </span>
                        )}

                        <div className="v2-gen-dir-main">
                          <div className="v2-gen-dir-top">
                            <span className="v2-pair-code font-mono">{breeder.code}</span>
                            <span className={`v2-gen-role-pill is-${breeder.sex.toLowerCase()} is-xs`}>
                              {sexMeta.symbol} {sexMeta.label}
                            </span>
                            <span className={`v2-gen-status-pill tone-${statusMeta.tone} is-xs`}>
                              {statusMeta.shortLabel}
                            </span>
                          </div>
                          <div className="v2-gen-dir-name">{breeder.name}</div>
                          <div className="v2-gen-dir-sub">
                            <span>{breeder.morph}</span>
                            <span>•</span>
                            <span style={{ fontStyle: 'italic' }}>{breeder.scientificName}</span>
                            {birthLabel && (
                              <>
                                <span>•</span>
                                <span className="font-mono">{birthLabel}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="v2-gen-dir-parents">
                        <span className="v2-gen-dir-parent-chip is-m">
                          ♂ {sireName || 'Non registrato'}
                        </span>
                        <span className="v2-gen-dir-cross">×</span>
                        <span className="v2-gen-dir-parent-chip is-f">
                          ♀ {dameName || 'Non registrata'}
                        </span>
                      </div>

                      <div className="v2-gen-dir-action">
                        <span className="v2-breeder-gen-chip font-mono">
                          <GitBranch size={12} />
                          {stats.generations > 0 ? `${stats.generations} Gen · ${stats.ancestorCount}` : 'Capostipite'}
                        </span>
                        <span className="v2-gen-dir-open">
                          Esplora Albero <ChevronRight size={14} />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Expandable Breeder & Interactive Multi-Generation Genealogy Modal */}
      <BreederGenealogyModal initialTarget={modalTarget} onClose={() => setModalTarget(null)} />

      {/* Photo Lightbox Overlay (for unlinked pair images) */}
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
