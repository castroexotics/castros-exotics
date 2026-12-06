import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_SITE_CONTENT, type SiteContent } from '../data/siteContent';
import {
  clearStoredCmsPassword,
  dataUrlToBase64,
  getStoredCmsPassword,
  listCmsMediaAssets,
  publishViaCmsApi,
  purgeLegacyGithubPatStorage,
  resolveContentPreviewUrls,
  sanitizeUploadFilename,
  setStoredCmsPassword,
  verifyCmsPassword,
  type PendingGithubPhoto,
} from '../utils/githubSync';

export type DevEditorTab = 'home' | 'products' | 'categories' | 'site' | 'breeding' | 'media' | 'bot' | 'security';

export interface QuickTextEditRequest {
  path: string;
  label: string;
  multiline?: boolean;
}

export interface ImagePickerRequest {
  label: string;
  currentUrl: string;
  onSelect: (newUrl: string) => void;
}

export interface CmsAssetEntry {
  url: string;
  name: string;
  folder: string;
  size: number;
  mtimeMs: number;
}

export interface GithubCommitMeta {
  sha: string;
  shortSha: string;
  url: string;
  uploadedPhotosCount: number;
  pushedAt: string;
}

export interface SavePublishResult {
  ok: boolean;
  target?: 'github' | 'server' | 'local-draft';
  message?: string;
  error?: string;
  commitUrl?: string;
  shortSha?: string;
  uploadedPhotosCount?: number;
}

interface SiteContentContextValue {
  content: SiteContent;
  /** True ONLY when the Owner is authenticated (or in local dev mode while not previewing as visitor) */
  isDev: boolean;
  isLocalDev: boolean;
  isAuthenticatedOwner: boolean;
  isDefaultPassword: boolean;
  hasLiveServer: boolean;
  hasCloudCmsSession: boolean;
  pendingGithubPhotosCount: number;
  lastGithubCommit: GithubCommitMeta | null;
  lastSaveSummary: string | null;
  visitorPreviewMode: boolean;
  setVisitorPreviewMode: React.Dispatch<React.SetStateAction<boolean>>;
  maintenancePreview: boolean;
  setMaintenancePreview: React.Dispatch<React.SetStateAction<boolean>>;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  unlockStaticDraftMode: () => void;
  loginAsOwner: (password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutOwner: () => Promise<void>;
  changeOwnerPassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  isDirty: boolean;
  isSaving: boolean;
  lastSavedAt: string | null;
  saveError: string | null;
  editorOpen: boolean;
  setEditorOpen: React.Dispatch<React.SetStateAction<boolean>>;
  visualMode: boolean;
  setVisualMode: React.Dispatch<React.SetStateAction<boolean>>;
  editorTab: DevEditorTab;
  setEditorTab: React.Dispatch<React.SetStateAction<DevEditorTab>>;
  editingProductId: string | null;
  setEditingProductId: React.Dispatch<React.SetStateAction<string | null>>;
  quickTextEdit: QuickTextEditRequest | null;
  openQuickTextEdit: (req: QuickTextEditRequest) => void;
  closeQuickTextEdit: () => void;
  imagePicker: ImagePickerRequest | null;
  openImagePicker: (req: ImagePickerRequest) => void;
  closeImagePicker: () => void;
  updateContent: (updater: (prev: SiteContent) => SiteContent) => void;
  getByPath: (path: string) => unknown;
  setByPath: (path: string, value: unknown) => void;
  getPublishableContent: () => SiteContent;
  openProductInEditor: (productId: string) => void;
  publishChanges: () => Promise<SavePublishResult>;
  saveToDisk: () => Promise<boolean>;
  fetchMediaAssets: () => Promise<CmsAssetEntry[]>;
  uploadMediaFile: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
  discardChanges: () => void;
  importContent: (next: SiteContent) => void;
}

const SiteContentContext = createContext<SiteContentContextValue | null>(null);

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

function readPath(obj: unknown, dotPath: string): unknown {
  const parts = dotPath.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function writePath<T>(obj: T, dotPath: string, value: unknown): T {
  const next = deepClone(obj);
  const parts = dotPath.split('.');
  let cur: Record<string, unknown> = next as unknown as Record<string, unknown>;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (cur[key] == null || typeof cur[key] !== 'object') {
      cur[key] = {};
    }
    cur = cur[key] as Record<string, unknown>;
  }
  cur[parts[parts.length - 1]] = value;
  return next;
}

const SESSION_OPEN_KEY = 'castros_studio_open';
const SESSION_VISUAL_KEY = 'castros_studio_visual_mode';
const SESSION_TAB_KEY = 'castros_studio_tab';
const OWNER_TOKEN_KEY = 'castros_owner_session_token';
const LOCAL_STATIC_DRAFT_KEY = 'castros_static_site_content_override';

const VALID_TABS: DevEditorTab[] = ['home', 'products', 'categories', 'site', 'breeding', 'media', 'bot', 'security'];

export const SiteContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isLocalDev = import.meta.env.DEV;

