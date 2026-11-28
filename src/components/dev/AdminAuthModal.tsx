import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, GitBranch, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { GITHUB_BRANCH, GITHUB_OWNER, GITHUB_REPO } from '../../utils/githubSync';

export const AdminAuthModal: React.FC = () => {
  const {
    authModalOpen,
    closeAuthModal,
    loginWithGithubToken,
    loginAsOwner,
    githubToken,
    hasGithubToken,
    hasLiveServer,
    isLocalDev,
    setVisitorPreviewMode,
    setEditorOpen,
  } = useSiteContent();
  const [tokenInput, setTokenInput] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authModalOpen) return;
    setTokenInput(githubToken || '');
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModalOpen, closeAuthModal, githubToken]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tokenInput.trim();
    if (!cleaned || submitting) return;
    setSubmitting(true);
    setError(null);

    const res = hasLiveServer && !/^(github_pat_|ghp_|gho_|ghu_|ghs_)/i.test(cleaned)
      ? await loginAsOwner(cleaned)
      : await loginWithGithubToken(cleaned);

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Verifica GitHub non riuscita.');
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
      <div className="dev-modal-panel" style={{ maxWidth: '450px' }} onClick={(e) => e.stopPropagation()}>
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
            Inserisci il tuo <strong>GitHub Personal Access Token</strong> per verificare l&apos;accesso a{' '}
            <code className="font-mono">
              {GITHUB_OWNER}/{GITHUB_REPO}
            </code>{' '}
            (branch <code className="font-mono">{GITHUB_BRANCH}</code>) e sbloccare la modifica live di prodotti, testi e foto.
          </p>

          <div className="dev-field">
            <label className="dev-label" htmlFor="owner-github-pat-input">
              GitHub Personal Access Token
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <KeyRound
                size={15}
                style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)', pointerEvents: 'none' }}
              />
              <input
                id="owner-github-pat-input"
                type={showSecret ? 'text' : 'password'}
                className="field-input dev-input-sm font-mono"
                style={{ paddingLeft: '36px', paddingRight: '40px', width: '100%' }}
                placeholder="github_pat_... oppure ghp_..."
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                autoFocus
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="button"
                aria-label={showSecret ? 'Nascondi token' : 'Mostra token'}
                onClick={() => setShowSecret((v) => !v)}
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
                {showSecret ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <div className="dev-hint" style={{ marginTop: '6px', fontSize: '0.73rem', lineHeight: 1.45 }}>
              <GitBranch size={12} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '4px' }} />
              Il token viene verificato via API GitHub e salvato <strong>solo nel localStorage del tuo browser</strong> (mai nel codice). Permesso richiesto: <strong>Contents: Read and write</strong> su <code className="font-mono">{GITHUB_REPO}</code>.
            </div>
          </div>

          {hasGithubToken && !error && (
            <div className="dev-alert-success" style={{ marginTop: '10px', fontSize: '0.76rem' }}>
              Token già presente nel browser: clicca <strong>Verifica &amp; Sblocca Studio</strong> per rientrare subito.
            </div>
          )}

          {error && <div className="dev-alert-error" style={{ marginTop: '10px' }}>{error}</div>}

          <div style={{ display: 'flex', gap: '8px', marginTop: '16px', flexWrap: 'wrap' }}>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              disabled={submitting || !tokenInput.trim()}
            >
              <ShieldCheck size={15} />{' '}
              {submitting ? 'Verifica su GitHub...' : 'Verifica & Sblocca Studio'}
            </button>
            {isLocalDev && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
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
