import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CategoryId,
  PedigreeAncestor,
  Product,
  ProductPedigree,
  ProductVariant,
} from '../../data/catalog';
import { useSiteContent } from '../../context/SiteContentContext';
import { breederToPedigreeAncestor, resolveProductPedigreeFromDb } from '../../utils/genealogy';
import { BreederSearchSelect } from './BreederSearchSelect';

type PedigreeSlotKey =
  | 'sire'
  | 'dame'
  | 'paternalGrandsire'
  | 'paternalGranddame'
  | 'maternalGrandsire'
  | 'maternalGranddame';

const PEDIGREE_SLOTS: { key: PedigreeSlotKey; label: string; sex: 'M' | 'F' }[] = [
  { key: 'sire', label: '♂ Padre (Sire)', sex: 'M' },
  { key: 'dame', label: '♀ Madre (Dame)', sex: 'F' },
  { key: 'paternalGrandsire', label: '♂ Nonno Paterno', sex: 'M' },
  { key: 'paternalGranddame', label: '♀ Nonna Paterna', sex: 'F' },
  { key: 'maternalGrandsire', label: '♂ Nonno Materno', sex: 'M' },
  { key: 'maternalGranddame', label: '♀ Nonna Materna', sex: 'F' },
];

type ProductCategory = Exclude<CategoryId, 'all'>;

