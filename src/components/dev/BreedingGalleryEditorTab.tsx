import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  Dna,
  ExternalLink,
  GitBranch,
  HeartHandshake,
  ImagePlus,
  Link2,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  Unlink,
} from 'lucide-react';
import type {
  BreederSex,
  BreederSpecimen,
  BreederStatus,
  BreedingPair,
  GalleryCategoryId,
  GalleryPhoto,
  ManualParentRef,
  PairingStatus,
} from '../../data/catalog';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  BREEDER_SEX_META,
  BREEDER_STATUS_META,
  buildGenealogyTree,
  buildPairGenealogyTree,
  getBreederBirthLabel,
  getBreederOffspring,
  getBreederPairs,
  getBreederStatus,
  getEligibleParents,
  getGenealogyGenerations,
  getGenealogyStats,
  importUnlinkedPairParentsToDb,
  resolveParentSlot,
  type GenealogyNode,
} from '../../utils/genealogy';
import { BreederSearchSelect } from './BreederSearchSelect';

const STATUS_LABELS: Record<PairingStatus, string> = {
  pairing: 'In Accoppiamento',
  incubating: 'In Incubazione',
  expected: 'Schiuse Attese',
  planned: 'Pianificato',
};

const GALLERY_CAT_LABELS: Record<GalleryCategoryId, string> = {
  allevamento: 'Allevamento',
  fiere: 'Fiere & Stand',
  terrari: 'Terrari',
};

const GEN_LABELS = ['Gen. 1 · Genitori', 'Gen. 2 · Nonni', 'Gen. 3 · Bisnonni', 'Gen. 4 · Antenati'];

