import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { getProductMacroId, type MacroCategoryId, type Product } from '../data/catalog';
import { PriceDisplay } from './PriceDisplay';

interface SearchModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

const QUICK_SEARCH_MACROS: { id: MacroCategoryId | 'all'; label: string }[] = [
  { id: 'all', label: 'Tutti' },
  { id: 'rettili', label: 'Rettili' },
  { id: 'aracnidi', label: 'Aracnidi' },
  { id: 'artropodi', label: 'Artropodi' },
  { id: 'acquatici', label: 'Acquatici' },
  { id: 'starter-kit', label: 'Starter Kit' },
  { id: 'terraristica', label: 'Terraristica & Piante' },
];

export const SearchModal: React.FC<SearchModalProps> = ({ open, products, onClose, onSelectProduct }) => {
  const [q, setQ] = useState('');
  const [macro, setMacro] = useState<MacroCategoryId | 'all'>('all');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const term = q.trim().toLowerCase();
  const matches = products
    .filter((p) => {
      if (macro !== 'all' && getProductMacroId(p) !== macro) return false;
      if (!term) return true;
      return `${p.name} ${p.scientificName} ${p.categoryLabel} ${p.shortDescription} ${p.lineage ?? ''}`
        .toLowerCase()
        .includes(term);
    })
    .slice(0, term || macro !== 'all' ? 20 : 6);

  return (
    <div className="backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Ricerca catalogo">
      <div className="modal-panel v2-search-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
          <Search size={19} color="var(--crimson-bright)" />
          <input
            autoFocus
            type="search"
            className="field-input v2-input"
            style={{ flex: 1, fontSize: '0.96rem', height: '44px' }}
            placeholder="Cerca es. Black Night, Cubaris, Grammostola, Substrato..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button type="button" className="icon-btn v2-modal-icon-btn" onClick={onClose} aria-label="Chiudi ricerca">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
          {QUICK_SEARCH_MACROS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`chip v2-chip ${macro === c.id ? 'active' : ''}`}
              style={{ padding: '5px 11px', fontSize: '0.72rem' }}
              onClick={() => setMacro(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="care-label" style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
          <span>{term || macro !== 'all' ? `Risultati (${matches.length})` : 'Specie & Prodotti Popolari'}</span>
          <span style={{ opacity: 0.65 }}>ESC per chiudere</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '54vh', overflowY: 'auto' }}>
          {matches.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', padding: '16px 0' }}>
              Nessun risultato trovato per &ldquo;{q}&rdquo;.
            </p>
          ) : (
            matches.map((p) => (
              <button
                key={p.id}
                type="button"
                className="v2-search-result-row"
                onClick={() => {
                  onSelectProduct(p);
                  onClose();
                }}
              >
                <img src={p.image} alt={p.name} loading="lazy" decoding="async" className="v2-search-thumb" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="font-display" style={{ fontSize: '0.98rem' }}>
                    {p.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                    <span className="font-scientific" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {p.scientificName}
                    </span>
                    <span className={`v2-delivery-tag ${p.isVertebrate ? 'fair' : 'ship'}`}>
                      {p.isVertebrate ? 'Ritiro / Fiera' : '24/48h UE'}
                    </span>
                  </div>
                </div>
                <PriceDisplay amount={p.price} size="sm" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