const PRESET_BADGES = [
  'SPEDIZIONE 24/48H',
  'HOLDBACK QUALITY',
  'SOLO RITIRO / FIERA',
  'CONSEGNA IN FIERA',
  'CB 2026',
  'OFFERTA',
  'BEST SELLER',
  'FORMULA CASTRO’S',
  'BIOATTIVO',
  'IN ARRIVO',
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function createBlankProduct(categories: { id: CategoryId; label: string }[]): Product {
  const defaultCat = categories.find((c) => c.id === 'ciliatus') ?? { id: 'ciliatus' as const, label: 'Ciliatus' };
  const stamp = Date.now().toString(36);
  return {
    id: `prodotto-${stamp}`,
    slug: `nuovo-prodotto-${stamp}`,
    name: '',
    scientificName: '',
    macroCategory: 'rettili',
    category: 'ciliatus',
    categoryLabel: defaultCat.label,
    price: 0,
    image: '/assets/products/chahoua-red.jpg',
    badges: ['CB 2026'],
    isVertebrate: true,
    shippable: false,
    status: 'available',
    featured: false,
    shortDescription: '',
    description: '',
    lineage: '',
    care: {
      temp: '22°C – 26°C',
      humidity: '60% – 75%',
      adultSize: '18 – 22 cm',
      terrariumSize: '45×45×60 cm',
      difficulty: 'Principiante',
      habitat: 'Arboreo / Terrario Verticale',
    },
    variants: [],
  };
}

export const ProductEditorTab: React.FC = () => {
  const { content, updateContent, editingProductId, setEditingProductId, openImagePicker } = useSiteContent();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<CategoryId>('all');
  const [draft, setDraft] = useState<Product | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [badgeInput, setBadgeInput] = useState('');
  const [includeCare, setIncludeCare] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<'basics' | 'media' | 'care' | 'extras' | 'pedigree' | null>('basics');

  const toggleFormSection = (sec: 'basics' | 'media' | 'care' | 'extras' | 'pedigree') => {
    setOpenSection((prev) => (prev === sec ? null : sec));
  };

  const productCategories = useMemo(
    () =>
      content.categories.filter(
        (c): c is (typeof content.categories)[number] & { id: ProductCategory } => c.id !== 'all',
      ),
    [content.categories],
  );

  // Sync when triggered externally (e.g. clicking "Modifica" on a product card or "+ Nuovo Prodotto")
  useEffect(() => {
    if (!editingProductId) return;
    if (editingProductId === '__NEW__') {
      const fresh = createBlankProduct(content.categories);
      setDraft(fresh);
      setIncludeCare(true);
      setIsCreatingNew(true);
      setFormError(null);
      setOpenSection('basics');
      return;
    }
    const found = content.products.find((p) => p.id === editingProductId);
    if (found) {
      setDraft(JSON.parse(JSON.stringify(found)) as Product);
      setIncludeCare(Boolean(found.care));
      setIsCreatingNew(false);
      setFormError(null);
      setOpenSection('basics');
    }
  }, [editingProductId, content.products, content.categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return content.products.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.scientificName} ${p.categoryLabel} ${p.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [content.products, catFilter, search]);

  const startCreate = () => {
    setEditingProductId('__NEW__');
  };

  const startEdit = (product: Product) => {
    setEditingProductId(product.id);
  };

  const closeForm = () => {
    setDraft(null);
    setEditingProductId(null);
    setIsCreatingNew(false);
    setFormError(null);
  };

  const updateDraft = (patch: Partial<Product>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      // If editing an existing product, live-sync immediately to the catalog!
      if (!isCreatingNew) {
        const cleaned = sanitizeProductForStore(next, includeCare);
        updateContent((site) => ({
          ...site,
          products: site.products.map((p) => (p.id === cleaned.id ? cleaned : p)),
        }));
      }
      return next;
    });
  };

  const sanitizeProductForStore = (prod: Product, withCare: boolean): Product => {
    const cleaned: Product = {
      ...prod,
      slug: prod.slug.trim() || slugify(prod.name) || prod.id,
      price: Number.isFinite(Number(prod.price)) ? Number(prod.price) : 0,
      badges: prod.badges.map((b) => b.trim()).filter(Boolean),
    };
    if (!prod.compareAtPrice || Number(prod.compareAtPrice) <= 0) {
      delete cleaned.compareAtPrice;
    } else {
      cleaned.compareAtPrice = Number(prod.compareAtPrice);
    }
    if (!prod.lineage?.trim()) {
      delete cleaned.lineage;
    }
    if (!withCare) {
      delete cleaned.care;
    } else if (!cleaned.care) {
      cleaned.care = {
        temp: '22°C – 26°C',
        humidity: '60% – 75%',
        difficulty: 'Principiante',
        habitat: 'Terrario Naturalistico',
      };
    }
    if (!prod.variants || prod.variants.length === 0) {
      delete cleaned.variants;
    } else {
      cleaned.variants = prod.variants
        .filter((v) => v.label.trim())
        .map((v, idx) => ({
          id: v.id.trim() || `var-${idx + 1}`,
          label: v.label.trim(),
          price: Number.isFinite(Number(v.price)) ? Number(v.price) : 0,
          ...(v.compareAtPrice && Number(v.compareAtPrice) > 0 ? { compareAtPrice: Number(v.compareAtPrice) } : {}),
        }));
      if (cleaned.variants.length === 0) delete cleaned.variants;
    }
    return cleaned;
  };

  const handleToggleCare = (enabled: boolean) => {
    setIncludeCare(enabled);
    if (!draft) return;
    const nextCare = enabled
      ? draft.care ?? {
          temp: '22°C – 26°C',
          humidity: '60% – 75%',
          difficulty: 'Principiante',
          habitat: 'Terrario Naturalistico',
        }
      : undefined;
    const next = { ...draft, care: nextCare };
    setDraft(next);
    if (!isCreatingNew) {
      const cleaned = sanitizeProductForStore(next, enabled);
      updateContent((site) => ({
        ...site,
        products: site.products.map((p) => (p.id === cleaned.id ? cleaned : p)),
      }));
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!draft.name.trim()) {
      setFormError('Inserisci il nome del prodotto.');
      return;
    }
    const baseSlug = slugify(draft.name) || `prodotto-${Date.now().toString(36)}`;
    const existingIds = new Set(content.products.map((p) => p.id));
    let finalId = baseSlug;
    let suffix = 2;
    while (existingIds.has(finalId)) {
      finalId = `${baseSlug}-${suffix++}`;
    }

    const finalProduct = sanitizeProductForStore(
      {
        ...draft,
        id: finalId,
        slug: draft.slug.trim() || finalId,
      },
      includeCare,
    );

    updateContent((site) => ({
      ...site,
      products: [finalProduct, ...site.products],
    }));

    setIsCreatingNew(false);
    setEditingProductId(finalProduct.id);
    setDraft(finalProduct);
    setFormError(null);
  };

  const handleDuplicate = (product: Product) => {
    const copyId = `${product.id}-copia-${Date.now().toString(36).slice(-4)}`;
    const clone: Product = {
      ...(JSON.parse(JSON.stringify(product)) as Product),
      id: copyId,
      slug: `${product.slug}-copia`,
      name: `${product.name} (Copia)`,
    };
    updateContent((site) => {
      const idx = site.products.findIndex((p) => p.id === product.id);
      const next = [...site.products];
      next.splice(idx >= 0 ? idx + 1 : 0, 0, clone);
      return { ...site, products: next };
    });
    setEditingProductId(clone.id);
  };

  const handleDelete = (product: Product) => {
    if (!window.confirm(`Eliminare "${product.name}" dal catalogo?`)) return;
    updateContent((site) => ({
      ...site,
      products: site.products.filter((p) => p.id !== product.id),
    }));
    if (draft?.id === product.id) closeForm();
  };

  const handleMove = (id: string, dir: -1 | 1) => {
    updateContent((site) => {
      const idx = site.products.findIndex((p) => p.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= site.products.length) return site;
      const next = [...site.products];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return { ...site, products: next };
    });
  };

  const handleToggleFeatured = (product: Product) => {
    updateContent((site) => ({
      ...site,
      products: site.products.map((p) => (p.id === product.id ? { ...p, featured: !p.featured } : p)),
    }));
  };

  const addBadge = (raw: string) => {
    if (!draft) return;
    const clean = raw.trim().toUpperCase();
    if (!clean || draft.badges.includes(clean)) return;
    updateDraft({ badges: [...draft.badges, clean] });
    setBadgeInput('');
  };

  const removeBadge = (badge: string) => {
    if (!draft) return;
    updateDraft({ badges: draft.badges.filter((b) => b !== badge) });
  };

  const addVariant = () => {
    if (!draft) return;
    const list = draft.variants ?? [];
    const nextVar: ProductVariant = {
      id: `var-${Date.now().toString(36).slice(-4)}`,
      label: `Opzione ${list.length + 1}`,
      price: draft.price || 10,
    };
    updateDraft({ variants: [...list, nextVar] });
  };

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    if (!draft) return;
    const list = [...(draft.variants ?? [])];
    list[idx] = { ...list[idx], ...patch };
    updateDraft({ variants: list });
  };

  const removeVariant = (idx: number) => {
    if (!draft) return;
    const list = [...(draft.variants ?? [])];
    list.splice(idx, 1);
    updateDraft({ variants: list });
  };

  const updatePedigreeField = (patch: Partial<ProductPedigree>) => {
    if (!draft) return;
    updateDraft({
      pedigree: {
        ...(draft.pedigree ?? {}),
        ...patch,
      },
    });
  };

  const updatePedigreeAncestor = (slot: PedigreeSlotKey, defaultSex: 'M' | 'F', patch: Partial<PedigreeAncestor>) => {
    if (!draft) return;
    const prevPed = draft.pedigree ?? {};
    const prevNode = prevPed[slot] ?? { name: '', morph: '', sex: defaultSex };
    updateDraft({
      pedigree: {
        ...prevPed,
        [slot]: { ...prevNode, ...patch },
      },
    });
  };

  const assignBreederToPedigree = (role: 'sire' | 'dame', picked: (typeof content.breedersShowcase.breeders)[number] | null) => {
    if (!draft) return;
    const prevPed = draft.pedigree ?? {};
    if (!picked) {
      updateDraft({
        pedigree: {
          ...prevPed,
          ...(role === 'sire'
            ? { sireId: undefined, sire: prevPed.sire ? { ...prevPed.sire, breederId: undefined } : undefined }
            : { dameId: undefined, dame: prevPed.dame ? { ...prevPed.dame, breederId: undefined } : undefined }),
        },
      });
      return;
    }

    const basePed: ProductPedigree = {
      ...prevPed,
      ...(role === 'sire'
        ? { sireId: picked.id, sire: breederToPedigreeAncestor(picked) }
        : { dameId: picked.id, dame: breederToPedigreeAncestor(picked) }),
    };
    const resolved = resolveProductPedigreeFromDb(basePed, content.breedersShowcase.breeders);
    updateDraft({ pedigree: resolved });
  };

  // FORM VIEW (Create or Edit Product — Compact Collapsible Sections)
  if (draft) {
    const showPedigreeSection =
      draft.macroCategory === 'rettili' ||
      draft.category === 'ciliatus' ||
      draft.category === 'chahoua' ||
      draft.category === 'leopardini' ||
      draft.category === 'lugubris' ||
      Boolean(draft.pedigree);
    const totalPhotos = (draft.image ? 1 : 0) + (draft.gallery?.length ?? 0);
    const filledPedigreeCount = PEDIGREE_SLOTS.filter((s) => {
      const n = draft.pedigree?.[s.key];
      return Boolean(n && (n.name || n.morph || n.image));
    }).length;

    return (
      <form className="dev-form-stack" onSubmit={handleCreateSubmit}>
        <div className="dev-sub-bar dev-product-edit-bar">
          <button type="button" className="btn btn-outline btn-sm v2-btn-rounded" onClick={closeForm}>
            <ArrowLeft size={14} /> Lista Prodotti
          </button>
          <div style={{ display: 'flex', gap: '6px' }}>
            {!isCreatingNew && (
              <>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm v2-btn-rounded"
                  onClick={() => handleDuplicate(draft)}
                  title="Duplica prodotto"
                >
                  <Copy size={13} /> Duplica
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm v2-btn-rounded dev-btn-danger"
                  onClick={() => handleDelete(draft)}
                  title="Elimina prodotto"
                >
                  <Trash2 size={13} />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Compact Live Summary Header */}
        <div className="dev-section-card dev-product-summary-card">
          <img
            src={draft.image || '/assets/logo-new.png'}
            alt={draft.name || 'Nuovo prodotto'}
            className="dev-product-summary-thumb"
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="dev-product-summary-title">
              {isCreatingNew ? 'Nuovo Prodotto nel Catalogo' : draft.name || draft.id}
            </div>
            <div className="dev-product-summary-meta">
              <span>{draft.categoryLabel}</span>
              <span>•</span>
              <span className="font-mono" style={{ color: 'var(--crimson-text)', fontWeight: 700 }}>
                €{draft.price.toFixed(2).replace('.', ',')}
              </span>
              {!isCreatingNew && (
                <>
                  <span>•</span>
                  <span style={{ color: '#34d399' }}>Anteprima live attiva</span>
                </>
              )}
            </div>
          </div>
        </div>

        {formError && <div className="dev-alert-error">{formError}</div>}

        {/* 1. BASICS: Name, Category, Price, Flags, Descriptions */}
        <div className={`dev-accordion ${openSection === 'basics' ? 'open' : ''}`}>
          <button type="button" className="dev-accordion-head" onClick={() => toggleFormSection('basics')}>
            <div>
              <div className="dev-accordion-title">1. Info Principali, Prezzo &amp; Descrizione</div>
              <div className="dev-accordion-sub">
                Nome, categoria, prezzo €{draft.price.toFixed(2).replace('.', ',')}, stato e testi
              </div>
            </div>
            {openSection === 'basics' ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
          {openSection === 'basics' && (
            <div className="dev-accordion-body">
              <div className="dev-field">
                <label className="dev-label">Nome Prodotto *</label>
                <input
                  type="text"
                  required
                  className="field-input dev-input-sm"
                  placeholder="es. Rhacodactylus auriculatus Orange Blotch 2026"
                  value={draft.name}
                  onChange={(e) =>
                    updateDraft({
                      name: e.target.value,
                      ...(isCreatingNew ? { slug: slugify(e.target.value) } : {}),
                    })
                  }
                />
              </div>

              <div className="dev-field">
                <label className="dev-label">Nome Scientifico / Sottotitolo</label>
                <input
                  type="text"
                  className="field-input dev-input-sm"
                  placeholder="es. Rhacodactylus auriculatus"
                  value={draft.scientificName}
                  onChange={(e) => updateDraft({ scientificName: e.target.value })}
                />
              </div>

              <div className="dev-grid-2">
                <div className="dev-field">
                  <label className="dev-label">Sottocategoria (Macro → Sottocategoria)</label>
                  <select
                    className="field-select dev-input-sm"
                    value={draft.category}
                    onChange={(e) => {
                      const catId = e.target.value as ProductCategory;
                      const catObj = productCategories.find((c) => c.id === catId);
                      const isVert = catObj?.macroId === 'rettili' || catId === 'poecilidi';
                      updateDraft({
                        macroCategory: catObj?.macroId ?? draft.macroCategory,
                        category: catId,
                        categoryLabel: catObj?.label ?? draft.categoryLabel,
                        ...(isCreatingNew ? { isVertebrate: isVert, shippable: !isVert } : {}),
                      });
                    }}
                  >
                    {content.macroCategories.map((macro) => {
                      const subs = productCategories.filter((c) => c.macroId === macro.id);
                      if (subs.length === 0) return null;
                      return (
                        <optgroup key={macro.id} label={macro.label}>
                          {subs.map((c) => (
                            <option key={c.id} value={c.id}>
                              {macro.label} → {c.label}
                            </option>
                          ))}
                        </optgroup>
                      );
                    })}
                  </select>
                </div>

                <div className="dev-field">
                  <label className="dev-label">Stato Disponibilità</label>
                  <select
                    className="field-select dev-input-sm"
                    value={draft.status}
                    onChange={(e) => updateDraft({ status: e.target.value as Product['status'] })}
                  >
                    <option value="available">Disponibile</option>
                    <option value="preorder">Pre-ordine</option>
                    <option value="incoming">In arrivo</option>
                  </select>
                </div>
              </div>

              <div className="dev-grid-2">
                <div className="dev-field">
                  <label className="dev-label">Prezzo (€) *</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    className="field-input dev-input-sm"
                    value={draft.price}
                    onChange={(e) => updateDraft({ price: parseFloat(e.target.value) || 0 })}
                  />
                </div>

                <div className="dev-field">
                  <label className="dev-label">Prezzo Barrato / Vecchio (€)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    className="field-input dev-input-sm"
                    placeholder="Opzionale"
                    value={draft.compareAtPrice ?? ''}
                    onChange={(e) =>
                      updateDraft({
                        compareAtPrice: e.target.value ? parseFloat(e.target.value) : undefined,
                      })
                    }
                  />
                </div>
              </div>

              <div className="dev-check-row">
                <label className="dev-check">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.featured)}
                    onChange={(e) => updateDraft({ featured: e.target.checked })}
                  />
                  <span>In Evidenza (Featured)</span>
                </label>
                <label className="dev-check">
                  <input
                    type="checkbox"
                    checked={draft.isVertebrate}
                    onChange={(e) => updateDraft({ isVertebrate: e.target.checked, shippable: !e.target.checked })}
                  />
                  <span>Vertebrato (Solo Ritiro/Fiera)</span>
                </label>
                <label className="dev-check">
                  <input
                    type="checkbox"
                    checked={draft.shippable}
                    onChange={(e) => updateDraft({ shippable: e.target.checked })}
                  />
                  <span>Spedibile 24/48h</span>
                </label>
              </div>

              <div className="dev-field">
                <label className="dev-label">Descrizione Breve (Card Catalogo)</label>
                <textarea
                  rows={2}
                  className="dev-textarea"
                  placeholder="Breve riassunto visibile nella card..."
                  value={draft.shortDescription}
                  onChange={(e) => updateDraft({ shortDescription: e.target.value })}
                />
              </div>

              <div className="dev-field">
                <label className="dev-label">Descrizione Completa (Scheda Prodotto)</label>
                <textarea
                  rows={4}
                  className="dev-textarea"
                  placeholder="Descrizione dettagliata, dieta, note di consegna..."
                  value={draft.description}
                  onChange={(e) => updateDraft({ description: e.target.value })}
                />
              </div>

              <div className="dev-field">
                <label className="dev-label">Genetica / Linea (Opzionale)</label>
                <input
                  type="text"
                  className="field-input dev-input-sm"
                  placeholder="es. Ferdinand Zuurmond Bloodline..."
                  value={draft.lineage ?? ''}
                  onChange={(e) => updateDraft({ lineage: e.target.value })}
                />
              </div>
            </div>
          )}
        </div>

        {/* 2. MEDIA: Main Image & Multi-Photo Carousel */}
        <div className={`dev-accordion ${openSection === 'media' ? 'open' : ''}`}>
          <button type="button" className="dev-accordion-head" onClick={() => toggleFormSection('media')}>
            <div>
              <div className="dev-accordion-title">2. Foto Principale &amp; Galleria Carosello</div>
              <div className="dev-accordion-sub">
                {totalPhotos} {totalPhotos === 1 ? 'foto attiva' : 'foto attive'} nella scheda prodotto
              </div>
            </div>
            {openSection === 'media' ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
          {openSection === 'media' && (
            <div className="dev-accordion-body">
              <div className="dev-image-field">
                <img src={draft.image || '/assets/logo-new.png'} alt={draft.name} className="dev-image-preview" />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm v2-btn-rounded"
                    onClick={() =>
                      openImagePicker({
                        label: `Foto Prodotto: ${draft.name || 'Nuovo Prodotto'}`,
                        currentUrl: draft.image,
                        onSelect: (newUrl) => updateDraft({ image: newUrl }),
                      })
                    }
                  >
                    <ImagePlus size={14} /> Carica / Scegli Immagine Principale
                  </button>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    placeholder="/assets/products/..."
                    value={draft.image}
                    onChange={(e) => updateDraft({ image: e.target.value })}
                  />
                </div>
              </div>

              <div className="dev-field" style={{ marginTop: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <label className="dev-label" style={{ margin: 0 }}>
                    Galleria Foto Carosello ({(draft.gallery ?? []).length} extra)
                  </label>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm v2-btn-rounded"
                    style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                    onClick={() =>
                      openImagePicker({
                        label: `Aggiungi Foto al Carosello: ${draft.name || 'Prodotto'}`,
                        currentUrl: draft.image,
                        onSelect: (newUrl) => {
                          const prev = draft.gallery ?? [];
                          if (!prev.includes(newUrl) && newUrl !== draft.image) {
                            updateDraft({ gallery: [...prev, newUrl] });
                          }
                        },
                      })
                    }
                  >
                    <Plus size={12} /> Aggiungi Foto
                  </button>
                </div>
                {(draft.gallery ?? []).length > 0 ? (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {(draft.gallery ?? []).map((url, idx) => (
                      <div key={`${url}-${idx}`} style={{ position: 'relative', width: '62px', height: '62px' }}>
                        <img
                          src={url}
                          alt={`Foto ${idx + 2}`}
                          loading="lazy"
                          decoding="async"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            borderRadius: '10px',
                            border: '1px solid rgba(255,255,255,0.16)',
                          }}
                        />
                        <button
                          type="button"
                          aria-label="Rimuovi foto"
                          onClick={() =>
                            updateDraft({
                              gallery: (draft.gallery ?? []).filter((_, i) => i !== idx),
                            })
                          }
                          style={{
                            position: 'absolute',
                            top: '-6px',
                            right: '-6px',
                            width: '20px',
                            height: '20px',
                            borderRadius: '999px',
                            background: 'var(--crimson)',
                            border: '1px solid #fff',
                            color: '#fff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          <X size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="dev-hint" style={{ margin: 0 }}>
                    Opzionale: aggiungi altre foto dell&apos;esemplare per attivare il carosello nella scheda prodotto.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 3. CARE SPECS */}
        <div className={`dev-accordion ${openSection === 'care' ? 'open' : ''}`}>
          <button type="button" className="dev-accordion-head" onClick={() => toggleFormSection('care')}>
            <div>
              <div className="dev-accordion-title">3. Parametri di Allevamento / Cura</div>
              <div className="dev-accordion-sub">
                {includeCare && draft.care
                  ? `${draft.care.difficulty} · ${draft.care.temp} · ${draft.care.humidity}`
                  : 'Scheda stabulazione disattivata'}
              </div>
            </div>
            {openSection === 'care' ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
          {openSection === 'care' && (
            <div className="dev-accordion-body">
              <label className="dev-check" style={{ marginBottom: '8px' }}>
                <input
                  type="checkbox"
                  checked={includeCare}
                  onChange={(e) => handleToggleCare(e.target.checked)}
                />
                <span>Mostra scheda stabulazione / care sul sito</span>
              </label>

              {includeCare && draft.care && (
                <div className="dev-grid-2">
                  <div className="dev-field">
                    <label className="dev-label">Temperatura</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={draft.care.temp}
                      onChange={(e) => updateDraft({ care: { ...draft.care!, temp: e.target.value } })}
                    />
                  </div>
                  <div className="dev-field">
                    <label className="dev-label">Umidità</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={draft.care.humidity}
                      onChange={(e) => updateDraft({ care: { ...draft.care!, humidity: e.target.value } })}
                    />
                  </div>
                  <div className="dev-field">
                    <label className="dev-label">Dimensioni Adulto (cm)</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      placeholder="es. 20 – 24 cm"
                      value={draft.care.adultSize ?? ''}
                      onChange={(e) => updateDraft({ care: { ...draft.care!, adultSize: e.target.value } })}
                    />
                  </div>
                  <div className="dev-field">
                    <label className="dev-label">Terrario / Box Min.</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      placeholder="es. 45×45×60 cm"
                      value={draft.care.terrariumSize ?? ''}
                      onChange={(e) => updateDraft({ care: { ...draft.care!, terrariumSize: e.target.value } })}
                    />
                  </div>
                  <div className="dev-field">
                    <label className="dev-label">Difficoltà</label>
                    <select
                      className="field-select dev-input-sm"
                      value={draft.care.difficulty}
                      onChange={(e) =>
                        updateDraft({
                          care: {
                            ...draft.care!,
                            difficulty: e.target.value as 'Principiante' | 'Intermedio' | 'Esperto',
                          },
                        })
                      }
                    >
                      <option value="Principiante">Principiante</option>
                      <option value="Intermedio">Intermedio</option>
                      <option value="Esperto">Esperto</option>
                    </select>
                  </div>
                  <div className="dev-field">
                    <label className="dev-label">Habitat</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={draft.care.habitat}
                      onChange={(e) => updateDraft({ care: { ...draft.care!, habitat: e.target.value } })}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 4. BADGES & VARIANTS */}
        <div className={`dev-accordion ${openSection === 'extras' ? 'open' : ''}`}>
          <button type="button" className="dev-accordion-head" onClick={() => toggleFormSection('extras')}>
            <div>
              <div className="dev-accordion-title">4. Badge &amp; Varianti / Formati</div>
              <div className="dev-accordion-sub">
                {draft.badges.length} badge · {(draft.variants ?? []).length} varianti di prezzo
              </div>
            </div>
            {openSection === 'extras' ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
          {openSection === 'extras' && (
            <div className="dev-accordion-body">
              <div className="dev-sub-card">
                <div className="dev-card-title">Badge &amp; Etichette</div>
                <div className="dev-badge-list">
                  {draft.badges.map((b) => (
                    <span key={b} className="dev-tag-chip">
                      {b}
                      <button type="button" onClick={() => removeBadge(b)} aria-label={`Rimuovi ${b}`}>
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    style={{ flex: 1 }}
                    placeholder="Aggiungi badge personalizzato..."
                    value={badgeInput}
                    onChange={(e) => setBadgeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addBadge(badgeInput);
                      }
                    }}
                  />
                  <button type="button" className="btn btn-outline btn-sm v2-btn-rounded" onClick={() => addBadge(badgeInput)}>
                    <Plus size={14} /> Aggiungi
                  </button>
                </div>
                <div className="dev-preset-badges">
                  {PRESET_BADGES.map((pb) => (
                    <button key={pb} type="button" className="dev-preset-pill" onClick={() => addBadge(pb)}>
                      + {pb}
                    </button>
                  ))}
                </div>
              </div>

              <div className="dev-sub-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <div className="dev-card-title" style={{ margin: 0 }}>
                    Varianti / Formati (Opzionale)
                  </div>
                  <button type="button" className="btn btn-outline btn-sm v2-btn-rounded" onClick={addVariant}>
                    <Plus size={13} /> Aggiungi Variante
                  </button>
                </div>

                {(draft.variants ?? []).length === 0 ? (
                  <div className="dev-hint" style={{ margin: 0 }}>
                    Nessuna variante configurata: verrà usato il prezzo base singolo.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                    {(draft.variants ?? []).map((v, idx) => (
                      <div key={v.id} className="dev-variant-row">
                        <input
                          type="text"
                          className="field-input dev-input-sm"
                          style={{ flex: 2 }}
                          placeholder="Etichetta es. 3 Esemplari"
                          value={v.label}
                          onChange={(e) => updateVariant(idx, { label: e.target.value })}
                        />
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          className="field-input dev-input-sm"
                          style={{ width: '90px' }}
                          placeholder="€"
                          value={v.price}
                          onChange={(e) => updateVariant(idx, { price: parseFloat(e.target.value) || 0 })}
                        />
                        <button
                          type="button"
                          className="icon-btn dev-btn-danger"
                          style={{ width: '34px', height: '34px' }}
                          onClick={() => removeVariant(idx)}
                          aria-label="Rimuovi variante"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 5. PEDIGREE TREE (Reptiles / Pedigree Specimens) */}
        {showPedigreeSection && (
          <div className={`dev-accordion ${openSection === 'pedigree' ? 'open' : ''}`}>
            <button type="button" className="dev-accordion-head" onClick={() => toggleFormSection('pedigree')}>
              <div>
                <div className="dev-accordion-title">5. Albero Genealogico (Pedigree Completo)</div>
                <div className="dev-accordion-sub">
                  {filledPedigreeCount}/6 antenati compilati{draft.pedigree?.code ? ` · Cod. ${draft.pedigree.code}` : ''}
                </div>
              </div>
              {openSection === 'pedigree' ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            {openSection === 'pedigree' && (
              <div className="dev-accordion-body">
                <div className="dev-sub-card">
                  <div className="dev-card-title">Autocompilazione Rapida dal Database Riproduttori</div>
                  <div className="dev-hint" style={{ margin: '0 0 8px' }}>
                    Scegli Padre e Madre dal Database: compila automaticamente genitori, foto e tutti i 4 nonni collegati!
                  </div>
                  {!draft.pedigree?.isParthenogenetic && (
                    <div className="dev-field">
                      <label className="dev-label" style={{ color: '#93c5fd' }}>
                        ♂ Padre (Sire) dal Database
                      </label>
                      <BreederSearchSelect
                        breeders={content.breedersShowcase.breeders.filter((b) => b.sex === 'M' || b.sex === 'U')}
                        selectedId={draft.pedigree?.sireId || draft.pedigree?.sire?.breederId}
                        accent="sire"
                        placeholder="Seleziona Padre dal Database Riproduttori..."
                        emptyLabel="Nessun collegamento DB (compila sotto manualmente)"
                        onSelect={(picked) => assignBreederToPedigree('sire', picked)}
                      />
                    </div>
                  )}
                  <div className="dev-field">
                    <label className="dev-label" style={{ color: '#f9a8d4' }}>
                      ♀ Madre (Dame) dal Database
                    </label>
                    <BreederSearchSelect
                      breeders={content.breedersShowcase.breeders.filter((b) => b.sex === 'F' || b.sex === 'U')}
                      selectedId={draft.pedigree?.dameId || draft.pedigree?.dame?.breederId}
                      accent="dame"
                      placeholder="Seleziona Madre dal Database Riproduttori..."
                      emptyLabel="Nessun collegamento DB (compila sotto manualmente)"
                      onSelect={(picked) => assignBreederToPedigree('dame', picked)}
                    />
                  </div>
                </div>

                <div className="dev-hint" style={{ margin: 0 }}>
                  Puoi sempre personalizzare manualmente foto o note dei singoli antenati qui sotto.
                </div>
                <div className="dev-grid-2">
                  <div className="dev-field">
                    <label className="dev-label">Codice Esemplare</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      placeholder="es. BxC04-25"
                      value={draft.pedigree?.code ?? ''}
                      onChange={(e) => updatePedigreeField({ code: e.target.value })}
                    />
                  </div>
                  <div className="dev-field" style={{ justifyContent: 'flex-end' }}>
                    <label className="dev-check" style={{ marginTop: '18px' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(draft.pedigree?.isParthenogenetic)}
                        onChange={(e) => updatePedigreeField({ isParthenogenetic: e.target.checked })}
                      />
                      <span>Specie Partenogenetica</span>
                    </label>
                  </div>
                </div>
                <div className="dev-field">
                  <label className="dev-label">Nota Generazioni / Linea</label>
                  <input
                    type="text"
                    className="field-input dev-input-sm"
                    placeholder="es. 3 Generazioni Tracciate · Linea Zuurmond"
                    value={draft.pedigree?.generationNote ?? ''}
                    onChange={(e) => updatePedigreeField({ generationNote: e.target.value })}
                  />
                </div>

                {PEDIGREE_SLOTS.filter(
                  (s) => !draft.pedigree?.isParthenogenetic || s.key === 'dame' || s.key === 'maternalGranddame',
                ).map((slot) => {
                  const node = draft.pedigree?.[slot.key];
                  return (
                    <div key={slot.key} className="dev-sub-card">
                      <div className="dev-card-title">{slot.label}</div>
                      <div className="dev-image-field">
                        {node?.image ? (
                          <img src={node.image} alt={slot.label} className="dev-image-preview" loading="lazy" decoding="async" />
                        ) : (
                          <div className="dev-image-preview dev-image-empty">
                            <ImagePlus size={16} />
                          </div>
                        )}
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm v2-btn-rounded"
                            onClick={() =>
                              openImagePicker({
                                label: `${draft.name || 'Rettile'} — ${slot.label}`,
                                currentUrl: node?.image ?? '',
                                onSelect: (newUrl) => updatePedigreeAncestor(slot.key, slot.sex, { image: newUrl }),
                              })
                            }
                          >
                            <ImagePlus size={13} /> {node?.image ? 'Cambia Foto' : 'Carica Foto'}
                          </button>
                          <input
                            type="text"
                            className="field-input dev-input-sm"
                            placeholder="URL foto (opzionale)"
                            value={node?.image ?? ''}
                            onChange={(e) => updatePedigreeAncestor(slot.key, slot.sex, { image: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="dev-grid-2">
                        <div className="dev-field">
                          <label className="dev-label">Nome / Codice</label>
                          <input
                            type="text"
                            className="field-input dev-input-sm"
                            value={node?.name ?? ''}
                            onChange={(e) => updatePedigreeAncestor(slot.key, slot.sex, { name: e.target.value })}
                          />
                        </div>
                        <div className="dev-field">
                          <label className="dev-label">Anno CB</label>
                          <input
                            type="text"
                            className="field-input dev-input-sm"
                            placeholder="es. CB 2021"
                            value={node?.year ?? ''}
                            onChange={(e) => updatePedigreeAncestor(slot.key, slot.sex, { year: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="dev-grid-2">
                        <div className="dev-field">
                          <label className="dev-label">Morph / Linea</label>
                          <input
                            type="text"
                            className="field-input dev-input-sm"
                            value={node?.morph ?? ''}
                            onChange={(e) => updatePedigreeAncestor(slot.key, slot.sex, { morph: e.target.value })}
                          />
                        </div>
                        <div className="dev-field">
                          <label className="dev-label">Note (Opzionale)</label>
                          <input
                            type="text"
                            className="field-input dev-input-sm"
                            value={node?.notes ?? ''}
                            onChange={(e) => updatePedigreeAncestor(slot.key, slot.sex, { notes: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {isCreatingNew && (
          <button type="submit" className="btn btn-primary btn-full v2-btn-rounded">
            <Plus size={16} /> Aggiungi Prodotto al Catalogo
          </button>
        )}
      </form>
    );
  }

  // PRODUCT LIST VIEW
  return (
    <div className="dev-form-stack">
      <div className="dev-list-controls">
        <button type="button" className="btn btn-primary btn-full" onClick={startCreate}>
          <Plus size={16} /> Aggiungi Nuovo Prodotto
        </button>

        <div className="dev-grid-2">
          <div className="search-input-wrap">
            <Search size={14} />
            <input
              type="search"
              className="field-input dev-input-sm"
              placeholder="Cerca prodotto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="field-select dev-input-sm"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as CategoryId)}
          >
            {content.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
        {filteredProducts.length} di {content.products.length} prodotti nel catalogo
      </div>

      <div className="dev-product-list">
        {filteredProducts.map((product) => {
          const globalIndex = content.products.findIndex((p) => p.id === product.id);
          return (
            <div key={product.id} className="dev-product-row">
              <img src={product.image} alt={product.name} className="dev-product-thumb" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="dev-product-row-title">{product.name}</div>
                <div className="dev-product-row-meta">
                  <span>{product.categoryLabel}</span>
                  <span>•</span>
                  <span className="font-mono" style={{ color: 'var(--crimson-bright)' }}>
                    €{product.price.toFixed(2).replace('.', ',')}
                  </span>
                </div>
              </div>

              <div className="dev-row-actions">
                <button
                  type="button"
                  className={`dev-mini-icon ${product.featured ? 'active-gold' : ''}`}
                  title={product.featured ? 'Rimuovi da In Evidenza' : 'Metti In Evidenza'}
                  onClick={() => handleToggleFeatured(product)}
                >
                  <Sparkles size={13} />
                </button>
                <button
                  type="button"
                  className="dev-mini-icon"
                  disabled={globalIndex <= 0}
                  title="Sposta su"
                  onClick={() => handleMove(product.id, -1)}
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  className="dev-mini-icon"
                  disabled={globalIndex >= content.products.length - 1}
                  title="Sposta giù"
                  onClick={() => handleMove(product.id, 1)}
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  className="dev-mini-icon"
                  title="Duplica"
                  onClick={() => handleDuplicate(product)}
                >
                  <Copy size={13} />
                </button>
                <button
                  type="button"
                  className="dev-mini-icon active-crimson"
                  title="Modifica prodotto"
                  onClick={() => startEdit(product)}
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  className="dev-mini-icon dev-btn-danger"
                  title="Elimina"
                  onClick={() => handleDelete(product)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