const MiniGenealogyPreview: React.FC<{
  root: GenealogyNode;
  title?: string;
  onJumpToBreeder?: (breederId: string) => void;
}> = ({ root, title = 'Anteprima Albero Genealogico Live', onJumpToBreeder }) => {
  const levels = useMemo(() => getGenealogyGenerations(root), [root]);

  if (levels.length === 0) {
    return (
      <div className="dev-mini-tree is-empty">
        <div className="dev-mini-tree-head">
          <GitBranch size={13} />
          <span>{title}</span>
        </div>
        <p className="dev-hint" style={{ margin: 0 }}>
          Collega Padre e/o Madre qui sopra per generare automaticamente l&apos;albero genealogico multi-generazione.
        </p>
      </div>
    );
  }

  return (
    <div className="dev-mini-tree">
      <div className="dev-mini-tree-head">
        <GitBranch size={13} />
        <span>{title}</span>
        <span className="dev-mini-tree-count font-mono">
          {levels.length} {levels.length === 1 ? 'gen.' : 'gen.'} ·{' '}
          {levels.reduce((acc, lvl) => acc + lvl.length, 0)} antenati
        </span>
      </div>
      <div className="dev-mini-tree-levels">
        {levels.map((nodes, idx) => (
          <div key={idx} className="dev-mini-tree-level">
            <div className="dev-mini-tree-level-lbl font-mono">{GEN_LABELS[idx] ?? `Gen. ${idx + 1}`}</div>
            <div className="dev-mini-tree-nodes">
              {nodes.map((n) => (
                <button
                  key={n.key}
                  type="button"
                  disabled={!n.breederId || !onJumpToBreeder}
                  onClick={() => n.breederId && onJumpToBreeder?.(n.breederId)}
                  className={`dev-mini-tree-node sex-${n.sex} ${n.isExternal ? 'is-ext' : 'is-linked'}`}
                  title={n.breederId ? `Apri scheda di ${n.name}` : `${n.name} (genitore esterno)`}
                >
                  <span className="dev-mini-tree-role">{n.role}</span>
                  <span className="dev-mini-tree-name">
                    {BREEDER_SEX_META[n.sex].symbol} {n.name}
                  </span>
                  {n.morph && <span className="dev-mini-tree-morph">{n.morph}</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const BreedingGalleryEditorTab: React.FC = () => {
  const { content, setByPath, updateContent, openImagePicker } = useSiteContent();
  const [subTab, setSubTab] = useState<'breeders' | 'pairs' | 'gallery'>('breeders');
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [seasonSettingsOpen, setSeasonSettingsOpen] = useState(false);
  const [importBanner, setImportBanner] = useState<string | null>(null);

  // Filters for Breeder Database
  const [breederSearch, setBreederSearch] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState<string>('all');
  const [sexFilter, setSexFilter] = useState<'all' | BreederSex>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | BreederStatus>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');

  // Filter for Pairs by Season
  const [pairYearFilter, setPairYearFilter] = useState<string>('all');

  const { breedersShowcase, gallerySection } = content;
  const breeders = breedersShowcase.breeders;
  const pairs = breedersShowcase.pairs;

  const toggleItem = (id: string) => setOpenItemId((prev) => (prev === id ? null : id));

  const jumpToBreeder = (breederId: string) => {
    setSubTab('breeders');
    setBreederSearch('');
    setSpeciesFilter('all');
    setSexFilter('all');
    setStatusFilter('all');
    setYearFilter('all');
    setOpenItemId(breederId);
  };

  // Count how many pair parents are not yet linked to a DB breeder
  const unlinkedSlotsCount = useMemo(() => {
    const idSet = new Set(breeders.map((b) => b.id));
    let count = 0;
    for (const p of pairs) {
      if (p.sire.name?.trim() && (!p.sire.breederId || !idSet.has(p.sire.breederId))) count += 1;
      if (p.dame.name?.trim() && (!p.dame.breederId || !idSet.has(p.dame.breederId))) count += 1;
    }
    return count;
  }, [breeders, pairs]);

  const handleImportFromPairs = () => {
    const result = importUnlinkedPairParentsToDb(breeders, pairs);
    updateContent((site) => ({
      ...site,
      breedersShowcase: {
        ...site.breedersShowcase,
        breeders: result.breeders,
        pairs: result.pairs,
      },
    }));
    setImportBanner(
      result.importedCount > 0
        ? `Importati ${result.importedCount} nuovi riproduttori nel Database e collegati automaticamente a tutte le coppie!`
        : 'Tutti i genitori delle coppie sono stati collegati ai riproduttori già presenti nel Database!',
    );
    window.setTimeout(() => setImportBanner(null), 6000);
  };

  // Distinct facet options for Breeder DB
  const speciesOptions = useMemo(() => {
    const set = new Set<string>();
    breeders.forEach((b) => {
      if (b.scientificName?.trim()) set.add(b.scientificName.trim());
    });
    return Array.from(set).sort();
  }, [breeders]);

  const yearOptions = useMemo(() => {
    const set = new Set<string>();
    breeders.forEach((b) => {
      const m = `${b.birthDate ?? ''} ${b.year ?? ''}`.match(/\b(20\d{2})\b/);
      if (m) set.add(m[1]);
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [breeders]);

  const filteredBreeders = useMemo(() => {
    const q = breederSearch.trim().toLowerCase();
    return breeders
      .map((breeder, index) => ({ breeder, index }))
      .filter(({ breeder }) => {
        if (speciesFilter !== 'all' && breeder.scientificName.trim() !== speciesFilter) return false;
        if (sexFilter !== 'all' && breeder.sex !== sexFilter) return false;
        if (statusFilter !== 'all' && getBreederStatus(breeder) !== statusFilter) return false;
        if (yearFilter !== 'all') {
          const hay = `${breeder.birthDate ?? ''} ${breeder.year ?? ''}`;
          if (!hay.includes(yearFilter)) return false;
        }
        if (q) {
          const hay = [
            breeder.code,
            breeder.name,
            breeder.scientificName,
            breeder.morph,
            breeder.lineage,
            breeder.year,
            breeder.birthDate ?? '',
            breeder.notes ?? '',
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [breeders, breederSearch, speciesFilter, sexFilter, statusFilter, yearFilter]);

  const pairSeasons = useMemo(() => {
    const set = new Set<number>();
    if (breedersShowcase.currentYear) set.add(breedersShowcase.currentYear);
    pairs.forEach((p) => {
      if (p.year) set.add(p.year);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [pairs, breedersShowcase.currentYear]);

  const filteredPairs = useMemo(() => {
    return pairs
      .map((pair, index) => ({ pair, index }))
      .filter(({ pair }) => pairYearFilter === 'all' || String(pair.year) === pairYearFilter);
  }, [pairs, pairYearFilter]);

  // Eligible breeders for Pair Sire / Dame selectors
  const eligiblePairSires = useMemo(() => breeders.filter((b) => b.sex === 'M' || b.sex === 'U'), [breeders]);
  const eligiblePairDames = useMemo(() => breeders.filter((b) => b.sex === 'F' || b.sex === 'U'), [breeders]);

  /* ==================== CRUD HANDLERS ==================== */

  const addBreeder = () => {
    const num = String(breeders.length + 1).padStart(2, '0');
    const id = `breeder-${Date.now().toString(36)}`;
    const fresh: BreederSpecimen = {
      id,
      code: `BR-${num}`,
      name: 'Nuovo Riproduttore',
      scientificName: 'Correlophus ciliatus',
      morph: 'Morph / Linea',
      sex: 'M',
      year: `CB ${new Date().getFullYear() - 1}`,
      birthDate: '',
      status: 'active',
      lineage: "Castro's Exotics Selection",
      weight: '',
      notes: '',
      image: '',
      featured: false,
    };
    updateContent((site) => ({
      ...site,
      breedersShowcase: {
        ...site.breedersShowcase,
        breeders: [fresh, ...site.breedersShowcase.breeders],
      },
    }));
    setBreederSearch('');
    setSpeciesFilter('all');
    setSexFilter('all');
    setStatusFilter('all');
    setYearFilter('all');
    setOpenItemId(id);
  };

  const updateBreederByIndex = (idx: number, patch: Partial<BreederSpecimen>) => {
    updateContent((site) => {
      const next = [...site.breedersShowcase.breeders];
      if (!next[idx]) return site;
      next[idx] = { ...next[idx], ...patch };
      return {
        ...site,
        breedersShowcase: {
          ...site.breedersShowcase,
          breeders: next,
        },
      };
    });
  };

  const updateBreederManualParent = (
    idx: number,
    field: 'sireManual' | 'dameManual',
    patch: Partial<ManualParentRef>,
  ) => {
    updateContent((site) => {
      const next = [...site.breedersShowcase.breeders];
      const cur = next[idx];
      if (!cur) return site;
      const merged: ManualParentRef = {
        name: cur[field]?.name ?? '',
        morph: cur[field]?.morph ?? '',
        lineage: cur[field]?.lineage ?? '',
        year: cur[field]?.year ?? '',
        image: cur[field]?.image ?? '',
        ...patch,
      };
      const isEmpty = !merged.name.trim() && !merged.morph?.trim() && !merged.lineage?.trim() && !merged.year?.trim();
      next[idx] = {
        ...cur,
        [field]: isEmpty ? undefined : merged,
      };
      return {
        ...site,
        breedersShowcase: {
          ...site.breedersShowcase,
          breeders: next,
        },
      };
    });
  };

  const deleteBreeder = (idx: number, breeder: BreederSpecimen) => {
    const linkedPairs = getBreederPairs(breeder, pairs);
    const offspring = getBreederOffspring(breeder.id, breeders);
    const extraMsg =
      linkedPairs.length > 0 || offspring.length > 0
        ? `\n\nNota: è collegato a ${linkedPairs.length} coppie e ${offspring.length} figli nel DB. I riferimenti verranno scollegati in sicurezza mantenendo i dati testuali nelle coppie.`
        : '';
    if (!window.confirm(`Eliminare "${breeder.name}" (${breeder.code}) dal Database Riproduttori?${extraMsg}`)) return;

    updateContent((site) => ({
      ...site,
      breedersShowcase: {
        ...site.breedersShowcase,
        breeders: site.breedersShowcase.breeders
          .filter((_, i) => i !== idx)
          .map((b) => ({
            ...b,
            sireId: b.sireId === breeder.id ? undefined : b.sireId,
            dameId: b.dameId === breeder.id ? undefined : b.dameId,
          })),
        pairs: site.breedersShowcase.pairs.map((p) => ({
          ...p,
          sire: p.sire.breederId === breeder.id ? { ...p.sire, breederId: undefined } : p.sire,
          dame: p.dame.breederId === breeder.id ? { ...p.dame, breederId: undefined } : p.dame,
        })),
      },
    }));
    if (openItemId === breeder.id) setOpenItemId(null);
  };

  const addPair = () => {
    const num = String(pairs.length + 1).padStart(2, '0');
    const year =
      pairYearFilter !== 'all'
        ? Number(pairYearFilter) || breedersShowcase.currentYear
        : breedersShowcase.currentYear || new Date().getFullYear();
    const id = `pair-${Date.now().toString(36)}`;
    const fresh: BreedingPair = {
      id,
      code: `PR-${String(year).slice(-2)}-${num}`,
      year,
      title: 'Nuova Coppia Riproduttiva',
      scientificName: 'Correlophus ciliatus',
      status: 'planned',
      goal: 'Nascite attese: inserisci qui morph e obiettivo selezione',
      notes: '',
      sire: {
        name: 'Seleziona Maschio',
        morph: '',
        year: '',
        lineage: '',
        image: '',
      },
      dame: {
        name: 'Seleziona Femmina',
        morph: '',
        year: '',
        lineage: '',
        image: '',
      },
    };
    updateContent((site) => ({
      ...site,
      breedersShowcase: {
        ...site.breedersShowcase,
        pairs: [fresh, ...site.breedersShowcase.pairs],
      },
    }));
    setOpenItemId(id);
  };

  const assignBreederToPairSlot = (pairIdx: number, slot: 'sire' | 'dame', picked: BreederSpecimen | null) => {
    updateContent((site) => {
      const nextPairs = [...site.breedersShowcase.pairs];
      const cur = nextPairs[pairIdx];
      if (!cur) return site;

      if (!picked) {
        nextPairs[pairIdx] = {
          ...cur,
          [slot]: {
            ...cur[slot],
            breederId: undefined,
          },
        };
      } else {
        const syncedSlot = {
          ...cur[slot],
          breederId: picked.id,
          name: picked.name,
          morph: picked.morph,
          year: getBreederBirthLabel(picked) || picked.year,
          lineage: picked.lineage,
          image: picked.image,
        };
        const otherName = slot === 'sire' ? cur.dame.name : cur.sire.name;
        const shouldAutoTitle =
          !cur.title.trim() || cur.title.trim().toLowerCase() === 'nuova coppia riproduttiva';
        const autoTitle =
          slot === 'sire'
            ? `${picked.name} × ${otherName && otherName !== 'Seleziona Femmina' ? otherName : 'Femmina'}`
            : `${otherName && otherName !== 'Seleziona Maschio' ? otherName : 'Maschio'} × ${picked.name}`;

        nextPairs[pairIdx] = {
          ...cur,
          title: shouldAutoTitle ? autoTitle : cur.title,
          scientificName: cur.scientificName?.trim() ? cur.scientificName : picked.scientificName,
          [slot]: syncedSlot,
        };
      }

      return {
        ...site,
        breedersShowcase: {
          ...site.breedersShowcase,
          pairs: nextPairs,
        },
      };
    });
  };

  const deletePair = (idx: number, id: string) => {
    if (!window.confirm('Eliminare questa coppia dal programma?')) return;
    updateContent((site) => ({
      ...site,
      breedersShowcase: {
        ...site.breedersShowcase,
        pairs: site.breedersShowcase.pairs.filter((_, i) => i !== idx),
      },
    }));
    if (openItemId === id) setOpenItemId(null);
  };

  const addGalleryPhoto = (category: GalleryCategoryId = 'allevamento') => {
    const id = `gal-${Date.now().toString(36)}`;
    const fresh: GalleryPhoto = {
      id,
      title: category === 'fiere' ? 'Scatto Fiera' : 'Scatto Allevamento',
      category,
      location: category === 'fiere' ? 'Fiera 2026' : 'Sede Rimini (RN)',
      date: '2026',
      caption: 'Breve descrizione della foto.',
      image: '',
      layout: 'standard',
    };
    updateContent((site) => ({
      ...site,
      gallerySection: {
        ...site.gallerySection,
        items: [fresh, ...site.gallerySection.items],
      },
    }));
    setOpenItemId(id);
  };

  const deleteGalleryPhoto = (idx: number, id: string) => {
    if (!window.confirm('Eliminare questo scatto dalla galleria?')) return;
    updateContent((site) => ({
      ...site,
      gallerySection: {
        ...site.gallerySection,
        items: site.gallerySection.items.filter((_, i) => i !== idx),
      },
    }));
    if (openItemId === id) setOpenItemId(null);
  };

  const renderPhotoRow = (label: string, path: string, currentUrl: string) => (
    <div className="dev-image-field">
      {currentUrl ? (
        <img src={currentUrl} alt={label} className="dev-image-preview" loading="lazy" decoding="async" />
      ) : (
        <div className="dev-image-preview dev-image-empty">
          <Camera size={18} />
        </div>
      )}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div className="dev-label">{label}</div>
        <button
          type="button"
          className="btn btn-primary btn-sm v2-btn-rounded"
          onClick={() =>
            openImagePicker({
              label,
              currentUrl,
              onSelect: (newUrl) => setByPath(path, newUrl),
            })
          }
        >
          <ImagePlus size={13} /> {currentUrl ? 'Cambia Foto' : 'Carica Foto dal PC'}
        </button>
        <input
          type="text"
          className="field-input dev-input-sm"
          placeholder="Vuoto = mostra template segnaposto"
          value={currentUrl}
          onChange={(e) => setByPath(path, e.target.value)}
        />
      </div>
    </div>
  );

  return (
    <div className="dev-form-stack">
      {/* Compact Segmented Sub-Tab Bar */}
      <div className="dev-subtab-bar">
        <button
          type="button"
          className={`dev-subtab-btn ${subTab === 'breeders' ? 'active' : ''}`}
          onClick={() => {
            setSubTab('breeders');
            setOpenItemId(null);
          }}
        >
          <Database size={14} /> Database Riproduttori ({breeders.length})
        </button>
        <button
          type="button"
          className={`dev-subtab-btn ${subTab === 'pairs' ? 'active' : ''}`}
          onClick={() => {
            setSubTab('pairs');
            setOpenItemId(null);
          }}
        >
          <HeartHandshake size={14} /> Coppie ({pairs.length})
        </button>
        <button
          type="button"
          className={`dev-subtab-btn ${subTab === 'gallery' ? 'active' : ''}`}
          onClick={() => {
            setSubTab('gallery');
            setOpenItemId(null);
          }}
        >
          <Camera size={14} /> Galleria ({gallerySection.items.length})
        </button>
      </div>

      {importBanner && (
        <div className="dev-alert-success">
          <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
          <span>{importBanner}</span>
        </div>
      )}

      {/* ==================== SUBTAB 1: DATABASE RIPRODUTTORI ==================== */}
      {subTab === 'breeders' && (
        <>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm v2-btn-rounded"
              style={{ flex: 1, minWidth: '180px' }}
              onClick={addBreeder}
            >
              <Plus size={14} /> Nuovo Riproduttore
            </button>
            {unlinkedSlotsCount > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm v2-btn-rounded"
                onClick={handleImportFromPairs}
                title="Importa automaticamente i genitori dalle coppie esistenti nel Database e collegali"
              >
                <Sparkles size={13} /> Importa dalle Coppie ({unlinkedSlotsCount})
              </button>
            )}
          </div>

          {/* Search & Quick Filters */}
          <div className="dev-section-card dev-db-filter-card">
            <div className="search-input-wrap">
              <Search size={14} />
              <input
                type="search"
                className="field-input dev-input-sm"
                placeholder="Cerca per codice, nome, morph, specie, linea o note..."
                value={breederSearch}
                onChange={(e) => setBreederSearch(e.target.value)}
              />
            </div>

            <div className="dev-db-filter-grid">
              <select
                className="field-select dev-input-sm"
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

              <select
                className="field-select dev-input-sm"
                value={sexFilter}
                onChange={(e) => setSexFilter(e.target.value as 'all' | BreederSex)}
                aria-label="Filtra per sesso"
              >
                <option value="all">Tutti i sessi</option>
                <option value="M">♂ Maschi</option>
                <option value="F">♀ Femmine</option>
                <option value="U">? Indeterminati</option>
              </select>

              <select
                className="field-select dev-input-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | BreederStatus)}
                aria-label="Filtra per stato"
              >
                <option value="all">Tutti gli stati</option>
                <option value="active">Attivi in allevamento</option>
                <option value="sold">Ceduti</option>
                <option value="archive">Solo archivio genealogico</option>
              </select>

              <select
                className="field-select dev-input-sm"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                aria-label="Filtra per anno"
              >
                <option value="all">Tutti gli anni</option>
                {yearOptions.map((yr) => (
                  <option key={yr} value={yr}>
                    Anno {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="dev-db-stats-row font-mono">
              <span>
                {filteredBreeders.length} di {breeders.length} riproduttori
              </span>
              {(breederSearch || speciesFilter !== 'all' || sexFilter !== 'all' || statusFilter !== 'all' || yearFilter !== 'all') && (
                <button
                  type="button"
                  className="dev-inline-link"
                  onClick={() => {
                    setBreederSearch('');
                    setSpeciesFilter('all');
                    setSexFilter('all');
                    setStatusFilter('all');
                    setYearFilter('all');
                  }}
                >
                  Azzera filtri
                </button>
              )}
            </div>
          </div>

          {filteredBreeders.length === 0 ? (
            <div className="dev-section-card" style={{ textAlign: 'center', padding: '24px 16px' }}>
              <Dna size={24} style={{ color: 'var(--text-muted)', marginBottom: '8px' }} />
              <div style={{ fontWeight: 700, marginBottom: '4px' }}>Nessun riproduttore trovato</div>
              <div className="dev-hint" style={{ margin: 0 }}>
                Modifica i filtri oppure crea un nuovo riproduttore / importa quelli dalle coppie esistenti.
              </div>
            </div>
          ) : (
            filteredBreeders.map(({ breeder, index: idx }) => {
              const isOpen = openItemId === breeder.id;
              const status = getBreederStatus(breeder);
              const statusMeta = BREEDER_STATUS_META[status];
              const sexMeta = BREEDER_SEX_META[breeder.sex];
              const stats = getGenealogyStats(breeder, breeders);
              const eligibleSires = isOpen ? getEligibleParents(breeder.id, 'sire', breeders) : [];
              const eligibleDames = isOpen ? getEligibleParents(breeder.id, 'dame', breeders) : [];
              const genealogyTree = isOpen ? buildGenealogyTree(breeder, breeders, 4) : null;
              const linkedPairsCount = isOpen ? getBreederPairs(breeder, pairs).length : 0;
              const offspringList = isOpen ? getBreederOffspring(breeder.id, breeders) : [];

              return (
                <div key={breeder.id} className={`dev-accordion ${isOpen ? 'open' : ''}`}>
                  <div className="dev-item-acc-row">
                    <button type="button" className="dev-item-acc-trigger" onClick={() => toggleItem(breeder.id)}>
                      {breeder.image ? (
                        <img
                          src={breeder.image}
                          alt={breeder.name}
                          className="dev-item-acc-thumb"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <span className="dev-item-acc-thumb is-empty">
                          <Dna size={16} />
                        </span>
                      )}
                      <div className="dev-item-acc-meta">
                        <div className="dev-item-acc-top">
                          <span className="dev-item-code font-mono">{breeder.code}</span>
                          <span className={`dev-sex-chip sex-${breeder.sex}`}>{sexMeta.short}</span>
                          <span className={`dev-status-mini tone-${statusMeta.tone}`}>{statusMeta.shortLabel}</span>
                          {stats.generations > 0 && (
                            <span className="dev-gen-mini-pill font-mono">
                              <GitBranch size={10} /> {stats.generations}G · {stats.ancestorCount}
                            </span>
                          )}
                        </div>
                        <div className="dev-accordion-title">{breeder.name}</div>
                        <div className="dev-accordion-sub">
                          {breeder.morph} · {breeder.scientificName}
                          {getBreederBirthLabel(breeder) ? ` · ${getBreederBirthLabel(breeder)}` : ''}
                        </div>
                      </div>
                      {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </button>
                    <button
                      type="button"
                      className="dev-mini-icon dev-btn-danger"
                      onClick={() => deleteBreeder(idx, breeder)}
                      title="Elimina riproduttore"
                      aria-label={`Elimina ${breeder.name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  {isOpen && (
                    <div className="dev-accordion-body">
                      {renderPhotoRow(
                        `Foto Riproduttore: ${breeder.name}`,
                        `breedersShowcase.breeders.${idx}.image`,
                        breeder.image,
                      )}

                      <div className="dev-grid-2">
                        <div className="dev-field">
                          <label className="dev-label">Nome / Etichetta *</label>
                          <input
                            type="text"
                            className="field-input dev-input-sm"
                            placeholder="es. Gecko X, Rogue, Yakuza"
                            value={breeder.name}
                            onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.name`, e.target.value)}
                          />
                        </div>
                        <div className="dev-field">
                          <label className="dev-label">ID / Codice Univoco *</label>
                          <input
                            type="text"
                            className="field-input dev-input-sm"
                            placeholder="es. BR-01, CILI-M04"
                            value={breeder.code}
                            onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.code`, e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="dev-grid-2">
                        <div className="dev-field">
                          <label className="dev-label">Specie Scientifica</label>
                          <input
                            type="text"
                            className="field-input dev-input-sm"
                            placeholder="es. Correlophus ciliatus"
                            value={breeder.scientificName}
                            onChange={(e) =>
                              setByPath(`breedersShowcase.breeders.${idx}.scientificName`, e.target.value)
                            }
                          />
                        </div>
                        <div className="dev-field">
                          <label className="dev-label">Sesso</label>
                          <select
                            className="field-select dev-input-sm"
                            value={breeder.sex}
                            onChange={(e) =>
                              setByPath(`breedersShowcase.breeders.${idx}.sex`, e.target.value as BreederSex)
                            }
                          >
                            <option value="M">♂ Maschio</option>
                            <option value="F">♀ Femmina</option>
                            <option value="U">? Indeterminato</option>
                          </select>
                        </div>
                      </div>

                      <div className="dev-grid-2">
                        <div className="dev-field">
                          <label className="dev-label">Stato Allevamento</label>
                          <select
                            className="field-select dev-input-sm"
                            value={status}
                            onChange={(e) =>
                              setByPath(`breedersShowcase.breeders.${idx}.status`, e.target.value as BreederStatus)
                            }
                          >
                            <option value="active">Attivo in allevamento</option>
                            <option value="sold">Ceduto (resta nello storico genealogico)</option>
                            <option value="archive">Solo in archivio genealogico</option>
                          </select>
                        </div>
                        <div className="dev-field">
                          <label className="dev-label">Morph / Fenotipo</label>
                          <input
                            type="text"
                            className="field-input dev-input-sm"
                            placeholder="es. Lily White / Extreme Harlequin"
                            value={breeder.morph}
                            onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.morph`, e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="dev-grid-2">
                        <div className="dev-field">
                          <label className="dev-label">Data di Nascita (opz.)</label>
                          <input
                            type="text"
                            className="field-input dev-input-sm"
                            placeholder="es. 14/05/2023 o Maggio 2023"
                            value={breeder.birthDate ?? ''}
                            onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.birthDate`, e.target.value)}
                          />
                        </div>
                        <div className="dev-field">
                          <label className="dev-label">Anno CB &amp; Peso</label>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <input
                              type="text"
                              className="field-input dev-input-sm"
                              placeholder="CB 2023"
                              value={breeder.year}
                              onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.year`, e.target.value)}
                            />
                            <input
                              type="text"
                              className="field-input dev-input-sm"
                              style={{ width: '82px' }}
                              placeholder="48g"
                              value={breeder.weight ?? ''}
                              onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.weight`, e.target.value)}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="dev-field">
                        <label className="dev-label">Linea Genetica / Provenienza</label>
                        <input
                          type="text"
                          className="field-input dev-input-sm"
                          placeholder="es. Castro's Exotics Line / Linea Esterna"
                          value={breeder.lineage}
                          onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.lineage`, e.target.value)}
                        />
                      </div>

                      <div className="dev-field">
                        <label className="dev-label">Informazioni &amp; Note Genetiche</label>
                        <textarea
                          rows={2}
                          className="dev-textarea"
                          placeholder="Struttura, colore, provenienza, note di allevamento o genetica..."
                          value={breeder.notes ?? ''}
                          onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.notes`, e.target.value)}
                        />
                      </div>

                      <label className="dev-check">
                        <input
                          type="checkbox"
                          checked={Boolean(breeder.featured)}
                          onChange={(e) => setByPath(`breedersShowcase.breeders.${idx}.featured`, e.target.checked)}
                        />
                        <span>Metti in evidenza nella vetrina Riproduttori</span>
                      </label>

                      {/* GENITORI & ALBERO GENEALOGICO */}
                      <div className="dev-sub-card">
                        <div className="dev-card-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <GitBranch size={13} style={{ color: 'var(--crimson-bright)' }} />
                          Genitori &amp; Albero Genealogico (Antiloop Attivo)
                        </div>
                        <div className="dev-hint" style={{ margin: '0 0 8px' }}>
                          Seleziona Padre e Madre dal Database per costruire l&apos;albero su più generazioni in automatico,
                          oppure compila il nome manuale se provengono da un altro allevamento.
                        </div>

                        {/* SIRE PICKER */}
                        <div className="dev-parent-block">
                          <label className="dev-label" style={{ color: '#93c5fd' }}>
                            ♂ Padre (Sire)
                          </label>
                          <BreederSearchSelect
                            breeders={eligibleSires}
                            selectedId={breeder.sireId}
                            accent="sire"
                            placeholder="Seleziona Padre dal Database..."
                            emptyLabel="Nessuno nel DB (usa genitore esterno manuale)"
                            onSelect={(picked) =>
                              updateBreederByIndex(idx, {
                                sireId: picked?.id,
                                ...(picked ? { sireManual: undefined } : {}),
                              })
                            }
                          />

                          {!breeder.sireId && (
                            <div className="dev-manual-parent-box">
                              <div className="dev-manual-parent-label font-mono">
                                Oppure Padre Esterno (Altro Allevamento)
                              </div>
                              <div className="dev-grid-2">
                                <input
                                  type="text"
                                  className="field-input dev-input-sm"
                                  placeholder="Nome Padre esterno"
                                  value={breeder.sireManual?.name ?? ''}
                                  onChange={(e) =>
                                    updateBreederManualParent(idx, 'sireManual', { name: e.target.value })
                                  }
                                />
                                <input
                                  type="text"
                                  className="field-input dev-input-sm"
                                  placeholder="Morph Padre esterno"
                                  value={breeder.sireManual?.morph ?? ''}
                                  onChange={(e) =>
                                    updateBreederManualParent(idx, 'sireManual', { morph: e.target.value })
                                  }
                                />
                              </div>
                              <div className="dev-grid-2">
                                <input
                                  type="text"
                                  className="field-input dev-input-sm"
                                  placeholder="Allevamento / Linea (opz.)"
                                  value={breeder.sireManual?.lineage ?? ''}
                                  onChange={(e) =>
                                    updateBreederManualParent(idx, 'sireManual', { lineage: e.target.value })
                                  }
                                />
                                <input
                                  type="text"
                                  className="field-input dev-input-sm"
                                  placeholder="Anno CB (opz.)"
                                  value={breeder.sireManual?.year ?? ''}
                                  onChange={(e) =>
                                    updateBreederManualParent(idx, 'sireManual', { year: e.target.value })
                                  }
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* DAME PICKER */}
                        <div className="dev-parent-block" style={{ marginTop: '10px' }}>
                          <label className="dev-label" style={{ color: '#f9a8d4' }}>
                            ♀ Madre (Dame)
                          </label>
                          <BreederSearchSelect
                            breeders={eligibleDames}
                            selectedId={breeder.dameId}
                            accent="dame"
                            placeholder="Seleziona Madre dal Database..."
                            emptyLabel="Nessuna nel DB (usa genitore esterno manuale)"
                            onSelect={(picked) =>
                              updateBreederByIndex(idx, {
                                dameId: picked?.id,
                                ...(picked ? { dameManual: undefined } : {}),
                              })
                            }
                          />

                          {!breeder.dameId && (
                            <div className="dev-manual-parent-box">
                              <div className="dev-manual-parent-label font-mono">
                                Oppure Madre Esterna (Altro Allevamento)
                              </div>
                              <div className="dev-grid-2">
                                <input
                                  type="text"
                                  className="field-input dev-input-sm"
                                  placeholder="Nome Madre esterna"
                                  value={breeder.dameManual?.name ?? ''}
                                  onChange={(e) =>
                                    updateBreederManualParent(idx, 'dameManual', { name: e.target.value })
                                  }
                                />
                                <input
                                  type="text"
                                  className="field-input dev-input-sm"
                                  placeholder="Morph Madre esterna"
                                  value={breeder.dameManual?.morph ?? ''}
                                  onChange={(e) =>
                                    updateBreederManualParent(idx, 'dameManual', { morph: e.target.value })
                                  }
                                />
                              </div>
                              <div className="dev-grid-2">
                                <input
                                  type="text"
                                  className="field-input dev-input-sm"
                                  placeholder="Allevamento / Linea (opz.)"
                                  value={breeder.dameManual?.lineage ?? ''}
                                  onChange={(e) =>
                                    updateBreederManualParent(idx, 'dameManual', { lineage: e.target.value })
                                  }
                                />
                                <input
                                  type="text"
                                  className="field-input dev-input-sm"
                                  placeholder="Anno CB (opz.)"
                                  value={breeder.dameManual?.year ?? ''}
                                  onChange={(e) =>
                                    updateBreederManualParent(idx, 'dameManual', { year: e.target.value })
                                  }
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* LIVE MULTI-GEN TREE PREVIEW */}
                        {genealogyTree && (
                          <MiniGenealogyPreview root={genealogyTree} onJumpToBreeder={jumpToBreeder} />
                        )}

                        {/* LINKED PAIRS & OFFSPRING SUMMARY */}
                        {(linkedPairsCount > 0 || offspringList.length > 0) && (
                          <div className="dev-db-relation-bar font-mono">
                            <span>Coppie collegate: {linkedPairsCount}</span>
                            <span>•</span>
                            <span>Figli nel Database: {offspringList.length}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </>
      )}

      {/* ==================== SUBTAB 2: COPPIE & STAGIONI ==================== */}
      {subTab === 'pairs' && (
        <>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm v2-btn-rounded" style={{ flex: 1 }} onClick={addPair}>
              <Plus size={14} /> Nuova Coppia {breedersShowcase.currentYear}
            </button>
            <button
              type="button"
              className={`btn btn-sm v2-btn-rounded ${seasonSettingsOpen ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setSeasonSettingsOpen((v) => !v)}
            >
              <Settings2 size={14} /> Intestazione &amp; Anno
            </button>
          </div>

          {unlinkedSlotsCount > 0 && (
            <div className="dev-section-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                <strong>{unlinkedSlotsCount}</strong> genitori nelle coppie non sono ancora collegati al Database Riproduttori.
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm v2-btn-rounded"
                onClick={handleImportFromPairs}
              >
                <Sparkles size={13} /> Collega &amp; Importa Tutto
              </button>
            </div>
          )}

          {seasonSettingsOpen && (
            <div className="dev-section-card">
              <div className="dev-card-title">Intestazione &amp; Anno Stagione</div>
              <div className="dev-grid-2">
                <div className="dev-field">
                  <label className="dev-label">Anno Stagione Principale</label>
                  <input
                    type="number"
                    className="field-input dev-input-sm"
                    value={breedersShowcase.currentYear}
                    onChange={(e) => setByPath('breedersShowcase.currentYear', Number(e.target.value) || 2026)}
                  />
                </div>
                <div className="dev-field">
                  <label className="dev-label">Eyebrow</label>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    value={breedersShowcase.eyebrow}
                    onChange={(e) => setByPath('breedersShowcase.eyebrow', e.target.value)}
                  />
                </div>
              </div>
              <div className="dev-field">
                <label className="dev-label">Titolo Sezione</label>
                <input
                  type="text"
                  className="field-input dev-input-sm"
                  value={breedersShowcase.title}
                  onChange={(e) => setByPath('breedersShowcase.title', e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Season Filter Pills */}
          {pairSeasons.length > 1 && (
            <div className="dev-season-pills">
              <button
                type="button"
                className={`dev-season-pill ${pairYearFilter === 'all' ? 'active' : ''}`}
                onClick={() => setPairYearFilter('all')}
              >
                Tutte ({pairs.length})
              </button>
              {pairSeasons.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  className={`dev-season-pill ${pairYearFilter === String(yr) ? 'active' : ''}`}
                  onClick={() => setPairYearFilter(String(yr))}
                >
                  Stagione {yr} ({pairs.filter((p) => p.year === yr).length})
                </button>
              ))}
            </div>
          )}

          <div className="dev-hint" style={{ margin: '0' }}>
            Seleziona Maschio e Femmina dal Database Riproduttori per autocompilare foto, morph, dati e albero genealogico in 1 click.
          </div>

          {filteredPairs.map(({ pair, index: idx }) => {
            const isOpen = openItemId === pair.id;
            const resolvedSire = resolveParentSlot(pair.sire, breeders);
            const resolvedDame = resolveParentSlot(pair.dame, breeders);
            const thumb = resolvedSire.image || resolvedDame.image;
            const pairTree = isOpen ? buildPairGenealogyTree(pair, breeders, 4) : null;

            return (
              <div key={pair.id} className={`dev-accordion ${isOpen ? 'open' : ''}`}>
                <div className="dev-item-acc-row">
                  <button type="button" className="dev-item-acc-trigger" onClick={() => toggleItem(pair.id)}>
                    {thumb ? (
                      <img src={thumb} alt={pair.title} className="dev-item-acc-thumb" loading="lazy" decoding="async" />
                    ) : (
                      <span className="dev-item-acc-thumb is-empty">
                        <HeartHandshake size={16} />
                      </span>
                    )}
                    <div className="dev-item-acc-meta">
                      <div className="dev-item-acc-top">
                        <span className="dev-item-code font-mono">{pair.code}</span>
                        <span className="dev-item-status-chip">{pair.year}</span>
                        <span className="dev-item-status-chip">{STATUS_LABELS[pair.status] || pair.status}</span>
                        {resolvedSire.isLinked && resolvedDame.isLinked && (
                          <span className="dev-status-mini tone-emerald">DB Sync</span>
                        )}
                      </div>
                      <div className="dev-accordion-title">{pair.title}</div>
                      <div className="dev-accordion-sub">
                        ♂ {resolvedSire.name} × ♀ {resolvedDame.name} · {pair.scientificName}
                      </div>
                    </div>
                    {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                  <button
                    type="button"
                    className="dev-mini-icon dev-btn-danger"
                    onClick={() => deletePair(idx, pair.id)}
                    title="Elimina coppia"
                    aria-label={`Elimina ${pair.title}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                {isOpen && (
                  <div className="dev-accordion-body">
                    <div className="dev-grid-2">
                      <div className="dev-field">
                        <label className="dev-label">Codice Progetto</label>
                        <input
                          type="text"
                          className="field-input dev-input-sm"
                          value={pair.code}
                          onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.code`, e.target.value)}
                        />
                      </div>
                      <div className="dev-field">
                        <label className="dev-label">Anno / Stagione</label>
                        <input
                          type="number"
                          className="field-input dev-input-sm"
                          value={pair.year}
                          onChange={(e) =>
                            setByPath(`breedersShowcase.pairs.${idx}.year`, Number(e.target.value) || 2026)
                          }
                        />
                      </div>
                    </div>

                    <div className="dev-grid-2">
                      <div className="dev-field">
                        <label className="dev-label">Titolo Coppia</label>
                        <input
                          type="text"
                          className="field-input dev-input-sm"
                          value={pair.title}
                          onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.title`, e.target.value)}
                        />
                      </div>
                      <div className="dev-field">
                        <label className="dev-label">Stato Progetto</label>
                        <select
                          className="field-select dev-input-sm"
                          value={pair.status}
                          onChange={(e) =>
                            setByPath(`breedersShowcase.pairs.${idx}.status`, e.target.value as PairingStatus)
                          }
                        >
                          <option value="pairing">In Accoppiamento</option>
                          <option value="incubating">Uova in Incubazione</option>
                          <option value="expected">Schiuse Attese</option>
                          <option value="planned">Progetto Pianificato</option>
                        </select>
                      </div>
                    </div>

                    <div className="dev-field">
                      <label className="dev-label">Nome Scientifico Specie</label>
                      <input
                        type="text"
                        className="field-input dev-input-sm"
                        value={pair.scientificName}
                        onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.scientificName`, e.target.value)}
                      />
                    </div>

                    {/* SIRE SLOT WITH BREEDER DB AUTO-FILL */}
                    <div className="dev-sub-card">
                      <div className="dev-slot-head">
                        <div className="dev-card-title" style={{ color: '#93c5fd', margin: 0 }}>
                          ♂ Maschio (Sire)
                        </div>
                        {resolvedSire.isLinked && (
                          <span className="dev-live-sync-pill font-mono">
                            <Link2 size={11} /> Sync Live dal DB
                          </span>
                        )}
                      </div>

                      <BreederSearchSelect
                        breeders={eligiblePairSires}
                        selectedId={pair.sire.breederId}
                        accent="sire"
                        placeholder="Seleziona Maschio dal Database Riproduttori..."
                        emptyLabel="Scollega dal Database (compilazione manuale)"
                        onSelect={(picked) => assignBreederToPairSlot(idx, 'sire', picked)}
                      />

                      {resolvedSire.isLinked && resolvedSire.breeder ? (
                        <div className="dev-linked-preview-card">
                          {resolvedSire.image ? (
                            <img src={resolvedSire.image} alt={resolvedSire.name} className="dev-linked-preview-img" />
                          ) : (
                            <div className="dev-linked-preview-img is-empty">
                              <Dna size={16} />
                            </div>
                          )}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                              {resolvedSire.name}{' '}
                              <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                ({resolvedSire.breeder.code})
                              </span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              {resolvedSire.morph} · {resolvedSire.year}
                              {resolvedSire.weight ? ` · ${resolvedSire.weight}` : ''}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                              {resolvedSire.lineage}
                            </div>
                            <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm v2-btn-rounded"
                                style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                                onClick={() => jumpToBreeder(resolvedSire.breeder!.id)}
                              >
                                <ExternalLink size={11} /> Modifica nel Database
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm v2-btn-rounded"
                                style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                                onClick={() => assignBreederToPairSlot(idx, 'sire', null)}
                              >
                                <Unlink size={11} /> Scollega
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          {renderPhotoRow(
                            `Foto Maschio (${pair.code})`,
                            `breedersShowcase.pairs.${idx}.sire.image`,
                            pair.sire.image,
                          )}
                          <div className="dev-grid-2">
                            <div className="dev-field">
                              <label className="dev-label">Nome / Codice</label>
                              <input
                                type="text"
                                className="field-input dev-input-sm"
                                value={pair.sire.name}
                                onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.sire.name`, e.target.value)}
                              />
                            </div>
                            <div className="dev-field">
                              <label className="dev-label">Anno CB</label>
                              <input
                                type="text"
                                className="field-input dev-input-sm"
                                value={pair.sire.year}
                                onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.sire.year`, e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="dev-grid-2">
                            <div className="dev-field">
                              <label className="dev-label">Morph</label>
                              <input
                                type="text"
                                className="field-input dev-input-sm"
                                value={pair.sire.morph}
                                onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.sire.morph`, e.target.value)}
                              />
                            </div>
                            <div className="dev-field">
                              <label className="dev-label">Linea di Sangue</label>
                              <input
                                type="text"
                                className="field-input dev-input-sm"
                                value={pair.sire.lineage}
                                onChange={(e) =>
                                  setByPath(`breedersShowcase.pairs.${idx}.sire.lineage`, e.target.value)
                                }
                              />
                            </div>
                          </div>
                        </>
                      )}

                      <div className="dev-field" style={{ marginTop: '6px' }}>
                        <label className="dev-label">Note specifiche Maschio per questa coppia (opz.)</label>
                        <input
                          type="text"
                          className="field-input dev-input-sm"
                          placeholder="es. Prima stagione, peso 52g al momento dell'accoppiamento"
                          value={pair.sire.notes ?? ''}
                          onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.sire.notes`, e.target.value)}
                        />
                      </div>
                    </div>

                    {/* DAME SLOT WITH BREEDER DB AUTO-FILL */}
                    <div className="dev-sub-card">
                      <div className="dev-slot-head">
                        <div className="dev-card-title" style={{ color: '#f9a8d4', margin: 0 }}>
                          ♀ Femmina (Dame)
                        </div>
                        {resolvedDame.isLinked && (
                          <span className="dev-live-sync-pill font-mono">
                            <Link2 size={11} /> Sync Live dal DB
                          </span>
                        )}
                      </div>

                      <BreederSearchSelect
                        breeders={eligiblePairDames}
                        selectedId={pair.dame.breederId}
                        accent="dame"
                        placeholder="Seleziona Femmina dal Database Riproduttori..."
                        emptyLabel="Scollega dal Database (compilazione manuale)"
                        onSelect={(picked) => assignBreederToPairSlot(idx, 'dame', picked)}
                      />

                      {resolvedDame.isLinked && resolvedDame.breeder ? (
                        <div className="dev-linked-preview-card">
                          {resolvedDame.image ? (
                            <img src={resolvedDame.image} alt={resolvedDame.name} className="dev-linked-preview-img" />
                          ) : (
                            <div className="dev-linked-preview-img is-empty">
                              <Dna size={16} />
                            </div>
                          )}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                              {resolvedDame.name}{' '}
                              <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                ({resolvedDame.breeder.code})
                              </span>
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                              {resolvedDame.morph} · {resolvedDame.year}
                              {resolvedDame.weight ? ` · ${resolvedDame.weight}` : ''}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                              {resolvedDame.lineage}
                            </div>
                            <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm v2-btn-rounded"
                                style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                                onClick={() => jumpToBreeder(resolvedDame.breeder!.id)}
                              >
                                <ExternalLink size={11} /> Modifica nel Database
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm v2-btn-rounded"
                                style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                                onClick={() => assignBreederToPairSlot(idx, 'dame', null)}
                              >
                                <Unlink size={11} /> Scollega
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          {renderPhotoRow(
                            `Foto Femmina (${pair.code})`,
                            `breedersShowcase.pairs.${idx}.dame.image`,
                            pair.dame.image,
                          )}
                          <div className="dev-grid-2">
                            <div className="dev-field">
                              <label className="dev-label">Nome / Codice</label>
                              <input
                                type="text"
                                className="field-input dev-input-sm"
                                value={pair.dame.name}
                                onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.dame.name`, e.target.value)}
                              />
                            </div>
                            <div className="dev-field">
                              <label className="dev-label">Anno CB</label>
                              <input
                                type="text"
                                className="field-input dev-input-sm"
                                value={pair.dame.year}
                                onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.dame.year`, e.target.value)}
                              />
                            </div>
                          </div>
                          <div className="dev-grid-2">
                            <div className="dev-field">
                              <label className="dev-label">Morph</label>
                              <input
                                type="text"
                                className="field-input dev-input-sm"
                                value={pair.dame.morph}
                                onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.dame.morph`, e.target.value)}
                              />
                            </div>
                            <div className="dev-field">
                              <label className="dev-label">Linea di Sangue</label>
                              <input
                                type="text"
                                className="field-input dev-input-sm"
                                value={pair.dame.lineage}
                                onChange={(e) =>
                                  setByPath(`breedersShowcase.pairs.${idx}.dame.lineage`, e.target.value)
                                }
                              />
                            </div>
                          </div>
                        </>
                      )}

                      <div className="dev-field" style={{ marginTop: '6px' }}>
                        <label className="dev-label">Note specifiche Femmina per questa coppia (opz.)</label>
                        <input
                          type="text"
                          className="field-input dev-input-sm"
                          placeholder="es. 2 deposizioni fertili previste"
                          value={pair.dame.notes ?? ''}
                          onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.dame.notes`, e.target.value)}
                        />
                      </div>
                    </div>

                    {/* PROJECTED PAIR GENEALOGY PREVIEW */}
                    {pairTree && (
                      <MiniGenealogyPreview
                        root={pairTree}
                        title="Albero Genealogico Automatico della Coppia"
                        onJumpToBreeder={jumpToBreeder}
                      />
                    )}

                    <div className="dev-field">
                      <label className="dev-label">Obiettivo Genetico / Baby Attesi</label>
                      <textarea
                        rows={2}
                        className="dev-textarea"
                        value={pair.goal}
                        onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.goal`, e.target.value)}
                      />
                    </div>
                    <div className="dev-field">
                      <label className="dev-label">Note Specifiche Coppia / Stagione</label>
                      <textarea
                        rows={2}
                        className="dev-textarea"
                        value={pair.notes ?? ''}
                        onChange={(e) => setByPath(`breedersShowcase.pairs.${idx}.notes`, e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      {/* ==================== SUBTAB 3: GALLERIA ALLEVAMENTO & FIERE ==================== */}
      {subTab === 'gallery' && (
        <>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm v2-btn-rounded"
              style={{ flex: 1 }}
              onClick={() => addGalleryPhoto('allevamento')}
            >
              <Plus size={13} /> Foto Allevamento
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm v2-btn-rounded"
              style={{ flex: 1 }}
              onClick={() => addGalleryPhoto('fiere')}
            >
              <Plus size={13} /> Foto Fiera
            </button>
          </div>

          {gallerySection.items.map((photo, idx) => {
            const isOpen = openItemId === photo.id;
            return (
              <div key={photo.id} className={`dev-accordion ${isOpen ? 'open' : ''}`}>
                <div className="dev-item-acc-row">
                  <button type="button" className="dev-item-acc-trigger" onClick={() => toggleItem(photo.id)}>
                    {photo.image ? (
                      <img
                        src={photo.image}
                        alt={photo.title}
                        className="dev-item-acc-thumb"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <span className="dev-item-acc-thumb is-empty">
                        <Camera size={16} />
                      </span>
                    )}
                    <div className="dev-item-acc-meta">
                      <div className="dev-item-acc-top">
                        <span className="dev-item-status-chip">
                          {GALLERY_CAT_LABELS[photo.category] || photo.category}
                        </span>
                        <span className="font-mono" style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>
                          {photo.date}
                        </span>
                      </div>
                      <div className="dev-accordion-title">{photo.title}</div>
                      <div className="dev-accordion-sub">{photo.location}</div>
                    </div>
                    {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                  <button
                    type="button"
                    className="dev-mini-icon dev-btn-danger"
                    onClick={() => deleteGalleryPhoto(idx, photo.id)}
                    title="Elimina foto"
                    aria-label={`Elimina ${photo.title}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                {isOpen && (
                  <div className="dev-accordion-body">
                    {renderPhotoRow(
                      `Immagine Galleria: ${photo.title}`,
                      `gallerySection.items.${idx}.image`,
                      photo.image,
                    )}

                    <div className="dev-grid-2">
                      <div className="dev-field">
                        <label className="dev-label">Titolo Scatto</label>
                        <input
                          type="text"
                          className="field-input dev-input-sm"
                          value={photo.title}
                          onChange={(e) => setByPath(`gallerySection.items.${idx}.title`, e.target.value)}
                        />
                      </div>
                      <div className="dev-field">
                        <label className="dev-label">Categoria</label>
                        <select
                          className="field-select dev-input-sm"
                          value={photo.category}
                          onChange={(e) =>
                            setByPath(`gallerySection.items.${idx}.category`, e.target.value as GalleryCategoryId)
                          }
                        >
                          <option value="allevamento">Allevamento</option>
                          <option value="fiere">Fiere &amp; Stand</option>
                          <option value="terrari">Terrari &amp; Setup</option>
                        </select>
                      </div>
                    </div>

                    <div className="dev-grid-2">
                      <div className="dev-field">
                        <label className="dev-label">Luogo / Evento</label>
                        <input
                          type="text"
                          className="field-input dev-input-sm"
                          value={photo.location}
                          onChange={(e) => setByPath(`gallerySection.items.${idx}.location`, e.target.value)}
                        />
                      </div>
                      <div className="dev-field">
                        <label className="dev-label">Data / Tag</label>
                        <input
                          type="text"
                          className="field-input dev-input-sm"
                          value={photo.date}
                          onChange={(e) => setByPath(`gallerySection.items.${idx}.date`, e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="dev-field">
                      <label className="dev-label">Didascalia</label>
                      <textarea
                        rows={2}
                        className="dev-textarea"
                        value={photo.caption}
                        onChange={(e) => setByPath(`gallerySection.items.${idx}.caption`, e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
};
