import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';

export const AdminAuthModal: React.FC = () => {
  const {
    authModalOpen,
    closeAuthModal,
    loginAsOwner,
    unlockStaticDraftMode,
    hasLiveServer,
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
    if (!password.trim() || submitting) return;
    setSubmitting(true);
    setError(null);
    const res = await loginAsOwner(password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Password non valida.');
    }
  };

  return (
    <div className="dev-modal-backdrop" onClick={closeAuthModal} role="dialog" aria-modal="true" aria-label="Accesso Riservato Owner Studio">
      <div className="dev-modal-panel" style={{ maxWidth: '430px' }} onClick={(e) => e.stopPropagation()}>
        <div className="dev-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="v2-admin-lock-badge">
              <Lock size={16} />
            </span>
            <div>
              <span className="dev-pill-badge">AREA RISERVATA PROPRIETARIO</span>
              <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: '1.2rem' }}>
                Castro&apos;s Owner Studio
              </h3>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={closeAuthModal} aria-label="Chiudi">
            <X size={18} />
          </button>
        </div>

        <form className="dev-modal-body" onSubmit={handleSubmit}>
          <p className="dev-hint" style={{ margin: '0 0 14px', lineHeight: 1.5 }}>
            Inserisci la tua password riservata per attivare la modifica live di prodotti, categorie, foto e testi del sito.
            I visitatori normali non vedono questo pannello.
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
                style={{ paddingLeft: '36px', paddingRight: '40px', width: '100%' }}
                placeholder="Inserisci password..."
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
                  padding: '4px',
                }}
              >
                {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {!isLocalDev && !hasLiveServer && (
            <div className="dev-alert-warn" style={{ marginTop: '12px', fontSize: '0.78rem', lineHeight: 1.5 }}>
              <strong>Hosting statico pubblico (Cloudflare Pages):</strong> i visitatori non vedono il Dev Tool. Per salvare modifiche permanenti sul progetto usa l&apos;ambiente locale <code>http://localhost:5174</code>, oppure apri lo Studio qui in modalità bozza/esportazione JSON.
            </div>
          )}

          {error && <div className="dev-alert-error" style={{ marginTop: '10px' }}>{error}</div>}

          <div style={{ display: 'flex', gap: '8px', marginTop: '16px', flexWrap: 'wrap' }}>
            {hasLiveServer || isLocalDev ? (
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                disabled={submitting || !password.trim()}
              >
                <ShieldCheck size={15} /> {submitting ? 'Verifica...' : 'Sblocca Studio'}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                onClick={unlockStaticDraftMode}
              >
                <ShieldCheck size={15} /> Apri Owner Studio (Bozza Locale / JSON)
              </button>
            )}
            {isLocalDev && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setVisitorPreviewMode(false);
                  closeAuthModal();
                  setEditorOpen(true);
                }}
                title="Rientra subito in modalità locale"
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
