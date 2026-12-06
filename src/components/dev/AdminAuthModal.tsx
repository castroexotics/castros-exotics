import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';

export const AdminAuthModal: React.FC = () => {
  const {
    content,
    authModalOpen,
    closeAuthModal,
    loginAsOwner,
    isLocalDev,
    setVisitorPreviewMode,
    setEditorOpen,
  } = useSiteContent();
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authModalOpen) return;
    setPassword('');
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModalOpen, closeAuthModal]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = password.trim();
    if (!cleaned || submitting) return;
    setSubmitting(true);
    setError(null);

    const res = await loginAsOwner(cleaned);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Password proprietario non valida.');
    }
  };

  return (
    <div
      className="dev-modal-backdrop"
      onClick={closeAuthModal}
      role="dialog"
      aria-modal="true"
      aria-label="Accesso Riservato Owner Studio"
    >
      <div className="dev-modal-panel dev-auth-modal" onClick={(e) => e.stopPropagation()}>
        <div className="dev-modal-header dev-auth-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div className="dev-auth-logo-wrap">
              <img
                src={content.brand.logoImage}
                alt={content.brand.name}
                width={38}
                height={38}
                className="dev-auth-logo"
              />
              <span className="dev-auth-lock-chip" aria-hidden="true">
                <Lock size={11} />
              </span>
            </div>
            <div style={{ minWidth: 0 }}>
              <span className="dev-pill-badge">AREA RISERVATA PROPRIETARIO</span>
              <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: '1.18rem' }}>
                Castro&apos;s Owner Studio
              </h3>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={closeAuthModal} aria-label="Chiudi">
            <X size={18} />
          </button>
        </div>

        <form className="dev-modal-body" onSubmit={handleSubmit}>
          <p className="dev-hint" style={{ margin: '0 0 16px', lineHeight: 1.55 }}>
            Inserisci la <strong>Password Proprietario</strong> per accedere alla dashboard di gestione di prodotti,
            categorie, riproduttori, testi e foto. I visitatori non vedono questo pannello.
          </p>

          <div className="dev-field">
            <label className="dev-label" htmlFor="owner-password-input">
              Password Proprietario
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <KeyRound
                size={15}
                style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)', pointerEvents: 'none' }}
              />
              <input
                id="owner-password-input"
                type={showPwd ? 'text' : 'password'}
                className="field-input dev-input-sm"
                style={{ paddingLeft: '36px', paddingRight: '42px', width: '100%', minHeight: '42px' }}
                placeholder="Inserisci la password..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                autoComplete="current-password"
              />
              <button
                type="button"
                aria-label={showPwd ? 'Nascondi password' : 'Mostra password'}
                onClick={() => setShowPwd((v) => !v)}
                style={{
                  position: 'absolute',
                  right: '8px',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  padding: '6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="dev-alert-error" style={{ marginTop: '12px' }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: '8px', marginTop: '18px', flexWrap: 'wrap' }}>
            <button
              type="submit"
              className="btn btn-primary btn-sm v2-btn-rounded"
              style={{ flex: 1, minHeight: '42px' }}
              disabled={submitting || !password.trim()}
            >
              <ShieldCheck size={15} /> {submitting ? 'Verifica in corso...' : 'Sblocca Owner Studio'}
            </button>
            {isLocalDev && (
              <button
                type="button"
                className="btn btn-outline btn-sm v2-btn-rounded"
                style={{ minHeight: '42px' }}
                onClick={() => {
                  setVisitorPreviewMode(false);
                  closeAuthModal();
                  setEditorOpen(true);
                }}
                title="Rientra subito in modalità sviluppo locale"
              >
                Sblocca Locale
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