  const [adminToken, setAdminToken] = useState<string>(() => {
    try {
      return localStorage.getItem(OWNER_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });
  const [cmsPassword, setCmsPasswordState] = useState<string>(() => {
    purgeLegacyGithubPatStorage();
    return getStoredCmsPassword();
  });
  const hasCloudCmsSession = cmsPassword.trim().length > 0;
  const pendingGithubPhotosRef = useRef<Map<string, PendingGithubPhoto>>(new Map());
  const publishedPreviewAliasRef = useRef<Map<string, string>>(new Map());
  const [pendingGithubPhotosCount, setPendingGithubPhotosCount] = useState<number>(0);
  const [lastGithubCommit, setLastGithubCommit] = useState<GithubCommitMeta | null>(null);
  const [lastSaveSummary, setLastSaveSummary] = useState<string | null>(null);
  const [isAuthenticatedOwner, setIsAuthenticatedOwner] = useState<boolean>(false);
  const [isDefaultPassword, setIsDefaultPassword] = useState<boolean>(false);
  const [hasLiveServer, setHasLiveServer] = useState<boolean>(false);
  const [visitorPreviewMode, setVisitorPreviewMode] = useState<boolean>(false);
  const [maintenancePreview, setMaintenancePreview] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);

  // Active owner privileges: authenticated via Owner Login (works in production on custom domain!)
  // OR local Vite dev server (unless previewing as visitor)
  const isDev = (isAuthenticatedOwner || isLocalDev) && !visitorPreviewMode;

  const [savedSnapshot, setSavedSnapshot] = useState<SiteContent>(() => {
    // Load static fallback override if present on static-only hosting
    if (!isLocalDev) {
      try {
        const raw = localStorage.getItem(LOCAL_STATIC_DRAFT_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SiteContent;
          if (parsed && Array.isArray(parsed.products) && parsed.brand) return parsed;
        }
      } catch {
        /* ignore */
      }
    }
    return deepClone(INITIAL_SITE_CONTENT);
  });
  const [content, setContent] = useState<SiteContent>(() => deepClone(savedSnapshot));
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_OPEN_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [visualMode, setVisualMode] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_VISUAL_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [editorTab, setEditorTab] = useState<DevEditorTab>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_TAB_KEY) as DevEditorTab | null;
      return saved && VALID_TABS.includes(saved) ? saved : 'home';
    } catch {
      return 'home';
    }
  });

  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [quickTextEdit, setQuickTextEdit] = useState<QuickTextEditRequest | null>(null);
  const [imagePicker, setImagePicker] = useState<ImagePickerRequest | null>(null);

  // 1. Hydrate latest published siteContent from backend /api/cms/content (so live domain updates immediately for all visitors!)
  useEffect(() => {
    let active = true;
    const hydrateLiveContent = async () => {
      try {
        const res = await fetch('/api/cms/content');
        const ctype = res.headers.get('content-type') || '';
        if (!res.ok || !ctype.includes('application/json')) return;
        const json = (await res.json()) as { ok?: boolean; content?: SiteContent };
        if (active && json.ok && json.content && Array.isArray(json.content.products) && json.content.brand) {
          setSavedSnapshot(deepClone(json.content));
          setContent(deepClone(json.content));
        }
      } catch {
        // Static-only hosting without Node server — bundled INITIAL_SITE_CONTENT stays active
      }
    };
    void hydrateLiveContent();
    return () => {
      active = false;
    };
  }, []);

  // 2. Verify saved Owner session: Cloudflare Pages /api/cms password + optional local Node server
  useEffect(() => {
    let active = true;

    const checkCloudCmsSession = async () => {
      if (!cmsPassword.trim()) return;
      const res = await verifyCmsPassword(cmsPassword);
      if (!active) return;
      if (res.ok) {
        setIsAuthenticatedOwner(true);
      } else if (res.endpointAvailable && res.status === 401) {
        // Password changed on Cloudflare Pages -> clear stale local password
        setCmsPasswordState('');
        clearStoredCmsPassword();
      }
    };

    const checkAdminStatus = async () => {
      try {
        const headers: Record<string, string> = {};
        if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
        const res = await fetch('/api/admin/status', { headers });
        const ctype = res.headers.get('content-type') || '';
        if (!res.ok || !ctype.includes('application/json')) {
          if (active) setHasLiveServer(false);
          return;
        }
        const json = (await res.json()) as {
          ok?: boolean;
          authenticated?: boolean;
          isDefaultPassword?: boolean;
          hasLiveServer?: boolean;
        };
        if (!active || !json.ok) return;
        setHasLiveServer(Boolean(json.hasLiveServer));
        setIsDefaultPassword(Boolean(json.isDefaultPassword));
        if (json.authenticated) {
          setIsAuthenticatedOwner(true);
        } else if (adminToken) {
          setAdminToken('');
          try {
            localStorage.removeItem(OWNER_TOKEN_KEY);
          } catch {
            /* ignore */
          }
        }
      } catch {
        if (active) setHasLiveServer(false);
      }
    };

    void checkCloudCmsSession();
    void checkAdminStatus();
    return () => {
      active = false;
    };
  }, [adminToken, cmsPassword]);

  // 3. Detect secret Owner URL trigger (#/admin or ?admin=1) in BOTH dev and production
  useEffect(() => {
    const checkSecretEntry = () => {
      const hash = window.location.hash.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      if (hash === '#/admin' || hash === '#admin' || params.get('admin') === '1') {
        if (isAuthenticatedOwner || (isLocalDev && !visitorPreviewMode)) {
          setEditorOpen(true);
        } else {
          setAuthModalOpen(true);
        }
      }
    };
    checkSecretEntry();
    window.addEventListener('hashchange', checkSecretEntry);
    return () => window.removeEventListener('hashchange', checkSecretEntry);
  }, [isAuthenticatedOwner, isLocalDev, visitorPreviewMode]);

  // 4. Secret keyboard shortcut Ctrl+Shift+E (Cmd+Shift+E) — works in BOTH dev and production!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (isDev) {
          setEditorOpen((prev) => !prev);
        } else {
          setAuthModalOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDev]);

  useEffect(() => {
    if (!isDev) return;
    try {
      sessionStorage.setItem(SESSION_OPEN_KEY, editorOpen ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [isDev, editorOpen]);

  useEffect(() => {
    if (!isDev) return;
    try {
      sessionStorage.setItem(SESSION_VISUAL_KEY, visualMode ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [isDev, visualMode]);

  useEffect(() => {
    if (!isDev) return;
    try {
      sessionStorage.setItem(SESSION_TAB_KEY, editorTab);
    } catch {
      /* ignore */
    }
  }, [isDev, editorTab]);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const unlockStaticDraftMode = useCallback(() => {
    setIsAuthenticatedOwner(true);
    setVisitorPreviewMode(false);
    setAuthModalOpen(false);
    setEditorOpen(true);
  }, []);

  const loginAsOwner = useCallback(
    async (password: string): Promise<{ ok: boolean; error?: string }> => {
      const trimmed = password.trim();
      if (!trimmed) {
        return { ok: false, error: 'Inserisci la password proprietario.' };
      }

      // 1. Primary serverless login on Cloudflare Pages via /api/cms
      const cmsRes = await verifyCmsPassword(trimmed);
      if (cmsRes.ok) {
        setCmsPasswordState(trimmed);
        setStoredCmsPassword(trimmed);
        setIsAuthenticatedOwner(true);
        setVisitorPreviewMode(false);
        setAuthModalOpen(false);
        setEditorOpen(true);
        return { ok: true };
      }
      if (cmsRes.endpointAvailable) {
        return { ok: false, error: cmsRes.error || 'Password proprietario errata.' };
      }

      // 2. Fallback for local Node dev server (when /api/cms Cloudflare Function isn't running)
      if (hasLiveServer) {
        try {
          const res = await fetch('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: trimmed }),
          });
          const ctype = res.headers.get('content-type') || '';
          if (ctype.includes('application/json')) {
            const json = (await res.json()) as {
              ok?: boolean;
              token?: string;
              isDefaultPassword?: boolean;
              error?: string;
            };
            if (!res.ok || !json.ok || !json.token) {
              return { ok: false, error: json.error || 'Password errata.' };
            }
            setAdminToken(json.token);
            setIsAuthenticatedOwner(true);
            setIsDefaultPassword(Boolean(json.isDefaultPassword));
            setVisitorPreviewMode(false);
            setAuthModalOpen(false);
            setEditorOpen(true);
            try {
              localStorage.setItem(OWNER_TOKEN_KEY, json.token);
            } catch {
              /* ignore */
            }
            return { ok: true };
          }
        } catch {
          /* fall through */
        }
      }

      return {
        ok: false,
        error: cmsRes.error || 'Servizio di autenticazione /api/cms non raggiungibile.',
      };
    },
    [hasLiveServer],
  );

  const logoutOwner = useCallback(async () => {
    const tok = adminToken;
    setIsAuthenticatedOwner(false);
    setAdminToken('');
    setCmsPasswordState('');
    clearStoredCmsPassword();
    setVisualMode(false);
    setEditorOpen(false);
    if (isLocalDev) {
      setVisitorPreviewMode(true);
    }
    try {
      localStorage.removeItem(OWNER_TOKEN_KEY);
      sessionStorage.removeItem(SESSION_OPEN_KEY);
      sessionStorage.removeItem(SESSION_VISUAL_KEY);
    } catch {
      /* ignore */
    }
    if (tok && hasLiveServer) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tok}` },
        });
      } catch {
        /* ignore */
      }
    }
  }, [adminToken, isLocalDev, hasLiveServer]);

  const changeOwnerPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
        const res = await fetch('/api/admin/change-password', {
          method: 'POST',
          headers,
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const json = (await res.json()) as { ok?: boolean; token?: string; message?: string; error?: string };
        if (!res.ok || !json.ok) {
          return { ok: false, error: json.error || 'Impossibile aggiornare la password.' };
        }
        if (json.token) {
          setAdminToken(json.token);
          setIsAuthenticatedOwner(true);
          try {
            localStorage.setItem(OWNER_TOKEN_KEY, json.token);
          } catch {
            /* ignore */
          }
        }
        setIsDefaultPassword(false);
        return { ok: true, message: json.message || 'Password aggiornata!' };
      } catch {
        return { ok: false, error: 'Server Admin non raggiungibile.' };
      }
    },
    [adminToken],
  );

  const isDirty = useMemo(() => {
    return pendingGithubPhotosCount > 0 || JSON.stringify(content) !== JSON.stringify(savedSnapshot);
  }, [content, savedSnapshot, pendingGithubPhotosCount]);

  const getPublishableContent = useCallback((): SiteContent => {
    const aliasMap = new Map<string, string>(publishedPreviewAliasRef.current);
    for (const photo of pendingGithubPhotosRef.current.values()) {
      if (photo.previewUrl !== photo.publicUrl) {
        aliasMap.set(photo.previewUrl, photo.publicUrl);
      }
    }
    return resolveContentPreviewUrls(content, aliasMap);
  }, [content]);

  const updateContent = useCallback((updater: (prev: SiteContent) => SiteContent) => {
    setSaveError(null);
    setContent((prev) => updater(prev));
  }, []);

  const getByPath = useCallback((dotPath: string) => readPath(content, dotPath), [content]);

  const setByPath = useCallback((dotPath: string, value: unknown) => {
    setSaveError(null);
    setContent((prev) => writePath(prev, dotPath, value));
  }, []);

  const openQuickTextEdit = useCallback(
    (req: QuickTextEditRequest) => {
      if (!isDev) return;
      setQuickTextEdit(req);
    },
    [isDev],
  );

  const closeQuickTextEdit = useCallback(() => setQuickTextEdit(null), []);

  const openImagePicker = useCallback(
    (req: ImagePickerRequest) => {
      if (!isDev) return;
      setImagePicker(req);
    },
    [isDev],
  );

  const closeImagePicker = useCallback(() => setImagePicker(null), []);

  const openProductInEditor = useCallback(
    (productId: string) => {
      if (!isDev) return;
      setEditingProductId(productId);
      setEditorTab('products');
      setEditorOpen(true);
    },
    [isDev],
  );

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (adminToken) h.Authorization = `Bearer ${adminToken}`;
    return h;
  }, [adminToken]);

  const publishChanges = useCallback(async (): Promise<SavePublishResult> => {
    if (!isDev) {
      return { ok: false, error: 'Modalità Proprietario non attiva.' };
    }
    setIsSaving(true);
    setSaveError(null);
    try {
      const publishableContent = getPublishableContent();
      const contentJson = `${JSON.stringify(publishableContent, null, 2)}\n`;
      const activeCmsPassword = cmsPassword.trim();
      const pendingPhotos = Array.from(pendingGithubPhotosRef.current.values());

      // 1. If a local/live Node server is running, keep local disk in sync too
      let localSavedOk = false;
      let localSavedAt: string | null = null;
      let lastLocalErr = 'Impossibile salvare sul server locale';

      if (isLocalDev || hasLiveServer) {
        const endpoints = ['/api/cms/save', ...(isLocalDev ? ['/__dev-cms/save'] : [])];
        for (const ep of endpoints) {
          try {
            const res = await fetch(ep, {
              method: 'POST',
              headers: authHeaders(),
              body: contentJson,
            });
            const ctype = res.headers.get('content-type') || '';
            if (!ctype.includes('application/json')) {
              lastLocalErr = `Endpoint ${ep} non disponibile (HTTP ${res.status})`;
              continue;
            }
            const json = (await res.json()) as { ok?: boolean; savedAt?: string; error?: string };
            if (res.ok && json.ok) {
              localSavedOk = true;
              localSavedAt = json.savedAt ?? new Date().toISOString();
              break;
            }
            lastLocalErr = json.error || `Errore HTTP ${res.status}`;
            if (res.status === 401) break;
          } catch (err) {
            lastLocalErr = err instanceof Error ? err.message : lastLocalErr;
          }
        }
      }

      // 2. Publish via Cloudflare Pages Function /api/cms (server-side GITHUB_TOKEN -> castroexotics/castros-exotics main)
      if (activeCmsPassword) {
        const ghRes = await publishViaCmsApi({
          password: activeCmsPassword,
          contentJson,
          pendingPhotos,
        });
        if (!ghRes.ok || !ghRes.commitSha || !ghRes.shortSha || !ghRes.commitUrl) {
          if (ghRes.status === 401) {
            setCmsPasswordState('');
            clearStoredCmsPassword();
            setIsAuthenticatedOwner(false);
            setAuthModalOpen(true);
          }
          const errMsg = ghRes.error || 'Pubblicazione su GitHub non riuscita.';
          setSaveError(errMsg);
          return { ok: false, error: errMsg };
        }

        // Preserve previewUrl -> publicUrl aliases so active tab previews stay intact and future saves never emit blob: URLs
        for (const photo of pendingPhotos) {
          if (photo.previewUrl !== photo.publicUrl) {
            publishedPreviewAliasRef.current.set(photo.previewUrl, photo.publicUrl);
          }
        }
        pendingGithubPhotosRef.current.clear();
        setPendingGithubPhotosCount(0);

        const nowIso = new Date().toISOString();
        const uploadedCount = ghRes.uploadedPhotosCount ?? 0;
        setSavedSnapshot(deepClone(content));
        setLastSavedAt(nowIso);
        setLastGithubCommit({
          sha: ghRes.commitSha,
          shortSha: ghRes.shortSha,
          url: ghRes.commitUrl,
          uploadedPhotosCount: uploadedCount,
          pushedAt: nowIso,
        });
        try {
          localStorage.removeItem(LOCAL_STATIC_DRAFT_KEY);
        } catch {
          /* ignore */
        }

        const photoSuffix = uploadedCount > 0 ? ` + ${uploadedCount} foto` : '';
        const summary = `Pubblicato su GitHub (${ghRes.shortSha}${photoSuffix})! Cloudflare aggiornerà il sito in ~30-60s.`;
        setLastSaveSummary(summary);
        return {
          ok: true,
          target: 'github',
          message: summary,
          commitUrl: ghRes.commitUrl,
          shortSha: ghRes.shortSha,
          uploadedPhotosCount: uploadedCount,
        };
      }

      // 3. Local dev save (without Cloudflare /api/cms session)
      if (localSavedOk) {
        pendingGithubPhotosRef.current.clear();
        setPendingGithubPhotosCount(0);
        setSavedSnapshot(deepClone(content));
        setLastSavedAt(localSavedAt ?? new Date().toISOString());
        try {
          localStorage.removeItem(LOCAL_STATIC_DRAFT_KEY);
        } catch {
          /* ignore */
        }
        const summary = 'Modifiche salvate in locale!';
        setLastSaveSummary(summary);
        return { ok: true, target: 'server', message: summary };
      }

      // 4. Static host fallback if user somehow opened without verifying password
      if (!isLocalDev && !hasLiveServer) {
        setAuthModalOpen(true);
        const errMsg = 'Inserisci la Password Proprietario per pubblicare le modifiche online.';
        setSaveError(errMsg);
        return { ok: false, error: errMsg };
      }

      throw new Error(lastLocalErr);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Impossibile salvare le modifiche';
      setSaveError(msg);
      return { ok: false, error: msg };
    } finally {
      setIsSaving(false);
    }
  }, [isDev, isLocalDev, hasLiveServer, cmsPassword, authHeaders, content, getPublishableContent]);

  const saveToDisk = useCallback(async (): Promise<boolean> => {
    const res = await publishChanges();
    return res.ok;
  }, [publishChanges]);

  const fetchMediaAssets = useCallback(async (): Promise<CmsAssetEntry[]> => {
    const stagedAssets: CmsAssetEntry[] = Array.from(pendingGithubPhotosRef.current.values()).map((p) => ({
      url: p.previewUrl,
      name: `${p.name} (in coda)`,
      folder: 'uploads',
      size: p.size,
      mtimeMs: p.mtimeMs,
    }));

    const mergeUnique = (baseList: CmsAssetEntry[]): CmsAssetEntry[] => {
      const seen = new Set<string>();
      const out: CmsAssetEntry[] = [];
      for (const item of [...stagedAssets, ...baseList]) {
        if (seen.has(item.url)) continue;
        seen.add(item.url);
        out.push(item);
      }
      return out;
    };

    if (isLocalDev || hasLiveServer) {
      const endpoints = ['/api/cms/assets', ...(isLocalDev ? ['/__dev-cms/assets'] : [])];
      for (const ep of endpoints) {
        try {
          const headers: Record<string, string> = {};
          if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
          const res = await fetch(ep, { headers });
          const ctype = res.headers.get('content-type') || '';
          if (!res.ok || !ctype.includes('application/json')) continue;
          const json = (await res.json()) as { ok?: boolean; assets?: CmsAssetEntry[] };
          if (json.ok && Array.isArray(json.assets)) return mergeUnique(json.assets);
        } catch {
          /* try next */
        }
      }
    }

    const ghAssets = await listCmsMediaAssets(cmsPassword);
    return mergeUnique(ghAssets);
  }, [adminToken, isLocalDev, hasLiveServer, cmsPassword]);

  const uploadMediaFile = useCallback(
    async (file: File): Promise<{ ok: boolean; url?: string; error?: string }> => {
      if (!file.type.startsWith('image/')) {
        return { ok: false, error: 'Seleziona un file immagine valido (JPG, PNG, WEBP, AVIF, GIF).' };
      }
      if (file.size > 15 * 1024 * 1024) {
        return { ok: false, error: 'Immagine troppo grande (max 15 MB). Comprimila leggermente prima di caricarla.' };
      }

      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Impossibile leggere il file'));
        reader.readAsDataURL(file);
      });
      const base64 = dataUrlToBase64(dataUrl);

      // 1. Try local/live server upload first if available
      if (isLocalDev || hasLiveServer) {
        const endpoints = ['/api/cms/upload-image', ...(isLocalDev ? ['/__dev-cms/upload-image'] : [])];
        for (const ep of endpoints) {
          try {
            const res = await fetch(ep, {
              method: 'POST',
              headers: authHeaders(),
              body: JSON.stringify({ filename: file.name, dataUrl }),
            });
            const ctype = res.headers.get('content-type') || '';
            if (!ctype.includes('application/json')) continue;
            const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
            if (res.ok && json.ok && json.url) {
              const filename = json.url.split('/').pop() || sanitizeUploadFilename(file.name, file.type);
              pendingGithubPhotosRef.current.set(json.url, {
                previewUrl: json.url,
                publicUrl: json.url,
                repoPath: `public${json.url.startsWith('/') ? json.url : `/${json.url}`}`,
                base64,
                name: filename,
                size: file.size,
                mtimeMs: Date.now(),
              });
              setPendingGithubPhotosCount(pendingGithubPhotosRef.current.size);
              return { ok: true, url: json.url };
            }
            if (res.status === 401) {
              return { ok: false, error: json.error || 'Sessione scaduta (401).' };
            }
          } catch {
            /* fallback below */
          }
        }
      }

      // 2. Static hosting (Cloudflare Pages) / GitHub Direct Mode:
      // Stage photo in memory with instant blob: preview URL and deterministic public/assets/uploads/ path
      const safeName = sanitizeUploadFilename(file.name, file.type);
      const publicUrl = `/assets/uploads/${safeName}`;
      const repoPath = `public/assets/uploads/${safeName}`;
      const previewUrl = URL.createObjectURL(file);

      pendingGithubPhotosRef.current.set(previewUrl, {
        previewUrl,
        publicUrl,
        repoPath,
        base64,
        name: safeName,
        size: file.size,
        mtimeMs: Date.now(),
      });
      setPendingGithubPhotosCount(pendingGithubPhotosRef.current.size);
      return { ok: true, url: previewUrl };
    },
    [authHeaders, isLocalDev, hasLiveServer],
  );

  const discardChanges = useCallback(() => {
    setSaveError(null);
    for (const photo of pendingGithubPhotosRef.current.values()) {
      if (photo.previewUrl.startsWith('blob:') && !publishedPreviewAliasRef.current.has(photo.previewUrl)) {
        try {
          URL.revokeObjectURL(photo.previewUrl);
        } catch {
          /* ignore */
        }
      }
    }
    pendingGithubPhotosRef.current.clear();
    setPendingGithubPhotosCount(0);
    setContent(deepClone(savedSnapshot));
  }, [savedSnapshot]);

  const importContent = useCallback((next: SiteContent) => {
    setSaveError(null);
    setContent(deepClone(next));
  }, []);

  const value = useMemo<SiteContentContextValue>(
    () => ({
      content,
      isDev,
      isLocalDev,
      isAuthenticatedOwner,
      isDefaultPassword,
      hasLiveServer,
      hasCloudCmsSession,
      pendingGithubPhotosCount,
      lastGithubCommit,
      lastSaveSummary,
      visitorPreviewMode,
      setVisitorPreviewMode,
      maintenancePreview,
      setMaintenancePreview,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      unlockStaticDraftMode,
      loginAsOwner,
      logoutOwner,
      changeOwnerPassword,
      isDirty,
      isSaving,
      lastSavedAt,
      saveError,
      editorOpen,
      setEditorOpen,
      visualMode,
      setVisualMode,
      editorTab,
      setEditorTab,
      editingProductId,
      setEditingProductId,
      quickTextEdit,
      openQuickTextEdit,
      closeQuickTextEdit,
      imagePicker,
      openImagePicker,
      closeImagePicker,
      updateContent,
      getByPath,
      setByPath,
      getPublishableContent,
      openProductInEditor,
      publishChanges,
      saveToDisk,
      fetchMediaAssets,
      uploadMediaFile,
      discardChanges,
      importContent,
    }),
    [
      content,
      isDev,
      isLocalDev,
      isAuthenticatedOwner,
      isDefaultPassword,
      hasLiveServer,
      hasCloudCmsSession,
      pendingGithubPhotosCount,
      lastGithubCommit,
      lastSaveSummary,
      visitorPreviewMode,
      maintenancePreview,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      unlockStaticDraftMode,
      loginAsOwner,
      logoutOwner,
      changeOwnerPassword,
      isDirty,
      isSaving,
      lastSavedAt,
      saveError,
      editorOpen,
      visualMode,
      editorTab,
      editingProductId,
      quickTextEdit,
      openQuickTextEdit,
      closeQuickTextEdit,
      imagePicker,
      openImagePicker,
      closeImagePicker,
      updateContent,
      getByPath,
      setByPath,
      getPublishableContent,
      openProductInEditor,
      publishChanges,
      saveToDisk,
      fetchMediaAssets,
      uploadMediaFile,
      discardChanges,
      importContent,
    ],
  );

  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
};

export function useSiteContent(): SiteContentContextValue {
  const ctx = useContext(SiteContentContext);
  if (!ctx) {
    throw new Error('useSiteContent must be used inside SiteContentProvider');
  }
  return ctx;
}
