import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderTree,
  GitBranch,
  Globe,
  Image as ImageIcon,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import type { SiteContent } from '../../data/siteContent';
import { GITHUB_BRANCH, GITHUB_OWNER, GITHUB_REPO, testGithubConnection } from '../../utils/githubSync';
import { AdminAuthModal } from './AdminAuthModal';
import { ProductEditorTab } from './ProductEditorTab';
import { CategoriesEditorTab } from './CategoriesEditorTab';
import { BreedingGalleryEditorTab } from './BreedingGalleryEditorTab';
import { ContentSectionsTab } from './ContentSectionsTab';
import { OrderBotTab } from './OrderBotTab';
import { ChatbotEditorTab } from './ChatbotEditorTab';
import { MediaPickerModal, type ProjectAsset } from './MediaPickerModal';
import { QuickTextEditModal } from './QuickTextEditModal';

/* ==================== TAB 1: DASHBOARD PANORAMICA ==================== */

const DashboardTab: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const {
    content,
    isDirty,
    isDefaultPassword,
    hasLiveServer,
    hasGithubToken,
    pendingGithubPhotosCount,
    lastGithubCommit,
    visualMode,
    setVisualMode,
    setMaintenancePreview,
    setByPath,
    setEditorTab,
    setEditingProductId,
    setEditorOpen,
  } = useSiteContent();

  const totalProducts = content.products.length;
  const totalMacros = content.macroCategories.length;
  const totalSubs = content.categories.filter((c) => c.id !== 'all').length;
  const isPrivate = Boolean(content.maintenanceMode?.enabled);

  const togglePrivateMode = () => {
    const next = !isPrivate;
    setByPath('maintenanceMode.enabled', next);
    onToast(
      next
        ? 'Modalità Privata attivata in bozza! Clicca "Pubblica Modifiche" per oscurare il sito al pubblico.'
        : 'Sito rimesso Pubblico in bozza! Clicca "Pubblica Modifiche" per renderlo visibile a tutti.',
    );
  };

  return (
    <div className="dev-form-stack">
      {isDefaultPassword && hasLiveServer && (
        <div className="dev-alert-warn">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Password iniziale attiva:</strong> prima di pubblicare online imposta la tua password personale nella scheda{' '}
              <button
                type="button"
                className="dev-inline-link"
                onClick={() => setEditorTab('security')}
              >
                Accesso &amp; Sicurezza
              </button>
              .
            </div>
          </div>
        </div>
      )}

      {/* GitHub Auto-Sync Status Card */}
      <div className="dev-section-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span className={`dev-status-dot ${hasGithubToken ? 'live' : 'private'}`} />
              <strong style={{ fontSize: '0.86rem' }}>
                {hasGithubToken ? 'GitHub Auto-Sync Attivo' : 'GitHub Auto-Sync non configurato'}
              </strong>
            </div>
            <div className="dev-hint" style={{ margin: '3px 0 0' }}>
              {hasGithubToken ? (
                <>
                  Cliccando Salva aggiorni automaticamente{' '}
                  <code className="font-mono">
                    {GITHUB_OWNER}/{GITHUB_REPO} ({GITHUB_BRANCH})
                  </code>
                  {pendingGithubPhotosCount > 0 ? ` · ${pendingGithubPhotosCount} foto in coda` : ''}.
                </>
              ) : (
                <>
                  Incolla il tuo GitHub Personal Access Token (salvato solo in <code className="font-mono">localStorage</code>) per inviare prodotti, testi e foto su GitHub al clic su Salva.
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${hasGithubToken ? 'btn-outline' : 'btn-primary'}`}
            style={{ flexShrink: 0 }}
            onClick={() => setEditorTab('security')}
          >
            <GitBranch size={13} /> {hasGithubToken ? 'Gestisci' : 'Inserisci Token'}
          </button>
        </div>
        {lastGithubCommit && (
          <div style={{ marginTop: '8px', fontSize: '0.74rem' }}>
            <a
              href={lastGithubCommit.url}
              target="_blank"
              rel="noreferrer"
              className="dev-inline-link"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              Ultimo commit: <code className="font-mono">{lastGithubCommit.shortSha}</code> <ExternalLink size={12} />
            </a>
          </div>
        )}
      </div>

      {/* 1-Click Private / Maintenance Mode Switch Card */}
      <div className={`dev-section-card dev-maint-toggle-card ${isPrivate ? 'is-private' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span className={`dev-status-dot ${isPrivate ? 'private' : 'live'}`} />
              <strong style={{ fontSize: '0.88rem' }}>
                {isPrivate ? 'Sito Privato (Manutenzione ON)' : 'Sito Pubblico (Online)'}
              </strong>
            </div>
            <div className="dev-hint" style={{ margin: '3px 0 0' }}>
              {isPrivate
                ? 'I visitatori vedono la schermata di manutenzione. Solo tu vedi e modifichi il sito.'
                : 'Attiva per mettere il sito in manutenzione e lavorarci in privato.'}
            </div>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${isPrivate ? 'btn-primary' : 'btn-outline'}`}
            style={{ flexShrink: 0 }}
            onClick={togglePrivateMode}
          >
            <Lock size={13} /> {isPrivate ? 'Riporta Online' : 'Metti Privato'}
          </button>
        </div>
        <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ fontSize: '0.74rem', padding: '5px 10px' }}
            onClick={() => {
              setEditorOpen(false);
              setMaintenancePreview(true);
            }}
          >
            <Eye size={13} /> Anteprima Schermata
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ fontSize: '0.74rem', padding: '5px 10px' }}
            onClick={() => setEditorTab('security')}
          >
            Personalizza Messaggio →
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="dev-kpi-grid">
        <button type="button" className="dev-kpi-card" onClick={() => setEditorTab('products')}>
          <span className="dev-kpi-num">{totalProducts}</span>
          <span className="dev-kpi-label">Prodotti</span>
        </button>
        <button type="button" className="dev-kpi-card" onClick={() => setEditorTab('categories')}>
          <span className="dev-kpi-num">{totalMacros}</span>
          <span className="dev-kpi-label">Macro-cat.</span>
        </button>
        <button type="button" className="dev-kpi-card" onClick={() => setEditorTab('categories')}>
          <span className="dev-kpi-num">{totalSubs}</span>
          <span className="dev-kpi-label">Sottocat.</span>
        </button>
        <button type="button" className="dev-kpi-card" onClick={() => setEditorTab('security')}>
          <span className="dev-kpi-num" style={{ color: isDirty ? '#f3c868' : '#34d399', fontSize: '0.95rem' }}>
            {isDirty ? 'Bozza' : 'Live'}
          </span>
          <span className="dev-kpi-label">Stato Sito</span>
        </button>
      </div>

      {/* 4 Big 1-Click Action Cards */}
      <div className="dev-section-card">
        <div className="dev-card-title">Azioni Rapide</div>
        <div className="dev-quick-grid">
          <button
            type="button"
            className="dev-quick-tile accent"
            onClick={() => {
              setEditingProductId('__NEW__');
              setEditorTab('products');
            }}
          >
            <Plus size={18} />
            <div>
              <strong>Nuovo Prodotto</strong>
              <span>Aggiungi specie, prezzo e foto</span>
            </div>
          </button>

          <button
            type="button"
            className={`dev-quick-tile ${visualMode ? 'active' : ''}`}
            onClick={() => {
              const next = !visualMode;
              setVisualMode(next);
              if (next) {
                setEditorOpen(false);
                onToast('Modifica Visuale attiva: clicca qualsiasi testo o foto sul sito!');
              }
            }}
          >
            <MousePointerClick size={18} />
            <div>
              <strong>{visualMode ? 'Visuale: ON' : 'Modifica sul Sito'}</strong>
              <span>Clicca direttamente testi e foto</span>
            </div>
          </button>

          <button
            type="button"
            className="dev-quick-tile"
            onClick={() => setEditorTab('categories')}
          >
            <FolderTree size={18} />
            <div>
              <strong>Categorie</strong>
              <span>Gestisci macro, sottocategorie e cover</span>
            </div>
          </button>

          <button
            type="button"
            className="dev-quick-tile"
            onClick={() => setEditorTab('media')}
          >
            <Upload size={18} />
            <div>
              <strong>Carica Foto</strong>
              <span>Upload rapido dal PC o telefono</span>
            </div>
          </button>
        </div>
      </div>

      {/* Guided Shortcuts */}
      <div className="dev-section-card">
        <div className="dev-card-title">Cosa vuoi modificare?</div>
        <div className="dev-shortcut-list">
          <button type="button" className="dev-shortcut-row" onClick={() => setEditorTab('products')}>
            <span>Prezzi, disponibilità, varianti, schede cura e pedigree</span>
            <span className="dev-shortcut-tag">Prodotti →</span>
          </button>
          <button type="button" className="dev-shortcut-row" onClick={() => setEditorTab('site')}>
            <span>Hero Home, spedizioni, fiere 2026, recensioni e galleria</span>
            <span className="dev-shortcut-tag">Sito →</span>
          </button>
          <button type="button" className="dev-shortcut-row" onClick={() => setEditorTab('bot')}>
            <span>Araki AI (Gemini 4 Neon) e Bot Ordini WhatsApp/Email</span>
            <span className="dev-shortcut-tag">Bot &amp; AI →</span>
          </button>
          <button type="button" className="dev-shortcut-row" onClick={() => setEditorTab('security')}>
            <span>GitHub Token (auto-push), password riservata e backup JSON</span>
            <span className="dev-shortcut-tag">Accesso →</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== MEDIA MANAGER TAB ==================== */

const MediaManagerTab: React.FC = () => {
  const { content, setByPath, openImagePicker, fetchMediaAssets, uploadMediaFile } = useSiteContent();
  const [assets, setAssets] = useState<ProjectAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchMediaAssets();
      setAssets(list);
    } finally {
      setLoading(false);
    }
  }, [fetchMediaAssets]);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setStatusMsg(null);
    try {
      const res = await uploadMediaFile(file);
      if (!res.ok) throw new Error(res.error || 'Upload fallito');
      setStatusMsg(
        res.url?.startsWith('blob:')
          ? `Foto "${file.name}" pronta in anteprima! Clicca "Salva su GitHub" per caricarla nel repository.`
          : `Caricata e pronta: ${res.url}`,
      );
      void loadAssets();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Errore upload');
    } finally {
      setUploading(false);
    }
  };

  const globalSlots = [
    { label: 'Logo Header & Footer', path: 'brand.logoImage', url: content.brand.logoImage },
    { label: 'Sfondo Hero Principale', path: 'hero.backgroundImage', url: content.hero.backgroundImage },
    { label: 'Banner Substrati & Bioattivo', path: 'substratesBanner.visualImage', url: content.substratesBanner.visualImage },
    ...content.bento.items.map((item, idx) => ({
      label: `Macro-categoria: ${item.title}`,
      path: `bento.items.${idx}.image`,
      url: item.image,
    })),
  ];

  return (
    <div className="dev-form-stack">
      <div className="dev-section-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="dev-card-title" style={{ margin: 0 }}>
            Libreria Foto ({assets.length})
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUpload(file);
                e.target.value = '';
              }}
            />
            <button type="button" className="btn btn-primary btn-sm" onClick={() => fileRef.current?.click()}>
              <Upload size={13} /> {uploading ? 'Caricamento...' : 'Carica Foto'}
            </button>
            <button type="button" className="icon-btn" style={{ width: '34px', height: '34px' }} onClick={() => void loadAssets()}>
              <RefreshCw size={13} className={loading ? 'dev-spin' : undefined} />
            </button>
          </div>
        </div>
        {statusMsg && <div className="dev-alert-success" style={{ marginTop: '8px' }}>{statusMsg}</div>}
        <div className="dev-media-grid" style={{ maxHeight: '280px', marginTop: '10px' }}>
          {assets.map((asset) => (
            <div key={asset.url} className="dev-media-tile" title={asset.url}>
              <div className="dev-media-thumb-wrap">
                <img src={asset.url} alt={asset.name} loading="lazy" />
              </div>
              <div className="dev-media-meta">
                <span className="dev-media-name">{asset.name}</span>
                <span className="dev-media-size">{Math.max(1, Math.round(asset.size / 1024))} KB</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="dev-section-card">
        <div className="dev-card-title">Immagini Globali del Sito</div>
        <div className="dev-hint">Clicca &ldquo;Sostituisci&rdquo; per cambiare subito qualsiasi foto principale.</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
          {globalSlots.map((slot) => (
            <div key={slot.path} className="dev-product-row">
              <img src={slot.url} alt={slot.label} className="dev-product-thumb" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="dev-product-row-title">{slot.label}</div>
                <div className="dev-product-row-meta font-mono">{slot.url}</div>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  openImagePicker({
                    label: slot.label,
                    currentUrl: slot.url,
                    onSelect: (newUrl) => setByPath(slot.path, newUrl),
                  })
                }
              >
                <ImagePlus size={13} /> Sostituisci
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ==================== SECURITY, DOMAIN & BACKUP TAB ==================== */

const SecurityBackupTab: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const {
    content,
    isLocalDev,
    isDefaultPassword,
    hasLiveServer,
    githubToken,
    hasGithubToken,
    setGithubToken,
    clearGithubToken,
    pendingGithubPhotosCount,
    lastGithubCommit,
    lastSaveSummary,
    isDirty,
    isSaving,
    lastSavedAt,
    saveError,
    setByPath,
    getPublishableContent,
    setMaintenancePreview,
    setEditorOpen,
    publishChanges,
    discardChanges,
    importContent,
    changeOwnerPassword,
    logoutOwner,
  } = useSiteContent();

  const maint = content.maintenanceMode ?? {
    enabled: false,
    badge: 'MANUTENZIONE IN CORSO',
    title: 'Stiamo preparando qualcosa di straordinario.',
    subtitle:
      "Il sito di Castro's Exotics è momentaneamente in aggiornamento per nuovi esemplari, foto e migliorie. Torneremo online a brevissimo.",
    etaLabel: 'Torneremo online a breve',
    showContacts: true,
  };

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [ghTokenDraft, setGhTokenDraft] = useState(githubToken);
  const [showGhToken, setShowGhToken] = useState(false);
  const [ghTesting, setGhTesting] = useState(false);
  const [ghStatus, setGhStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setGhTokenDraft(githubToken);
  }, [githubToken]);

  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSaveGithubToken = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = ghTokenDraft.trim();
    if (!cleaned) {
      clearGithubToken();
      setGhStatus({ ok: false, text: 'Token rimosso dal localStorage del browser.' });
      onToast('GitHub Token rimosso.');
      return;
    }
    setGithubToken(cleaned);
    setGhStatus({
      ok: true,
      text: `Token salvato solo nel localStorage di questo browser. Ora cliccando "Salva" invierai le modifiche su ${GITHUB_OWNER}/${GITHUB_REPO} (${GITHUB_BRANCH}).`,
    });
    onToast('GitHub Personal Access Token salvato nel browser!');
  };

  const handleTestGithubToken = async () => {
    const candidate = (ghTokenDraft || githubToken).trim();
    if (!candidate) {
      setGhStatus({ ok: false, text: 'Incolla prima il tuo GitHub Personal Access Token.' });
      return;
    }
    setGhTesting(true);
    setGhStatus(null);
    const res = await testGithubConnection(candidate);
    setGhTesting(false);
    if (res.ok) {
      if (candidate !== githubToken) {
        setGithubToken(candidate);
      }
      setGhStatus({
        ok: true,
        text: `Connesso con successo a ${res.repoFullName} (branch ${GITHUB_BRANCH}) con permessi di scrittura!`,
      });
      onToast('Connessione GitHub verificata!');
    } else {
      setGhStatus({ ok: false, text: res.error || 'Connessione GitHub non riuscita.' });
    }
  };

  const handleClearGithubToken = () => {
    clearGithubToken();
    setGhTokenDraft('');
    setGhStatus({ ok: false, text: 'Token GitHub rimosso dal localStorage.' });
    onToast('GitHub Token rimosso dal browser.');
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.trim().length < 8) {
      setPwdMsg({ ok: false, text: 'Usa almeno 8 caratteri per la nuova password.' });
      return;
    }
    setPwdSaving(true);
    setPwdMsg(null);
    const res = await changeOwnerPassword(curPwd, newPwd);
    setPwdSaving(false);
    if (res.ok) {
      setCurPwd('');
      setNewPwd('');
      setPwdMsg({ ok: true, text: res.message || 'Password proprietario aggiornata!' });
      onToast('Password Owner aggiornata e salvata con hash scrypt!');
    } else {
      setPwdMsg({ ok: false, text: res.error || 'Errore aggiornamento password.' });
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(getPublishableContent(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `castros-exotics-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Backup JSON scaricato!');
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SiteContent;
      if (!parsed || !Array.isArray(parsed.products) || !parsed.brand) {
        throw new Error('Il file JSON non corrisponde alla struttura del sito.');
      }
      importContent(parsed);
      onToast('JSON importato in anteprima! Clicca "Pubblica Modifiche" per renderlo permanente.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Errore importazione JSON');
    }
  };

  return (
    <div className="dev-form-stack">
      {/* GitHub Direct Publish Configuration */}
      <form className="dev-section-card" onSubmit={handleSaveGithubToken}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <GitBranch size={17} color="#34d399" />
            <div className="dev-card-title" style={{ margin: 0 }}>
              Salvataggio Automatico su GitHub
            </div>
          </div>
          <span
            className="font-mono"
            style={{
              fontSize: '0.68rem',
              padding: '2px 8px',
              borderRadius: '999px',
              background: hasGithubToken ? 'rgba(16, 185, 129, 0.16)' : 'rgba(245, 158, 11, 0.16)',
              color: hasGithubToken ? '#34d399' : '#fbbf24',
              border: `1px solid ${hasGithubToken ? 'rgba(16, 185, 129, 0.35)' : 'rgba(245, 158, 11, 0.35)'}`,
            }}
          >
            {hasGithubToken ? 'ATTIVO' : 'NON CONFIGURATO'}
          </span>
        </div>

        <p className="dev-hint" style={{ margin: '0 0 10px', lineHeight: 1.5 }}>
          Quando clicchi su <strong>Salva / Pubblica</strong>, i file aggiornati (prodotti, testi in{' '}
          <code className="font-mono">src/data/siteContent.json</code> e nuove foto in{' '}
          <code className="font-mono">public/assets/uploads/</code>) vengono inviati automaticamente al repository{' '}
          <code className="font-mono">
            {GITHUB_OWNER}/{GITHUB_REPO}
          </code>{' '}
          (branch <code className="font-mono">{GITHUB_BRANCH}</code>).
        </p>

        <div className="dev-field">
          <label className="dev-label" htmlFor="dev-github-pat-input">
            GitHub Personal Access Token (salvato solo nel localStorage del browser)
          </label>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <input
              id="dev-github-pat-input"
              type={showGhToken ? 'text' : 'password'}
              className="field-input dev-input-sm font-mono"
              style={{ flex: 1 }}
              autoComplete="off"
              spellCheck={false}
              placeholder="github_pat_... oppure ghp_..."
              value={ghTokenDraft}
              onChange={(e) => setGhTokenDraft(e.target.value)}
            />
            <button
              type="button"
              className="icon-btn"
              style={{ width: '36px', height: '36px', flexShrink: 0 }}
              onClick={() => setShowGhToken((s) => !s)}
              title={showGhToken ? 'Nascondi token' : 'Mostra token'}
              aria-label={showGhToken ? 'Nascondi token' : 'Mostra token'}
            >
              {showGhToken ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <div className="dev-hint" style={{ marginTop: '5px', fontSize: '0.73rem' }}>
            Sicurezza: il token resta esclusivamente nel <code className="font-mono">localStorage</code> di questo dispositivo e non viene mai salvato nel codice o committato su GitHub. Permesso richiesto: <strong>Contents: Read and write</strong> (Fine-grained PAT su <code className="font-mono">{GITHUB_REPO}</code>) oppure scope <code className="font-mono">repo</code> (Classic PAT).
          </div>
        </div>

        {ghStatus && (
          <div className={ghStatus.ok ? 'dev-alert-success' : 'dev-alert-error'} style={{ marginBottom: '8px' }}>
            {ghStatus.text}
          </div>
        )}

        {pendingGithubPhotosCount > 0 && (
          <div className="dev-alert-warn" style={{ marginBottom: '8px' }}>
            Hai <strong>{pendingGithubPhotosCount}</strong> {pendingGithubPhotosCount === 1 ? 'nuova foto pronta' : 'nuove foto pronte'} per essere caricate su GitHub al prossimo salvataggio.
          </div>
        )}

        {lastGithubCommit && (
          <div className="dev-alert-success" style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <span>
              Ultimo push: <code className="font-mono">{lastGithubCommit.shortSha}</code>
              {lastGithubCommit.uploadedPhotosCount > 0 ? ` (+${lastGithubCommit.uploadedPhotosCount} foto)` : ''} ·{' '}
              {new Date(lastGithubCommit.pushedAt).toLocaleTimeString('it-IT')}
            </span>
            <a
              href={lastGithubCommit.url}
              target="_blank"
              rel="noreferrer"
              className="dev-inline-link"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              Vedi commit <ExternalLink size={12} />
            </a>
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
            <Save size={13} /> Salva Token
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={ghTesting || !(ghTokenDraft || githubToken).trim()}
            onClick={() => void handleTestGithubToken()}
          >
            <RefreshCw size={13} className={ghTesting ? 'dev-spin' : undefined} />{' '}
            {ghTesting ? 'Verifico...' : 'Testa Connessione'}
          </button>
          {hasGithubToken && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleClearGithubToken}
              title="Rimuovi token dal browser"
            >
              <Trash2 size={13} /> Rimuovi
            </button>
          )}
        </div>
      </form>

      {/* Maintenance / Private Mode Full Controls */}
      <div className={`dev-section-card dev-maint-toggle-card ${maint.enabled ? 'is-private' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className={`dev-status-dot ${maint.enabled ? 'private' : 'live'}`} />
            <div className="dev-card-title" style={{ margin: 0 }}>
              Modalità Privata / Manutenzione
            </div>
          </div>
          <label className="dev-switch-wrap">
            <input
              type="checkbox"
              checked={Boolean(maint.enabled)}
              onChange={(e) => {
                setByPath('maintenanceMode.enabled', e.target.checked);
                onToast(
                  e.target.checked
                    ? 'Manutenzione attivata (clicca "Pubblica Modifiche" per applicarla al pubblico).'
                    : 'Manutenzione disattivata (clicca "Pubblica Modifiche" per riaprire il sito).',
                );
              }}
            />
            <span>{maint.enabled ? 'ATTIVA' : 'SPENTA'}</span>
          </label>
        </div>

        <p className="dev-hint" style={{ margin: '0 0 10px' }}>
          Quando è attiva e pubblicata, i visitatori vedono una schermata di manutenzione a tema Castro&apos;s Exotics mentre tu puoi navigare e modificare liberamente l&apos;intero sito.
        </p>

        <div className="dev-grid-2">
          <div className="dev-field">
            <label className="dev-label">Badge di Stato</label>
            <input
              type="text"
              className="field-input dev-input-sm"
              value={maint.badge}
              onChange={(e) => setByPath('maintenanceMode.badge', e.target.value)}
            />
          </div>
          <div className="dev-field">
            <label className="dev-label">Testo Ritorno (opzionale)</label>
            <input
              type="text"
              className="field-input dev-input-sm"
              placeholder="es. Online stasera alle 20:00"
              value={maint.etaLabel}
              onChange={(e) => setByPath('maintenanceMode.etaLabel', e.target.value)}
            />
          </div>
        </div>

        <div className="dev-field">
          <label className="dev-label">Titolo Schermata</label>
          <input
            type="text"
            className="field-input dev-input-sm"
            value={maint.title}
            onChange={(e) => setByPath('maintenanceMode.title', e.target.value)}
          />
        </div>

        <div className="dev-field">
          <label className="dev-label">Messaggio ai Visitatori</label>
          <textarea
            rows={2}
            className="field-input dev-input-sm"
            value={maint.subtitle}
            onChange={(e) => setByPath('maintenanceMode.subtitle', e.target.value)}
          />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '10px' }}>
          <input
            type="checkbox"
            checked={maint.showContacts !== false}
            onChange={(e) => setByPath('maintenanceMode.showContacts', e.target.checked)}
          />
          <span>Mostra pulsanti contatto (WhatsApp, Instagram, Email) durante la manutenzione</span>
        </label>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ flex: 1 }}
            onClick={() => {
              setEditorOpen(false);
              setMaintenancePreview(true);
            }}
          >
            <Eye size={14} /> Anteprima Schermata
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ flex: 1, opacity: isSaving || !isDirty ? 0.6 : 1 }}
            disabled={isSaving || !isDirty}
            onClick={async () => {
              const res = await publishChanges();
              if (res.ok) {
                onToast(
                  res.message ||
                    (maint.enabled
                      ? 'Sito ora PRIVATO (Manutenzione pubblicata)!'
                      : 'Sito ora PUBBLICO e online!'),
                );
              } else {
                onToast(res.error || 'Errore durante il salvataggio.');
              }
            }}
          >
            <Save size={14} /> {isSaving ? (hasGithubToken ? 'Invio a GitHub...' : 'Salvo...') : hasGithubToken ? 'Salva su GitHub' : 'Salva & Pubblica'}
          </button>
        </div>
      </div>

      {/* Domain Access Info */}
      <div className="dev-section-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <Globe size={17} color="#34d399" />
          <div className="dev-card-title" style={{ margin: 0 }}>
            Accesso Riservato sul Tuo Dominio
          </div>
        </div>
        <p className="dev-hint" style={{ margin: '0 0 8px', lineHeight: 1.5 }}>
          Sul sito pubblicato i visitatori <strong>non vedono nessun pulsante</strong> di modifica. Solo tu puoi sbloccare questo pannello in 3 modi:
        </p>
        <div className="dev-hint" style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <div>1. Apri <code className="font-mono">https://tuodominio.it/#/admin</code></div>
          <div>2. Premi <code className="font-mono">Ctrl + Shift + E</code> (da PC/Mac)</div>
          <div>3. Fai <strong>5 clic rapidi</strong> sulla riga copyright nel Footer (comodo da smartphone)</div>
        </div>
        <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ flex: 1 }}
            onClick={() => {
              void logoutOwner();
              onToast('Studio bloccato: ora stai vedendo il sito esattamente come un visitatore.');
            }}
          >
            <LogOut size={14} /> {isLocalDev ? 'Anteprima Visitatore (Blocca)' : 'Esci e Blocca Studio'}
          </button>
        </div>
      </div>

      {/* Owner Password Change (only relevant when a live Node admin server is running) */}
      {(hasLiveServer || isLocalDev) && (
      <form className="dev-section-card" onSubmit={handlePasswordSubmit}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <KeyRound size={16} color="var(--crimson-bright)" />
          <div className="dev-card-title" style={{ margin: 0 }}>
            Password Proprietario {isDefaultPassword ? '(Default — Cambiala!)' : '(Personalizzata ✓)'}
          </div>
        </div>
        <p className="dev-hint" style={{ margin: '0 0 10px' }}>
          Salvata lato server con cifratura <code className="font-mono">scrypt</code> (mai in chiaro) e protetta contro tentativi ripetuti.
          {isDefaultPassword && (
            <>
              {' '}Password iniziale di primo accesso: <code className="font-mono">CastroAdmin2026!</code>
            </>
          )}
        </p>
        <div className="dev-grid-2">
          <div className="dev-field">
            <label className="dev-label">Password Attuale</label>
            <input
              type="password"
              className="field-input dev-input-sm"
              placeholder={isLocalDev ? '(opzionale in locale)' : 'Password attuale'}
              value={curPwd}
              onChange={(e) => setCurPwd(e.target.value)}
            />
          </div>
          <div className="dev-field">
            <label className="dev-label">Nuova Password (min. 8 car.)</label>
            <input
              type="password"
              className="field-input dev-input-sm"
              placeholder="Nuova password sicura..."
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
            />
          </div>
        </div>
        {pwdMsg && (
          <div className={pwdMsg.ok ? 'dev-alert-success' : 'dev-alert-error'} style={{ marginBottom: '8px' }}>
            {pwdMsg.text}
          </div>
        )}
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={pwdSaving || newPwd.trim().length < 8 || !hasLiveServer}
        >
          <Lock size={13} /> {pwdSaving ? 'Aggiorno...' : 'Salva Nuova Password'}
        </button>
      </form>
      )}

      {/* Publish & Backup */}
      <div className="dev-section-card">
        <div className="dev-card-title">Pubblicazione &amp; Backup Automatici</div>
        <p className="dev-hint">
          Ogni salvataggio aggiorna live il sito per tutti i visitatori e crea automaticamente uno snapshot di sicurezza in{' '}
          <code className="font-mono">server/cms-backups/</code> (ultimi 10 salvataggi). Per avviare in produzione sul tuo dominio usa:{' '}
          <code className="font-mono">npm run build &amp;&amp; npm run start:prod</code>.
        </p>
        {saveError && <div className="dev-alert-error">{saveError}</div>}
        {lastSavedAt && (
          <div className="dev-alert-success">
            {lastSaveSummary || `Ultimo salvataggio: ${new Date(lastSavedAt).toLocaleTimeString('it-IT')}`}
          </div>
        )}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={isSaving || !isDirty}
            style={{ flex: 1, opacity: isSaving || !isDirty ? 0.55 : 1 }}
            onClick={async () => {
              const res = await publishChanges();
              if (res.ok) onToast(res.message || 'Modifiche pubblicate e salvate!');
              else onToast(res.error || 'Errore durante il salvataggio.');
            }}
          >
            <Save size={14} />{' '}
            {isSaving
              ? hasGithubToken
                ? 'Invio a GitHub...'
                : 'Salvataggio...'
              : hasGithubToken
                ? 'Salva su GitHub'
                : 'Pubblica Modifiche'}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={!isDirty}
            style={{ opacity: !isDirty ? 0.5 : 1 }}
            onClick={() => {
              if (window.confirm('Scartare tutte le modifiche non salvate?')) {
                discardChanges();
                onToast('Modifiche non salvate ripristinate.');
              }
            }}
          >
            <RotateCcw size={14} /> Annulla
          </button>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
          <button type="button" className="btn btn-outline btn-sm" style={{ flex: 1 }} onClick={handleExport}>
            <Download size={14} /> Scarica Backup JSON
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImportFile(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ flex: 1 }}
            onClick={() => importInputRef.current?.click()}
          >
            <Upload size={14} /> Ripristina JSON
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== MAIN OWNER STUDIO SHELL ==================== */

export const DevEditorStudio: React.FC = () => {
  const {
    isDev,
    isLocalDev,
    hasLiveServer,
    isAuthenticatedOwner,
    hasGithubToken,
    pendingGithubPhotosCount,
    lastGithubCommit,
    isDirty,
    isSaving,
    saveError,
    editorOpen,
    setEditorOpen,
    visualMode,
    setVisualMode,
    editorTab,
    setEditorTab,
    publishChanges,
    discardChanges,
    logoutOwner,
  } = useSiteContent();

  const [wide, setWide] = useState(false);
  const [siteSubTab, setSiteSubTab] = useState<'sections' | 'breeding'>('sections');
  const [botSubTab, setBotSubTab] = useState<'chatbot' | 'whatsapp'>('chatbot');
  const [devToast, setDevToast] = useState<string | null>(null);

  const showDevToast = (msg: string) => {
    setDevToast(msg);
    window.setTimeout(() => {
      setDevToast((cur) => (cur === msg ? null : cur));
    }, 4500);
  };

  const handleSave = async () => {
    const res = await publishChanges();
    if (res.ok) {
      showDevToast(res.message || 'Modifiche salvate e pubblicate live!');
    } else {
      showDevToast(res.error || 'Errore durante il salvataggio.');
    }
  };

  const saveCtaLabel = isSaving
    ? hasGithubToken
      ? 'Invio a GitHub...'
      : 'Salvataggio...'
    : hasGithubToken
      ? pendingGithubPhotosCount > 0
        ? `Salva su GitHub (+${pendingGithubPhotosCount} foto)`
        : 'Salva su GitHub'
      : 'Pubblica Modifiche';

  const shortSaveLabel = isSaving
    ? hasGithubToken
      ? 'Invio...'
      : 'Salvo...'
    : hasGithubToken
      ? 'Salva su GitHub'
      : 'Pubblica';

  return (
    <>
      {/* Secret Owner Login Gate (works on custom domain & local visitor preview) */}
      <AdminAuthModal />

      {isDev && (
        <>
          {/* Visual Edit Active Top Banner */}
          {visualMode && (
            <div className="dev-visual-banner" role="status">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span className="dev-pill-badge">MODIFICA VISUALE ATTIVA</span>
                <span>Clicca su qualsiasi testo, immagine o card prodotto per modificarlo direttamente.</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {isDirty && (
                  <button type="button" className="btn btn-primary btn-sm" style={{ padding: '5px 12px' }} onClick={() => void handleSave()}>
                    <Save size={13} /> {shortSaveLabel}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '5px 12px' }}
                  onClick={() => setVisualMode(false)}
                >
                  <Eye size={13} /> Esci da Visuale
                </button>
              </div>
            </div>
          )}

          {/* Floating Owner Dock (Visible ONLY to Authenticated Owner / Local Dev) */}
          <div className="dev-dock" role="region" aria-label="Strumenti Proprietario">
            <button
              type="button"
              className={`dev-dock-btn ${visualMode ? 'active' : ''}`}
              onClick={() => setVisualMode((v) => !v)}
              title="Clicca su qualsiasi testo o foto in pagina per modificarlo"
            >
              <MousePointerClick size={15} />
              <span>{visualMode ? 'Visuale: ON' : 'Modifica Visuale'}</span>
            </button>

            {isDirty && (
              <button
                type="button"
                className="dev-dock-btn save-highlight"
                disabled={isSaving}
                onClick={() => void handleSave()}
                title={hasGithubToken ? 'Invia modifiche e foto su GitHub (branch main)' : 'Salva e pubblica subito le modifiche'}
              >
                <Save size={15} />
                <span>{shortSaveLabel}</span>
              </button>
            )}

            <button
              type="button"
              className={`dev-dock-btn primary ${editorOpen ? 'open' : ''}`}
              onClick={() => setEditorOpen((o) => !o)}
              title="Apri Castro's Owner Studio (Ctrl+Shift+E)"
            >
              <Wrench size={15} />
              <span>Owner Studio</span>
              {isDirty && <span className="dev-dirty-dot" title="Modifiche non salvate" />}
            </button>
          </div>

          {/* Side Studio Drawer */}
          {editorOpen && (
            <aside className={`dev-studio-drawer ${wide ? 'wide' : ''}`} aria-label="Castro's Owner Studio">
              <div className="dev-studio-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="dev-pill-badge">
                      {isAuthenticatedOwner ? 'OWNER AUTH' : 'OWNER STUDIO'}
                    </span>
                    <span className="font-mono" style={{ fontSize: '0.68rem', color: isDirty ? 'var(--gold)' : '#34d399' }}>
                      {isDirty ? '• MODIFICHE IN BOZZA' : '• TUTTO PUBBLICATO'}
                    </span>
                  </div>
                  <h2 className="font-display" style={{ margin: '5px 0 0', fontSize: '1.22rem' }}>
                    Castro&apos;s Owner Studio
                  </h2>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: '34px', height: '34px' }}
                    onClick={() => {
                      void logoutOwner();
                      showDevToast('Anteprima Visitatore attiva (premi Ctrl+Shift+E o #/admin per rientrare).');
                    }}
                    title="Blocca Studio / Anteprima Visitatore"
                  >
                    <Lock size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: '34px', height: '34px' }}
                    onClick={() => setWide((w) => !w)}
                    title={wide ? 'Riduci pannello' : 'Espandi pannello'}
                  >
                    {wide ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: '34px', height: '34px' }}
                    onClick={() => setEditorOpen(false)}
                    aria-label="Chiudi Owner Studio"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Action bar */}
              <div className="dev-studio-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1, opacity: isSaving || !isDirty ? 0.55 : 1 }}
                  disabled={isSaving || !isDirty}
                  onClick={() => void handleSave()}
                >
                  <Save size={14} /> {saveCtaLabel}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${visualMode ? 'btn-white' : 'btn-outline'}`}
                  onClick={() => setVisualMode((v) => !v)}
                  title="Modifica cliccando direttamente sul sito"
                >
                  <MousePointerClick size={14} /> {visualMode ? 'Visuale ON' : 'Visuale'}
                </button>
                {isDirty && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    title="Annulla modifiche non salvate"
                    onClick={() => {
                      if (window.confirm('Ripristinare tutte le modifiche non salvate?')) {
                        discardChanges();
                        showDevToast('Modifiche annullate.');
                      }
                    }}
                  >
                    <RotateCcw size={14} />
                  </button>
                )}
              </div>

              {saveError && (
                <div className="dev-alert-error" style={{ margin: '0 16px 8px' }}>
                  {saveError}
                </div>
              )}

              {!saveError && lastGithubCommit && (
                <div
                  className="dev-alert-success"
                  style={{ margin: '0 16px 8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}
                >
                  <span>
                    Inviato su GitHub (<code className="font-mono">{lastGithubCommit.shortSha}</code>
                    {lastGithubCommit.uploadedPhotosCount > 0 ? ` · +${lastGithubCommit.uploadedPhotosCount} foto` : ''})
                  </span>
                  <a
                    href={lastGithubCommit.url}
                    target="_blank"
                    rel="noreferrer"
                    className="dev-inline-link"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    Commit <ExternalLink size={12} />
                  </a>
                </div>
              )}

              {!hasGithubToken && !isLocalDev && !hasLiveServer && isDirty && (
                <div className="dev-alert-warn" style={{ margin: '0 16px 8px' }}>
                  Nessun GitHub Token salvato: per inviare le modifiche su{' '}
                  <code className="font-mono">
                    {GITHUB_OWNER}/{GITHUB_REPO}
                  </code>
                  ,{' '}
                  <button type="button" className="dev-inline-link" onClick={() => setEditorTab('security')}>
                    incolla il token in Accesso →
                  </button>
                </div>
              )}

              {/* Simplified, Clean 7-Tab Navigation */}
              <div className="dev-studio-tabs dev-studio-tabs-7" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorTab === 'home'}
                  className={`dev-tab-btn ${editorTab === 'home' ? 'active' : ''}`}
                  onClick={() => setEditorTab('home')}
                >
                  <LayoutDashboard size={14} /> Home
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorTab === 'products'}
                  className={`dev-tab-btn ${editorTab === 'products' ? 'active' : ''}`}
                  onClick={() => setEditorTab('products')}
                >
                  <Package size={14} /> Prodotti
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorTab === 'categories'}
                  className={`dev-tab-btn ${editorTab === 'categories' ? 'active' : ''}`}
                  onClick={() => setEditorTab('categories')}
                >
                  <FolderTree size={14} /> Categorie
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorTab === 'site'}
                  className={`dev-tab-btn ${editorTab === 'site' ? 'active' : ''}`}
                  onClick={() => setEditorTab('site')}
                >
                  <FileText size={14} /> Sito
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorTab === 'media'}
                  className={`dev-tab-btn ${editorTab === 'media' ? 'active' : ''}`}
                  onClick={() => setEditorTab('media')}
                >
                  <ImageIcon size={14} /> Media
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorTab === 'bot'}
                  className={`dev-tab-btn ${editorTab === 'bot' ? 'active' : ''}`}
                  onClick={() => setEditorTab('bot')}
                >
                  <Bot size={14} /> Bot
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={editorTab === 'security'}
                  className={`dev-tab-btn ${editorTab === 'security' ? 'active' : ''}`}
                  onClick={() => setEditorTab('security')}
                >
                  <ShieldCheck size={14} /> Accesso
                </button>
              </div>

              {/* Tab Body */}
              <div className="dev-studio-body">
                {editorTab === 'home' && <DashboardTab onToast={showDevToast} />}
                {editorTab === 'products' && <ProductEditorTab />}
                {editorTab === 'categories' && <CategoriesEditorTab onToast={showDevToast} />}
                {editorTab === 'site' && (
                  <div className="dev-form-stack">
                    <div className="v2-auth-tabs" role="tablist" aria-label="Sottosezioni Sito">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={siteSubTab === 'sections'}
                        className={`v2-auth-tab ${siteSubTab === 'sections' ? 'active' : ''}`}
                        onClick={() => setSiteSubTab('sections')}
                      >
                        Testi, Hero &amp; Fiere
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={siteSubTab === 'breeding'}
                        className={`v2-auth-tab ${siteSubTab === 'breeding' ? 'active' : ''}`}
                        onClick={() => setSiteSubTab('breeding')}
                      >
                        Riproduttori &amp; Galleria
                      </button>
                    </div>
                    {siteSubTab === 'sections' ? <ContentSectionsTab /> : <BreedingGalleryEditorTab />}
                  </div>
                )}
                {editorTab === 'media' && <MediaManagerTab />}
                {editorTab === 'bot' && (
                  <div className="dev-form-stack">
                    <div className="v2-auth-tabs" role="tablist" aria-label="Seleziona Bot">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={botSubTab === 'chatbot'}
                        className={`v2-auth-tab ${botSubTab === 'chatbot' ? 'active' : ''}`}
                        onClick={() => setBotSubTab('chatbot')}
                      >
                        Chatbot Araki AI
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={botSubTab === 'whatsapp'}
                        className={`v2-auth-tab ${botSubTab === 'whatsapp' ? 'active' : ''}`}
                        onClick={() => setBotSubTab('whatsapp')}
                      >
                        Bot Ordini WA
                      </button>
                    </div>
                    {botSubTab === 'chatbot' ? (
                      <ChatbotEditorTab onToast={showDevToast} />
                    ) : (
                      <OrderBotTab onToast={showDevToast} />
                    )}
                  </div>
                )}
                {editorTab === 'security' && <SecurityBackupTab onToast={showDevToast} />}
              </div>
            </aside>
          )}

          {/* Modals for inline visual text edit & media picker */}
          <QuickTextEditModal />
          <MediaPickerModal />
        </>
      )}

      {/* Owner Studio Toast */}
      {devToast && (
        <div className="dev-toast" role="status">
          <Check size={15} color="#10b981" />
          <span>{devToast}</span>
        </div>
      )}
    </>
  );
};

export default DevEditorStudio;
