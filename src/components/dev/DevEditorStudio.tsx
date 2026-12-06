import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Dna,
  Download,
  ExternalLink,
  Eye,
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
  Sparkles,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { useSiteContent, type DevEditorTab } from '../../context/SiteContentContext';
import type { SiteContent } from '../../data/siteContent';
import { GITHUB_BRANCH, GITHUB_OWNER, GITHUB_REPO } from '../../utils/githubSync';
import { AdminAuthModal } from './AdminAuthModal';
import { ProductEditorTab } from './ProductEditorTab';
import { CategoriesEditorTab } from './CategoriesEditorTab';
import { BreedingGalleryEditorTab } from './BreedingGalleryEditorTab';
import { ContentSectionsTab } from './ContentSectionsTab';
import { OrderBotTab } from './OrderBotTab';
import { ChatbotEditorTab } from './ChatbotEditorTab';
import { MediaPickerModal, type ProjectAsset } from './MediaPickerModal';
import { QuickTextEditModal } from './QuickTextEditModal';

type ToastTone = 'success' | 'error' | 'info';

interface StudioToast {
  text: string;
  tone: ToastTone;
}

/* ==================== TAB 1: DASHBOARD PANORAMICA ==================== */

const DashboardTab: React.FC<{ onToast: (msg: string, tone?: ToastTone) => void }> = ({ onToast }) => {
  const {
    content,
    isDirty,
    isDefaultPassword,
    hasLiveServer,
    hasCloudCmsSession,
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
  const totalBreedingItems =
    content.breedersShowcase.pairs.length +
    content.breedersShowcase.breeders.length +
    content.gallerySection.items.length;
  const isPrivate = Boolean(content.maintenanceMode?.enabled);

  const togglePrivateMode = () => {
    const next = !isPrivate;
    setByPath('maintenanceMode.enabled', next);
    onToast(
      next
        ? 'Modalità Privata attivata in bozza! Clicca "Salva & Pubblica" in basso per oscurare il sito.'
        : 'Sito rimesso Pubblico in bozza! Clicca "Salva & Pubblica" in basso per riaprirlo online.',
      'info',
    );
  };

  return (
    <div className="dev-form-stack">
      {isDefaultPassword && hasLiveServer && (
        <div className="dev-alert-warn">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Password locale iniziale attiva:</strong> puoi cambiarla in qualsiasi momento nella sezione{' '}
              <button type="button" className="dev-inline-link" onClick={() => setEditorTab('security')}>
                Manutenzione &amp; Accesso
              </button>
              .
            </div>
          </div>
        </div>
      )}

      {/* KPI Summary Grid */}
      <div className="dev-kpi-grid">
        <button type="button" className="dev-kpi-card" onClick={() => setEditorTab('products')}>
          <span className="dev-kpi-num">{totalProducts}</span>
          <span className="dev-kpi-label">Prodotti</span>
        </button>
        <button type="button" className="dev-kpi-card" onClick={() => setEditorTab('categories')}>
          <span className="dev-kpi-num">
            {totalMacros}/{totalSubs}
          </span>
          <span className="dev-kpi-label">Macro / Sottocat.</span>
        </button>
        <button type="button" className="dev-kpi-card" onClick={() => setEditorTab('breeding')}>
          <span className="dev-kpi-num">{totalBreedingItems}</span>
          <span className="dev-kpi-label">DB Ripr. &amp; Coppie</span>
        </button>
        <button type="button" className="dev-kpi-card" onClick={() => setEditorTab('security')}>
          <span
            className="dev-kpi-num"
            style={{ color: isDirty ? '#fbbf24' : '#34d399', fontSize: '0.98rem' }}
          >
            {isDirty ? 'Bozza' : 'Online'}
          </span>
          <span className="dev-kpi-label">Stato Sito</span>
        </button>
      </div>

      {/* Status Duo: Maintenance + Cloud Sync */}
      <div className="dev-dash-status-grid">
        {/* 1-Click Private / Maintenance Mode Card */}
        <div className={`dev-section-card dev-maint-toggle-card ${isPrivate ? 'is-private' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <span className={`dev-status-dot ${isPrivate ? 'private' : 'live'}`} />
                <strong style={{ fontSize: '0.88rem' }}>
                  {isPrivate ? 'Sito Privato (Manutenzione)' : 'Sito Pubblico (Online)'}
                </strong>
              </div>
              <div className="dev-hint" style={{ margin: '4px 0 0' }}>
                {isPrivate
                  ? 'I visitatori vedono la schermata di manutenzione.'
                  : 'Visibile a tutti. Attiva per lavorare in privato.'}
              </div>
            </div>
            <button
              type="button"
              className={`btn btn-sm v2-btn-rounded ${isPrivate ? 'btn-primary' : 'btn-outline'}`}
              style={{ flexShrink: 0 }}
              onClick={togglePrivateMode}
            >
              <Lock size={13} /> {isPrivate ? 'Riapri' : 'Privato'}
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
              Personalizza →
            </button>
          </div>
        </div>

        {/* Cloud CMS / GitHub Auto-Sync Status Card */}
        <div className="dev-section-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <span className={`dev-status-dot ${hasCloudCmsSession ? 'live' : 'private'}`} />
                <strong style={{ fontSize: '0.88rem' }}>
                  {hasCloudCmsSession ? 'Pubblicazione Cloud Attiva' : 'Modalità Locale'}
                </strong>
              </div>
              <div className="dev-hint" style={{ margin: '4px 0 0' }}>
                {hasCloudCmsSession ? (
                  <>
                    Push automatico su{' '}
                    <code className="font-mono">
                      {GITHUB_OWNER}/{GITHUB_REPO}
                    </code>{' '}
                    ({GITHUB_BRANCH})
                    {pendingGithubPhotosCount > 0 ? ` · ${pendingGithubPhotosCount} foto in coda` : ''}.
                  </>
                ) : (
                  <>Salvataggio locale su disco attivo. Online usa automaticamente /api/cms.</>
                )}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline v2-btn-rounded"
              style={{ flexShrink: 0 }}
              onClick={() => setEditorTab('security')}
            >
              <GitBranch size={13} /> Info
            </button>
          </div>
          {lastGithubCommit && (
            <div style={{ marginTop: '10px', fontSize: '0.74rem' }}>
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
      </div>

      {/* 4 Big 1-Click Quick Action Tiles */}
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
                onToast('Modifica Visuale attiva: clicca qualsiasi testo o foto sul sito!', 'info');
              }
            }}
          >
            <MousePointerClick size={18} />
            <div>
              <strong>{visualMode ? 'Visuale: ON' : 'Modifica sul Sito'}</strong>
              <span>Clicca testi e foto in pagina</span>
            </div>
          </button>

          <button type="button" className="dev-quick-tile" onClick={() => setEditorTab('breeding')}>
            <Dna size={18} />
            <div>
              <strong>Coppie &amp; Galleria</strong>
              <span>Riproduttori {content.breedersShowcase.currentYear} e scatti</span>
            </div>
          </button>

          <button type="button" className="dev-quick-tile" onClick={() => setEditorTab('media')}>
            <Upload size={18} />
            <div>
              <strong>Carica Foto</strong>
              <span>Upload rapido dal PC o telefono</span>
            </div>
          </button>
        </div>
      </div>

      {/* Direct Guided Shortcuts */}
      <div className="dev-section-card">
        <div className="dev-card-title">Accesso Diretto alle Sezioni</div>
        <div className="dev-shortcut-list">
          <button type="button" className="dev-shortcut-row" onClick={() => setEditorTab('products')}>
            <span>Catalogo: prezzi, disponibilità, varianti, schede cura e pedigree</span>
            <span className="dev-shortcut-tag">Prodotti →</span>
          </button>
          <button type="button" className="dev-shortcut-row" onClick={() => setEditorTab('categories')}>
            <span>Macro-categorie, sottocategorie e cover della homepage</span>
            <span className="dev-shortcut-tag">Categorie →</span>
          </button>
          <button type="button" className="dev-shortcut-row" onClick={() => setEditorTab('site')}>
            <span>Hero Home, barra annunci, spedizioni, fiere, recensioni e footer</span>
            <span className="dev-shortcut-tag">Sezioni &amp; Testi →</span>
          </button>
          <button type="button" className="dev-shortcut-row" onClick={() => setEditorTab('bot')}>
            <span>Araki AI (Gemini) e Bot Ordini WhatsApp/Email</span>
            <span className="dev-shortcut-tag">AI &amp; Bot →</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== MEDIA MANAGER TAB ==================== */

const MediaManagerTab: React.FC<{ onToast: (msg: string, tone?: ToastTone) => void }> = ({ onToast }) => {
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
      const msg = res.url?.startsWith('blob:')
        ? `Foto "${file.name}" pronta in anteprima! Clicca "Salva & Pubblica" per caricarla su GitHub.`
        : `Caricata e pronta: ${res.url}`;
      setStatusMsg(msg);
      onToast(msg, 'success');
      void loadAssets();
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Errore upload';
      setStatusMsg(errText);
      onToast(errText, 'error');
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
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
            <button
              type="button"
              className="btn btn-primary btn-sm v2-btn-rounded"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              <Upload size={13} /> {uploading ? 'Caricamento...' : 'Carica Foto'}
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ width: '34px', height: '34px' }}
              onClick={() => void loadAssets()}
              title="Aggiorna libreria"
            >
              <RefreshCw size={13} className={loading ? 'dev-spin' : undefined} />
            </button>
          </div>
        </div>
        {statusMsg && (
          <div className="dev-alert-success" style={{ marginTop: '10px' }}>
            {statusMsg}
          </div>
        )}
        <div className="dev-media-grid" style={{ maxHeight: '300px', marginTop: '12px' }}>
          {assets.map((asset) => (
            <div key={asset.url} className="dev-media-tile" title={asset.url}>
              <div className="dev-media-thumb-wrap">
                <img src={asset.url} alt={asset.name} loading="lazy" decoding="async" />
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
          {globalSlots.map((slot) => (
            <div key={slot.path} className="dev-product-row">
              <img src={slot.url} alt={slot.label} className="dev-product-thumb" loading="lazy" decoding="async" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="dev-product-row-title">{slot.label}</div>
                <div className="dev-product-row-meta font-mono">{slot.url}</div>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm v2-btn-rounded"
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

/* ==================== SECURITY, MAINTENANCE & BACKUP TAB ==================== */

const SecurityBackupTab: React.FC<{ onToast: (msg: string, tone?: ToastTone) => void }> = ({ onToast }) => {
  const {
    content,
    isLocalDev,
    isDefaultPassword,
    hasLiveServer,
    hasCloudCmsSession,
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
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null);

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
      onToast('Password Owner aggiornata e salvata con hash scrypt!', 'success');
    } else {
      setPwdMsg({ ok: false, text: res.error || 'Errore aggiornamento password.' });
      onToast(res.error || 'Errore aggiornamento password.', 'error');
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
    onToast('Backup JSON scaricato!', 'success');
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SiteContent;
      if (!parsed || !Array.isArray(parsed.products) || !parsed.brand) {
        throw new Error('Il file JSON non corrisponde alla struttura del sito.');
      }
      importContent(parsed);
      onToast('JSON importato in bozza! Clicca "Salva & Pubblica" per renderlo permanente.', 'info');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Errore importazione JSON', 'error');
    }
  };

  return (
    <div className="dev-form-stack">
      {/* Cloudflare Server-Side GitHub Publish Status */}
      <div className="dev-section-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <GitBranch size={17} color="#34d399" />
            <div className="dev-card-title" style={{ margin: 0 }}>
              Pubblicazione Automatica su GitHub
            </div>
          </div>
          <span
            className="font-mono"
            style={{
              fontSize: '0.68rem',
              padding: '3px 9px',
              borderRadius: '999px',
              background: hasCloudCmsSession ? 'rgba(16, 185, 129, 0.16)' : 'rgba(245, 158, 11, 0.16)',
              color: hasCloudCmsSession ? '#34d399' : '#fbbf24',
              border: `1px solid ${hasCloudCmsSession ? 'rgba(16, 185, 129, 0.35)' : 'rgba(245, 158, 11, 0.35)'}`,
            }}
          >
            {hasCloudCmsSession ? 'ATTIVO (/api/cms)' : 'LOCALE'}
          </span>
        </div>

        <p className="dev-hint" style={{ margin: '0 0 8px', lineHeight: 1.55 }}>
          Ogni salvataggio invia <code className="font-mono">src/data/siteContent.json</code> e le nuove foto in{' '}
          <code className="font-mono">public/assets/uploads/</code> a{' '}
          <code className="font-mono">
            {GITHUB_OWNER}/{GITHUB_REPO}
          </code>{' '}
          (branch <code className="font-mono">{GITHUB_BRANCH}</code>) tramite Cloudflare Pages Function{' '}
          <code className="font-mono">/api/cms</code>.
        </p>

        <div className="dev-hint" style={{ fontSize: '0.74rem', lineHeight: 1.5 }}>
          Sicurezza: <code className="font-mono">ADMIN_PASSWORD</code> e{' '}
          <code className="font-mono">GITHUB_TOKEN</code> sono protetti lato server su Cloudflare Pages.
        </div>

        {pendingGithubPhotosCount > 0 && (
          <div className="dev-alert-warn" style={{ marginTop: '10px' }}>
            Hai <strong>{pendingGithubPhotosCount}</strong>{' '}
            {pendingGithubPhotosCount === 1 ? 'nuova foto pronta' : 'nuove foto pronte'} per il prossimo push.
          </div>
        )}

        {lastGithubCommit && (
          <div
            className="dev-alert-success"
            style={{
              marginTop: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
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
      </div>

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
                    ? 'Manutenzione attivata in bozza (clicca "Salva & Pubblica" per applicarla).'
                    : 'Manutenzione disattivata in bozza (clicca "Salva & Pubblica" per riaprire il sito).',
                  'info',
                );
              }}
            />
            <span>{maint.enabled ? 'ATTIVA' : 'SPENTA'}</span>
          </label>
        </div>

        <p className="dev-hint" style={{ margin: '0 0 12px' }}>
          Quando è attiva e pubblicata, i visitatori vedono la schermata di manutenzione mentre tu lavori liberamente.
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

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            marginBottom: '12px',
          }}
        >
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
            className="btn btn-outline btn-sm v2-btn-rounded"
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
            className="btn btn-primary btn-sm v2-btn-rounded"
            style={{ flex: 1 }}
            disabled={isSaving || !isDirty}
            onClick={async () => {
              const res = await publishChanges();
              if (res.ok) {
                onToast(
                  res.message ||
                    (maint.enabled
                      ? 'Sito ora PRIVATO (Manutenzione pubblicata)!'
                      : 'Sito ora PUBBLICO e online!'),
                  'success',
                );
              } else {
                onToast(res.error || 'Errore durante il salvataggio.', 'error');
              }
            }}
          >
            <Save size={14} />{' '}
            {isSaving ? 'Pubblicazione...' : hasCloudCmsSession ? 'Salva su GitHub' : 'Salva & Pubblica'}
          </button>
        </div>
      </div>

      {/* Domain Access Info & Lock */}
      <div className="dev-section-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <Globe size={17} color="#34d399" />
          <div className="dev-card-title" style={{ margin: 0 }}>
            Accesso Riservato &amp; Anteprima Visitatore
          </div>
        </div>
        <p className="dev-hint" style={{ margin: '0 0 8px', lineHeight: 1.5 }}>
          I visitatori <strong>non vedono nessun pulsante</strong> di modifica. Puoi sbloccare lo Studio in 3 modi:
        </p>
        <div className="dev-hint" style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <div>1. Apri <code className="font-mono">https://tuodominio.it/#/admin</code></div>
          <div>2. Premi <code className="font-mono">Ctrl + Shift + E</code> (da PC/Mac)</div>
          <div>3. Fai <strong>5 clic rapidi</strong> sulla riga copyright nel Footer (da smartphone)</div>
        </div>
        <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm v2-btn-rounded"
            style={{ flex: 1 }}
            onClick={() => {
              void logoutOwner();
              onToast('Studio bloccato: ora vedi il sito esattamente come un visitatore.', 'info');
            }}
          >
            <LogOut size={14} /> {isLocalDev ? 'Anteprima Visitatore (Blocca)' : 'Esci e Blocca Studio'}
          </button>
        </div>
      </div>

      {/* Local Node Server Password Change (only visible when local Node server active) */}
      {(hasLiveServer || isLocalDev) && (
        <form className="dev-section-card" onSubmit={handlePasswordSubmit}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <KeyRound size={16} color="var(--crimson-bright)" />
            <div className="dev-card-title" style={{ margin: 0 }}>
              Password Server Locale {isDefaultPassword ? '(Default — Cambiala!)' : '(Personalizzata ✓)'}
            </div>
          </div>
          <p className="dev-hint" style={{ margin: '0 0 10px' }}>
            Salvata lato server locale con cifratura <code className="font-mono">scrypt</code>.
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
            className="btn btn-primary btn-sm v2-btn-rounded"
            disabled={pwdSaving || newPwd.trim().length < 8 || !hasLiveServer}
          >
            <Lock size={13} /> {pwdSaving ? 'Aggiorno...' : 'Salva Nuova Password'}
          </button>
        </form>
      )}

      {/* Backup & JSON Export/Import */}
      <div className="dev-section-card">
        <div className="dev-card-title">Backup &amp; Ripristino JSON</div>
        <p className="dev-hint">
          Esporta in qualsiasi momento uno snapshot completo di catalogo, categorie, riproduttori e testi, oppure ripristina un backup precedente.
        </p>
        {saveError && <div className="dev-alert-error">{saveError}</div>}
        {lastSavedAt && (
          <div className="dev-alert-success">
            {lastSaveSummary || `Ultimo salvataggio: ${new Date(lastSavedAt).toLocaleTimeString('it-IT')}`}
          </div>
        )}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
          <button type="button" className="btn btn-outline btn-sm v2-btn-rounded" style={{ flex: 1 }} onClick={handleExport}>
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
            className="btn btn-outline btn-sm v2-btn-rounded"
            style={{ flex: 1 }}
            onClick={() => importInputRef.current?.click()}
          >
            <Upload size={14} /> Ripristina JSON
          </button>
        </div>
        {isDirty && (
          <div style={{ marginTop: '8px' }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-full"
              onClick={() => {
                if (window.confirm('Scartare tutte le modifiche non salvate?')) {
                  discardChanges();
                  onToast('Modifiche non salvate ripristinate.', 'info');
                }
              }}
            >
              <RotateCcw size={14} /> Annulla tutte le modifiche in bozza
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== SECTION METADATA FOR SIDEBAR & HEADER ==================== */

interface NavItemConfig {
  id: DevEditorTab;
  group: 'overview' | 'catalog' | 'system';
  label: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  icon: React.FC<{ size?: number }>;
}

const STUDIO_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'home',
    group: 'overview',
    label: 'Dashboard',
    shortLabel: 'Home',
    title: 'Panoramica Studio',
    subtitle: 'Stato del sito, manutenzione rapida e scorciatoie operative.',
    icon: LayoutDashboard,
  },
  {
    id: 'products',
    group: 'catalog',
    label: 'Prodotti',
    shortLabel: 'Prodotti',
    title: 'Catalogo Prodotti',
    subtitle: 'Aggiungi, modifica, riordina specie, prezzi, varianti, stabulazione e pedigree.',
    icon: Package,
  },
  {
    id: 'categories',
    group: 'catalog',
    label: 'Categorie',
    shortLabel: 'Categorie',
    title: 'Macro & Sottocategorie',
    subtitle: 'Gestisci la struttura del catalogo e le immagini di copertina.',
    icon: FolderTree,
  },
  {
    id: 'site',
    group: 'catalog',
    label: 'Sezioni & Testi',
    shortLabel: 'Sezioni',
    title: 'Contenuti & Sezioni del Sito',
    subtitle: 'Hero, barra annunci, spedizioni LAG, Chi Siamo, fiere, recensioni e footer.',
    icon: FileText,
  },
  {
    id: 'breeding',
    group: 'catalog',
    label: 'Riproduttori & Genealogie',
    shortLabel: 'Riproduttori',
    title: 'Database Riproduttori, Coppie & Genealogie',
    subtitle: 'Gestisci schede riproduttori, alberi genealogici automatici, coppie stagionali e galleria.',
    icon: Dna,
  },
  {
    id: 'media',
    group: 'catalog',
    label: 'Libreria Media',
    shortLabel: 'Media',
    title: 'Libreria Foto & Immagini Globali',
    subtitle: 'Carica nuove immagini e aggiorna logo, hero e cover principali.',
    icon: ImageIcon,
  },
  {
    id: 'bot',
    group: 'system',
    label: 'Araki AI & Bot',
    shortLabel: 'AI & Bot',
    title: 'Assistente Araki AI & Bot Ordini',
    subtitle: 'Configura chatbot Gemini, indice video YouTube e notifiche WhatsApp/Email.',
    icon: Bot,
  },
  {
    id: 'security',
    group: 'system',
    label: 'Manutenzione & Accesso',
    shortLabel: 'Sistema',
    title: 'Manutenzione, Pubblicazione & Backup',
    subtitle: 'Modalità privata, sincronizzazione GitHub, sessione proprietario e backup JSON.',
    icon: ShieldCheck,
  },
];

const NAV_GROUPS: { id: NavItemConfig['group']; label: string }[] = [
  { id: 'overview', label: 'Panoramica' },
  { id: 'catalog', label: 'Catalogo & Contenuti' },
  { id: 'system', label: 'Sistema & Automazioni' },
];

/* ==================== MAIN OWNER STUDIO SHELL ==================== */

export const DevEditorStudio: React.FC = () => {
  const {
    content,
    isDev,
    isAuthenticatedOwner,
    hasCloudCmsSession,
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

  const [compactMode, setCompactMode] = useState(false);
  const [botSubTab, setBotSubTab] = useState<'chatbot' | 'whatsapp'>('chatbot');
  const [devToast, setDevToast] = useState<StudioToast | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showDevToast = useCallback((text: string, tone: ToastTone = 'success') => {
    setDevToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setDevToast(null);
    }, 4800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleSave = async () => {
    const res = await publishChanges();
    if (res.ok) {
      showDevToast(res.message || 'Modifiche salvate e pubblicate live!', 'success');
    } else {
      showDevToast(res.error || 'Errore durante il salvataggio.', 'error');
    }
  };

  const activeNav = STUDIO_NAV_ITEMS.find((item) => item.id === editorTab) ?? STUDIO_NAV_ITEMS[0];
  const ActiveIcon = activeNav.icon;
  const isPrivate = Boolean(content.maintenanceMode?.enabled);

  const getBadgeForTab = (id: DevEditorTab): string | null => {
    if (id === 'products') return String(content.products.length);
    if (id === 'categories') return String(content.macroCategories.length);
    if (id === 'breeding') {
      return String(
        content.breedersShowcase.pairs.length +
          content.breedersShowcase.breeders.length +
          content.gallerySection.items.length,
      );
    }
    if (id === 'security' && isPrivate) return 'OFF';
    return null;
  };

  const saveCtaLabel = isSaving
    ? hasCloudCmsSession
      ? 'Invio a GitHub...'
      : 'Salvataggio...'
    : hasCloudCmsSession
      ? pendingGithubPhotosCount > 0
        ? `Salva su GitHub (+${pendingGithubPhotosCount} foto)`
        : 'Salva & Pubblica su GitHub'
      : 'Salva & Pubblica';

  const shortSaveLabel = isSaving
    ? hasCloudCmsSession
      ? 'Invio...'
      : 'Salvo...'
    : hasCloudCmsSession
      ? 'Pubblica'
      : 'Salva';

  return (
    <>
      {/* Password-Protected Owner Login Modal */}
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
                  <button
                    type="button"
                    className="btn btn-primary btn-sm v2-btn-rounded"
                    style={{ padding: '5px 12px' }}
                    disabled={isSaving}
                    onClick={() => void handleSave()}
                  >
                    <Save size={13} /> {shortSaveLabel}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm v2-btn-rounded"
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
                title={hasCloudCmsSession ? 'Invia modifiche e foto su GitHub (branch main)' : 'Salva e pubblica subito'}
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

          {/* Backdrop behind Studio Workspace on Desktop & Mobile */}
          {editorOpen && (
            <div
              className="dev-workspace-backdrop"
              onClick={() => setEditorOpen(false)}
              aria-hidden="true"
            />
          )}

          {/* Brand-Matched Owner Studio Workspace Drawer */}
          {editorOpen && (
            <aside
              className={`dev-studio-drawer dev-studio-workspace ${compactMode ? 'is-compact' : ''}`}
              role="dialog"
              aria-modal="true"
              aria-label="Castro's Owner Studio"
            >
              {/* Sticky Top Header Bar */}
              <header className="dev-ws-topbar">
                <div className="dev-ws-brand">
                  <img
                    src={content.brand.logoImage}
                    alt={content.brand.name}
                    width={34}
                    height={34}
                    className="dev-ws-logo"
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h2 className="font-display dev-ws-title">Castro&apos;s Owner Studio</h2>
                      <span className={`dev-ws-status-pill font-mono ${isDirty ? 'is-dirty' : 'is-clean'}`}>
                        <span className="dev-ws-status-dot" />
                        {isDirty
                          ? pendingGithubPhotosCount > 0
                            ? `Bozza · +${pendingGithubPhotosCount} foto`
                            : 'Modifiche non salvate'
                          : isAuthenticatedOwner
                            ? 'Tutto pubblicato'
                            : 'Locale sincronizzato'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="dev-ws-top-actions">
                  <button
                    type="button"
                    className={`btn btn-sm v2-btn-rounded ${visualMode ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => {
                      const next = !visualMode;
                      setVisualMode(next);
                      if (next) {
                        setEditorOpen(false);
                        showDevToast('Modifica Visuale attiva: clicca testi o immagini direttamente in pagina!', 'info');
                      }
                    }}
                    title="Modifica cliccando direttamente sul sito"
                  >
                    <MousePointerClick size={14} />
                    <span className="dev-ws-hide-sm">{visualMode ? 'Visuale ON' : 'Visuale'}</span>
                  </button>

                  <button
                    type="button"
                    className="icon-btn dev-ws-hide-mobile"
                    style={{ width: '36px', height: '36px' }}
                    onClick={() => setCompactMode((c) => !c)}
                    title={compactMode ? 'Espandi workspace' : 'Riduci a pannello laterale compatto'}
                  >
                    {compactMode ? <Maximize2 size={15} /> : <Minimize2 size={15} />}
                  </button>

                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: '36px', height: '36px' }}
                    onClick={() => {
                      void logoutOwner();
                      showDevToast('Anteprima Visitatore attiva (premi Ctrl+Shift+E o #/admin per rientrare).', 'info');
                    }}
                    title="Blocca Studio / Anteprima Visitatore"
                  >
                    <Lock size={14} />
                  </button>

                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: '36px', height: '36px' }}
                    onClick={() => setEditorOpen(false)}
                    aria-label="Chiudi Owner Studio"
                  >
                    <X size={16} />
                  </button>
                </div>
              </header>

              {/* Mobile / Compact Horizontal Pill Nav Rail */}
              <nav className="dev-ws-mobile-nav" aria-label="Sezioni Owner Studio">
                {STUDIO_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const badge = getBadgeForTab(item.id);
                  const active = editorTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`dev-ws-mob-pill ${active ? 'active' : ''}`}
                      onClick={() => setEditorTab(item.id)}
                    >
                      <Icon size={14} />
                      <span>{item.shortLabel}</span>
                      {badge && <span className={`dev-ws-nav-badge ${badge === 'OFF' ? 'warn' : ''}`}>{badge}</span>}
                    </button>
                  );
                })}
              </nav>

              {/* 2-Column Body: Desktop Sidebar + Scrollable Content Pane */}
              <div className="dev-ws-main">
                {/* Desktop Left Sidebar */}
                <aside className="dev-ws-sidebar" aria-label="Menu laterale Studio">
                  {NAV_GROUPS.map((group) => (
                    <div key={group.id} className="dev-ws-nav-group">
                      <div className="dev-ws-nav-group-label font-mono">{group.label}</div>
                      {STUDIO_NAV_ITEMS.filter((i) => i.group === group.id).map((item) => {
                        const Icon = item.icon;
                        const badge = getBadgeForTab(item.id);
                        const active = editorTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`dev-ws-nav-item ${active ? 'active' : ''}`}
                            onClick={() => setEditorTab(item.id)}
                          >
                            <span className="dev-ws-nav-icon">
                              <Icon size={15} />
                            </span>
                            <span className="dev-ws-nav-label">{item.label}</span>
                            {badge && (
                              <span className={`dev-ws-nav-badge ${badge === 'OFF' ? 'warn' : ''}`}>{badge}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </aside>

                {/* Scrollable Workspace Content Area */}
                <div className="dev-ws-content">
                  <div className="dev-ws-section-header">
                    <span className="dev-ws-section-icon">
                      <ActiveIcon size={18} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <h3 className="font-display dev-ws-section-title">{activeNav.title}</h3>
                      <p className="dev-ws-section-sub">{activeNav.subtitle}</p>
                    </div>
                  </div>

                  <div className="dev-ws-section-body">
                    {editorTab === 'home' && <DashboardTab onToast={showDevToast} />}
                    {editorTab === 'products' && <ProductEditorTab />}
                    {editorTab === 'categories' && <CategoriesEditorTab onToast={(m) => showDevToast(m, 'success')} />}
                    {editorTab === 'site' && <ContentSectionsTab />}
                    {editorTab === 'breeding' && <BreedingGalleryEditorTab />}
                    {editorTab === 'media' && <MediaManagerTab onToast={showDevToast} />}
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
                          <ChatbotEditorTab onToast={(m) => showDevToast(m, 'success')} />
                        ) : (
                          <OrderBotTab onToast={(m) => showDevToast(m, 'success')} />
                        )}
                      </div>
                    )}
                    {editorTab === 'security' && <SecurityBackupTab onToast={showDevToast} />}
                  </div>
                </div>
              </div>

              {/* Inline Save Error Alert right above sticky footer */}
              {saveError && (
                <div className="dev-ws-error-strip" role="alert">
                  <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                  <span>{saveError}</span>
                </div>
              )}

              {/* Always-Accessible Sticky Bottom Publish Bar */}
              <footer className="dev-ws-footer">
                <div className="dev-ws-footer-status">
                  {isSaving ? (
                    <span className="dev-ws-footer-msg is-saving">
                      <RefreshCw size={14} className="dev-spin" />
                      <span>Sincronizzazione su GitHub in corso...</span>
                    </span>
                  ) : isDirty ? (
                    <span className="dev-ws-footer-msg is-dirty">
                      <span className="dev-status-dot private" />
                      <span>
                        <strong>Modifiche non salvate</strong>
                        {pendingGithubPhotosCount > 0 ? ` (+${pendingGithubPhotosCount} foto pronte)` : ''}
                      </span>
                    </span>
                  ) : lastGithubCommit ? (
                    <a
                      href={lastGithubCommit.url}
                      target="_blank"
                      rel="noreferrer"
                      className="dev-ws-footer-msg is-synced"
                    >
                      <Check size={14} color="#34d399" />
                      <span>
                        Pubblicato (<code className="font-mono">{lastGithubCommit.shortSha}</code>)
                      </span>
                      <ExternalLink size={12} />
                    </a>
                  ) : (
                    <span className="dev-ws-footer-msg is-synced">
                      <Check size={14} color="#34d399" />
                      <span>Tutte le modifiche sono salvate</span>
                    </span>
                  )}
                </div>

                <div className="dev-ws-footer-actions">
                  {isDirty && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm v2-btn-rounded"
                      disabled={isSaving}
                      onClick={() => {
                        if (window.confirm('Ripristinare tutte le modifiche non salvate?')) {
                          discardChanges();
                          showDevToast('Modifiche in bozza annullate.', 'info');
                        }
                      }}
                    >
                      <RotateCcw size={14} /> Annulla
                    </button>
                  )}

                  <button
                    type="button"
                    className={`btn btn-primary btn-sm v2-btn-rounded dev-ws-publish-btn ${isDirty ? 'is-ready' : ''}`}
                    disabled={isSaving || !isDirty}
                    onClick={() => void handleSave()}
                  >
                    {isSaving ? <RefreshCw size={14} className="dev-spin" /> : <Save size={14} />}
                    <span>{saveCtaLabel}</span>
                  </button>
                </div>
              </footer>
            </aside>
          )}

          {/* Modals for inline visual text edit & media picker */}
          <QuickTextEditModal />
          <MediaPickerModal />
        </>
      )}

      {/* Upgraded Visual Feedback Toast */}
      {devToast && (
        <div className={`dev-toast tone-${devToast.tone}`} role="status" aria-live="polite">
          {devToast.tone === 'error' ? (
            <AlertTriangle size={16} color="#ff6b6b" style={{ flexShrink: 0 }} />
          ) : devToast.tone === 'info' ? (
            <Sparkles size={16} color="#fbbf24" style={{ flexShrink: 0 }} />
          ) : (
            <Check size={16} color="#34d399" style={{ flexShrink: 0 }} />
          )}
          <span>{devToast.text}</span>
        </div>
      )}
    </>
  );
};

export default DevEditorStudio;
