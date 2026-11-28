import React, { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';

export const QuickTextEditModal: React.FC = () => {
  const { quickTextEdit, closeQuickTextEdit, getByPath, setByPath } = useSiteContent();
  const [originalValue, setOriginalValue] = useState('');
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!quickTextEdit) return;
    const current = String(getByPath(quickTextEdit.path) ?? '');
    setOriginalValue(current);
    setDraft(current);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [quickTextEdit, getByPath]);

  useEffect(() => {
    if (!quickTextEdit) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setByPath(quickTextEdit.path, originalValue);
        closeQuickTextEdit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickTextEdit, originalValue, setByPath, closeQuickTextEdit]);

  if (!quickTextEdit) return null;

  const handleChange = (val: string) => {
    setDraft(val);
    setByPath(quickTextEdit.path, val);
  };

  const handleCancel = () => {
    setByPath(quickTextEdit.path, originalValue);
    closeQuickTextEdit();
  };

  return (
    <div className="dev-modal-backdrop" onClick={closeQuickTextEdit} role="dialog" aria-modal="true" aria-label="Modifica rapida testo">
      <div className="dev-modal-panel dev-quick-text-modal" onClick={(e) => e.stopPropagation()}>
        <div className="dev-modal-header">
          <div>
            <span className="dev-pill-badge">MODIFICA VISUALE TESTO</span>
            <h3 className="font-display" style={{ margin: '6px 0 0', fontSize: '1.15rem' }}>
              {quickTextEdit.label}
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={handleCancel} aria-label="Annulla">
            <X size={18} />
          </button>
        </div>

        <div className="dev-modal-body" style={{ gap: '12px' }}>
          <div className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            Campo: {quickTextEdit.path} — Anteprima aggiornata in tempo reale sulla pagina
          </div>

          {quickTextEdit.multiline ? (
            <textarea
              ref={inputRef as React.RefObject<HTMLTextAreaElement>}
              rows={5}
              className="dev-textarea"
              value={draft}
              onChange={(e) => handleChange(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  closeQuickTextEdit();
                }
              }}
            />
          ) : (
            <input
              ref={inputRef as React.RefObject<HTMLInputElement>}
              type="text"
              className="field-input"
              style={{ width: '100%' }}
              value={draft}
              onChange={(e) => handleChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  closeQuickTextEdit();
                }
              }}
            />
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleCancel}>
              <RotateCcw size={14} /> Annulla
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={closeQuickTextEdit}>
              <Check size={14} /> Applica Modifica
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
