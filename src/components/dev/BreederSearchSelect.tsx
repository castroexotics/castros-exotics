import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Dna, Link2, Search, X } from 'lucide-react';
import type { BreederSpecimen } from '../../data/catalog';
import {
  BREEDER_SEX_META,
  BREEDER_STATUS_META,
  getBreederBirthLabel,
  getBreederStatus,
} from '../../utils/genealogy';

interface BreederSearchSelectProps {
  breeders: BreederSpecimen[];
  selectedId?: string;
  onSelect: (breeder: BreederSpecimen | null) => void;
  placeholder?: string;
  emptyLabel?: string;
  accent?: 'sire' | 'dame' | 'neutral';
  disabled?: boolean;
}

export const BreederSearchSelect: React.FC<BreederSearchSelectProps> = ({
  breeders,
  selectedId,
  onSelect,
  placeholder = 'Cerca riproduttore per nome, codice o morph...',
  emptyLabel = 'Nessuno (inserimento manuale / esterno)',
  accent = 'neutral',
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selected = useMemo(
    () => (selectedId ? breeders.find((b) => b.id === selectedId) : undefined),
    [breeders, selectedId],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return breeders;
    return breeders.filter((b) => {
      const hay = [b.code, b.name, b.scientificName, b.morph, b.lineage, b.year, b.birthDate ?? '', b.notes ?? '']
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [breeders, query]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleChoose = (item: BreederSpecimen | null) => {
    onSelect(item);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={wrapRef} className={`dev-breeder-select accent-${accent} ${open ? 'is-open' : ''}`}>
      <div className="dev-breeder-select-trigger-row">
        <button
          type="button"
          className="dev-breeder-select-trigger"
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
        >
          {selected ? (
            <div className="dev-breeder-select-picked">
              {selected.image ? (
                <img src={selected.image} alt={selected.name} className="dev-breeder-select-thumb" />
              ) : (
                <span className="dev-breeder-select-thumb is-empty">
                  <Dna size={13} />
                </span>
              )}
              <div className="dev-breeder-select-info">
                <div className="dev-breeder-select-top">
                  <span className="font-mono dev-breeder-code">{selected.code}</span>
                  <span className={`dev-sex-chip sex-${selected.sex}`}>
                    {BREEDER_SEX_META[selected.sex].symbol}
                  </span>
                  <strong className="dev-breeder-name">{selected.name}</strong>
                  <span className={`dev-status-mini tone-${BREEDER_STATUS_META[getBreederStatus(selected)].tone}`}>
                    {BREEDER_STATUS_META[getBreederStatus(selected)].shortLabel}
                  </span>
                </div>
                <div className="dev-breeder-sub">
                  {selected.morph}
                  {getBreederBirthLabel(selected) ? ` · ${getBreederBirthLabel(selected)}` : ''}
                </div>
              </div>
            </div>
          ) : (
            <div className="dev-breeder-select-placeholder">
              <Link2 size={14} />
              <span>{placeholder}</span>
            </div>
          )}
          <ChevronDown size={15} className="dev-breeder-chevron" />
        </button>

        {selected && !disabled && (
          <button
            type="button"
            className="dev-breeder-clear-btn"
            onClick={() => handleChoose(null)}
            title="Scollega riproduttore"
            aria-label="Scollega riproduttore"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {open && (
        <div className="dev-breeder-dropdown" role="listbox">
          <div className="dev-breeder-search-bar">
            <Search size={13} />
            <input
              ref={inputRef}
              type="search"
              className="dev-breeder-search-input"
              placeholder="Filtra per nome, codice, specie o morph..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="dev-breeder-options">
            <button
              type="button"
              className={`dev-breeder-option is-clear ${!selectedId ? 'active' : ''}`}
              onClick={() => handleChoose(null)}
            >
              <X size={13} />
              <span>{emptyLabel}</span>
            </button>

            {filtered.length === 0 ? (
              <div className="dev-breeder-empty">
                Nessun riproduttore compatibile trovato{query ? ` per "${query}"` : ''}.
              </div>
            ) : (
              filtered.map((b) => {
                const statusMeta = BREEDER_STATUS_META[getBreederStatus(b)];
                const sexMeta = BREEDER_SEX_META[b.sex];
                const isSelected = b.id === selectedId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`dev-breeder-option ${isSelected ? 'active' : ''}`}
                    onClick={() => handleChoose(b)}
                  >
                    {b.image ? (
                      <img src={b.image} alt={b.name} className="dev-breeder-select-thumb" loading="lazy" />
                    ) : (
                      <span className="dev-breeder-select-thumb is-empty">
                        <Dna size={13} />
                      </span>
                    )}
                    <div className="dev-breeder-select-info">
                      <div className="dev-breeder-select-top">
                        <span className="font-mono dev-breeder-code">{b.code}</span>
                        <span className={`dev-sex-chip sex-${b.sex}`}>{sexMeta.symbol}</span>
                        <strong className="dev-breeder-name">{b.name}</strong>
                        <span className={`dev-status-mini tone-${statusMeta.tone}`}>
                          {statusMeta.shortLabel}
                        </span>
                      </div>
                      <div className="dev-breeder-sub">
                        {b.morph} · {b.scientificName}
                        {getBreederBirthLabel(b) ? ` · ${getBreederBirthLabel(b)}` : ''}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
