import React, { useState } from 'react';
import { ChevronDown, ChevronUp, FolderTree, ImagePlus, Plus, Trash2 } from 'lucide-react';
import {
  getProductMacroId,
  type MacroCategoryId,
  type SubcategoryId,
} from '../../data/catalog';
import { useSiteContent } from '../../context/SiteContentContext';

function slugifyId(raw: string): string {
  return (
    raw
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || `cat-${Date.now().toString(36)}`
  );
}

export const CategoriesEditorTab: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const { content, updateContent, openImagePicker } = useSiteContent();
  const [expandedMacro, setExpandedMacro] = useState<string | null>(content.macroCategories[0]?.id ?? null);
  const [newSubMacro, setNewSubMacro] = useState<MacroCategoryId | null>(null);
  const [newSubLabel, setNewSubLabel] = useState('');
  const [newSubSubtitle, setNewSubSubtitle] = useState('');

  const updateMacroField = (macroId: MacroCategoryId, field: 'label' | 'labelEn' | 'subtitle' | 'tag' | 'image', value: string) => {
    updateContent((prev) => ({
      ...prev,
      macroCategories: prev.macroCategories.map((m) =>
        m.id === macroId ? { ...m, [field]: value } : m,
      ),
      bento: {
        ...prev.bento,
        items: prev.bento.items.map((item) => {
          if (item.id !== macroId) return item;
          if (field === 'label') return { ...item, title: value };
          if (field === 'subtitle') return { ...item, subtitle: value };
          if (field === 'tag') return { ...item, tag: value };
          if (field === 'image') return { ...item, image: value };
          return item;
        }),
      },
    }));
  };

  const updateSubField = (
    subId: SubcategoryId,
    field: 'label' | 'labelEn' | 'subtitle' | 'image' | 'macroId',
    value: string,
  ) => {
    updateContent((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === subId
          ? {
              ...c,
              [field]: field === 'macroId' ? (value as MacroCategoryId) : value,
            }
          : c,
      ),
      products:
        field === 'label' || field === 'macroId'
          ? prev.products.map((p) => {
              if (p.category !== subId) return p;
              return {
                ...p,
                ...(field === 'label' ? { categoryLabel: value } : {}),
                ...(field === 'macroId' ? { macroCategory: value as MacroCategoryId } : {}),
              };
            })
          : prev.products,
    }));
  };

  const handleCreateSubcategory = (macroId: MacroCategoryId) => {
    const label = newSubLabel.trim();
    if (!label) return;
    const baseId = slugifyId(label);
    const exists = content.categories.some((c) => c.id === baseId);
    const id = (exists ? `${baseId}-${Date.now().toString(36).slice(-3)}` : baseId) as SubcategoryId;
    const macro = content.macroCategories.find((m) => m.id === macroId);

    updateContent((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        {
          id,
          macroId,
          label,
          labelEn: label,
          subtitle: newSubSubtitle.trim() || `Specie e articoli selezionati in ${label}`,
          image: macro?.image || '/assets/banner-arthropods.jpg',
        },
      ],
    }));
    setNewSubLabel('');
    setNewSubSubtitle('');
    setNewSubMacro(null);
    onToast(`Sottocategoria "${label}" aggiunta! Ricorda di salvare.`);
  };

  const handleDeleteSubcategory = (subId: SubcategoryId, label: string) => {
    const linkedCount = content.products.filter((p) => p.category === subId).length;
    if (linkedCount > 0) {
      onToast(`Sposta prima i ${linkedCount} prodotti da "${label}" prima di eliminarla.`);
      return;
    }
    if (!window.confirm(`Eliminare la sottocategoria "${label}"?`)) return;
    updateContent((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== subId),
    }));
    onToast(`Sottocategoria "${label}" rimossa.`);
  };

  return (
    <div className="dev-form-stack">
      <div className="dev-section-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <FolderTree size={16} color="var(--crimson-bright)" />
          <div className="dev-card-title" style={{ margin: 0 }}>
            Gerarchia Categorie ({content.macroCategories.length} Macro · {content.categories.filter((c) => c.id !== 'all').length} Sottocategorie)
          </div>
        </div>
        <p className="dev-hint" style={{ margin: 0 }}>
          Modifica nomi, descrizioni e foto di copertina di ogni Macro-categoria e Sottocategoria. Le modifiche si aggiornano subito in Home, nel menu Shop e nel Catalogo.
        </p>
      </div>

      {content.macroCategories.map((macro) => {
        const isOpen = expandedMacro === macro.id;
        const subs = content.categories.filter((c) => c.id !== 'all' && c.macroId === macro.id);
        const macroProdCount = content.products.filter((p) => getProductMacroId(p) === macro.id).length;

        return (
          <div key={macro.id} className="dev-accordion">
            <button
              type="button"
              className={`dev-accordion-head ${isOpen ? 'open' : ''}`}
              onClick={() => setExpandedMacro(isOpen ? null : macro.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <img
                  src={macro.image}
                  alt={macro.label}
                  style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ textAlign: 'left', minWidth: 0 }}>
                  <div className="dev-accordion-title">{macro.label}</div>
                  <div className="dev-accordion-sub">
                    {subs.length} sottocategorie · {macroProdCount} prodotti
                  </div>
                </div>
              </div>
              {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {isOpen && (
              <div className="dev-accordion-body">
                {/* Macro-category cover & texts */}
                <div className="dev-sub-card">
                  <div className="dev-card-title">Copertina &amp; Testi Macro-categoria (Home)</div>
                  <div className="dev-img-row" style={{ marginBottom: '10px' }}>
                    <img src={macro.image} alt={macro.label} className="dev-img-preview-sm" />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        openImagePicker({
                          label: `Copertina Macro: ${macro.label}`,
                          currentUrl: macro.image,
                          onSelect: (newUrl) => updateMacroField(macro.id, 'image', newUrl),
                        })
                      }
                    >
                      <ImagePlus size={13} /> Cambia Copertina
                    </button>
                  </div>
                  <div className="dev-grid-2">
                    <div className="dev-field">
                      <label className="dev-label">Nome (IT)</label>
                      <input
                        type="text"
                        className="field-input dev-input-sm"
                        value={macro.label}
                        onChange={(e) => updateMacroField(macro.id, 'label', e.target.value)}
                      />
                    </div>
                    <div className="dev-field">
                      <label className="dev-label">Nome (EN)</label>
                      <input
                        type="text"
                        className="field-input dev-input-sm"
                        value={macro.labelEn}
                        onChange={(e) => updateMacroField(macro.id, 'labelEn', e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="dev-field">
                    <label className="dev-label">Descrizione breve in Home</label>
                    <input
                      type="text"
                      className="field-input dev-input-sm"
                      value={macro.subtitle}
                      onChange={(e) => updateMacroField(macro.id, 'subtitle', e.target.value)}
                    />
                  </div>
                </div>

                {/* Subcategories list */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                  <div className="dev-card-title" style={{ margin: 0 }}>
                    Sottocategorie ({subs.length})
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                    onClick={() => {
                      setNewSubMacro(newSubMacro === macro.id ? null : macro.id);
                      setNewSubLabel('');
                      setNewSubSubtitle('');
                    }}
                  >
                    <Plus size={13} /> Nuova Sottocategoria
                  </button>
                </div>

                {newSubMacro === macro.id && (
                  <div className="dev-sub-card" style={{ borderColor: 'rgba(220, 38, 38, 0.45)' }}>
                    <div className="dev-card-title">Aggiungi Sottocategoria in {macro.label}</div>
                    <div className="dev-field">
                      <label className="dev-label">Nome Sottocategoria *</label>
                      <input
                        type="text"
                        className="field-input dev-input-sm"
                        placeholder="es. Serpenti, Caridine, Mantidi..."
                        value={newSubLabel}
                        onChange={(e) => setNewSubLabel(e.target.value)}
                        autoFocus
                      />
                    </div>
                    <div className="dev-field">
                      <label className="dev-label">Descrizione breve</label>
                      <input
                        type="text"
                        className="field-input dev-input-sm"
                        placeholder="Breve sottotitolo visibile nella scheda..."
                        value={newSubSubtitle}
                        onChange={(e) => setNewSubSubtitle(e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!newSubLabel.trim()}
                        onClick={() => handleCreateSubcategory(macro.id)}
                      >
                        Aggiungi
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setNewSubMacro(null)}>
                        Annulla
                      </button>
                    </div>
                  </div>
                )}

                {subs.map((sub) => {
                  const subId = sub.id as SubcategoryId;
                  const subCount = content.products.filter((p) => p.category === subId).length;
                  return (
                    <div key={subId} className="dev-sub-card">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                        <img
                          src={sub.image || macro.image}
                          alt={sub.label}
                          style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{sub.label}</div>
                          <div className="dev-hint" style={{ margin: 0 }}>
                            ID: <code className="font-mono">{subId}</code> · {subCount} prodotti
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                          onClick={() =>
                            openImagePicker({
                              label: `Foto Sottocategoria: ${sub.label}`,
                              currentUrl: sub.image || macro.image,
                              onSelect: (newUrl) => updateSubField(subId, 'image', newUrl),
                            })
                          }
                        >
                          <ImagePlus size={12} /> Foto
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: '30px', height: '30px', color: subCount > 0 ? 'var(--text-muted)' : '#f87171' }}
                          title={subCount > 0 ? 'Sposta prima i prodotti per eliminare' : 'Elimina sottocategoria'}
                          onClick={() => handleDeleteSubcategory(subId, sub.label)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <div className="dev-grid-2">
                        <div className="dev-field">
                          <label className="dev-label">Nome</label>
                          <input
                            type="text"
                            className="field-input dev-input-sm"
                            value={sub.label}
                            onChange={(e) => updateSubField(subId, 'label', e.target.value)}
                          />
                        </div>
                        <div className="dev-field">
                          <label className="dev-label">Macro-categoria</label>
                          <select
                            className="field-select dev-input-sm"
                            value={sub.macroId || macro.id}
                            onChange={(e) => updateSubField(subId, 'macroId', e.target.value)}
                          >
                            {content.macroCategories.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="dev-field" style={{ marginBottom: 0 }}>
                        <label className="dev-label">Descrizione scheda</label>
                        <input
                          type="text"
                          className="field-input dev-input-sm"
                          value={sub.subtitle}
                          onChange={(e) => updateSubField(subId, 'subtitle', e.target.value)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
