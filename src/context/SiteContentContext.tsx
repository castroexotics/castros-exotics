import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_SITE_CONTENT, type SiteContent } from '../data/siteContent';

export type DevEditorTab = 'home' | 'products' | 'categories' | 'site' | 'media' | 'bot' | 'security';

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

interface SiteContentContextValue {
  content: SiteContent;
  /** True ONLY when the Owner is authenticated (or in local dev mode while not previewing as visitor) */
  isDev: boolean;
  isLocalDev: boolean;
  isAuthenticatedOwner: boolean;
  isDefaultPassword: boolean;
  hasLiveServer: boolean;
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
  openProductInEditor: (productId: string) => void;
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

const VALID_TABS: DevEditorTab[] = ['home', 'products', 'categories', 'site', 'media', 'bot', 'security'];

export const SiteContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isLocalDev = import.meta.env.DEV;

  const [adminToken, setAdminToken] = useState<string>(() => {
    try {
      return localStorage.getItem(OWNER_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });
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

  // 2. Verify saved Owner session token against /api/admin/status
  useEffect(() => {
    let active = true;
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
          // Expired or revoked token
          setIsAuthenticatedOwner(false);
          setAdminToken('');
          try {
            localStorage.removeItem(OWNER_TOKEN_KEY);
          } catch {
            /* ignore */
          }
        }
      } catch {
        setHasLiveServer(false);
      }
    };
    void checkAdminStatus();
    return () => {
      active = false;
    };
  }, [adminToken]);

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

  const loginAsOwner = useCallback(async (password: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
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
    } catch {
      return {
        ok: false,
        error: 'Server Admin non raggiungibile. Avvia il server Node (npm run start:prod o npm run bot).',
      };
    }
  }, []);

  const logoutOwner = useCallback(async () => {
    const tok = adminToken;
    setIsAuthenticatedOwner(false);
    setAdminToken('');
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
    if (tok) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tok}` },
        });
      } catch {
        /* ignore */
      }
    }
  }, [adminToken, isLocalDev]);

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
    return JSON.stringify(content) !== JSON.stringify(savedSnapshot);
  }, [content, savedSnapshot]);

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

  const saveToDisk = useCallback(async (): Promise<boolean> => {
    if (!isDev) return false;
    setIsSaving(true);
    setSaveError(null);
    try {
      // 1. Primary unified endpoint: works in BOTH production (custom domain) and local dev!
      const endpoints = ['/api/cms/save', ...(isLocalDev ? ['/__dev-cms/save'] : [])];
      let lastErr = 'Impossibile salvare sul server';

      for (const ep of endpoints) {
        try {
          const res = await fetch(ep, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify(content),
          });
          const json = (await res.json()) as { ok?: boolean; savedAt?: string; error?: string };
          if (res.ok && json.ok) {
            setSavedSnapshot(deepClone(content));
            setLastSavedAt(json.savedAt ?? new Date().toISOString());
            try {
              localStorage.removeItem(LOCAL_STATIC_DRAFT_KEY);
            } catch {
              /* ignore */
            }
            return true;
          }
          lastErr = json.error || `Errore HTTP ${res.status}`;
          if (res.status === 401) break;
        } catch (err) {
          lastErr = err instanceof Error ? err.message : lastErr;
        }
      }

      // 2. Fallback for static-only hosting (saves locally in browser + notifies owner to export JSON)
      if (!isLocalDev && !hasLiveServer) {
        try {
          localStorage.setItem(LOCAL_STATIC_DRAFT_KEY, JSON.stringify(content));
          setSavedSnapshot(deepClone(content));
          setLastSavedAt(new Date().toISOString());
          return true;
        } catch {
          /* ignore */
        }
      }

      throw new Error(lastErr);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Impossibile salvare il file');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [isDev, isLocalDev, hasLiveServer, authHeaders, content]);

  const fetchMediaAssets = useCallback(async (): Promise<CmsAssetEntry[]> => {
    const endpoints = ['/api/cms/assets', ...(isLocalDev ? ['/__dev-cms/assets'] : [])];
    for (const ep of endpoints) {
      try {
        const headers: Record<string, string> = {};
        if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
        const res = await fetch(ep, { headers });
        if (!res.ok) continue;
        const json = (await res.json()) as { ok?: boolean; assets?: CmsAssetEntry[] };
        if (json.ok && Array.isArray(json.assets)) return json.assets;
      } catch {
        /* try next */
      }
    }
    return [];
  }, [adminToken, isLocalDev]);

  const uploadMediaFile = useCallback(
    async (file: File): Promise<{ ok: boolean; url?: string; error?: string }> => {
      if (!file.type.startsWith('image/')) {
        return { ok: false, error: 'Seleziona un file immagine valido (JPG, PNG, WEBP, AVIF, GIF).' };
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Impossibile leggere il file'));
        reader.readAsDataURL(file);
      });
      const endpoints = ['/api/cms/upload-image', ...(isLocalDev ? ['/__dev-cms/upload-image'] : [])];
      let lastErr = 'Errore durante il caricamento';
      for (const ep of endpoints) {
        try {
          const res = await fetch(ep, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ filename: file.name, dataUrl }),
          });
          const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
          if (res.ok && json.ok && json.url) {
            return { ok: true, url: json.url };
          }
          lastErr = json.error || `Errore HTTP ${res.status}`;
          if (res.status === 401) break;
        } catch (err) {
          lastErr = err instanceof Error ? err.message : lastErr;
        }
      }
      return { ok: false, error: lastErr };
    },
    [authHeaders, isLocalDev],
  );

  const discardChanges = useCallback(() => {
    setSaveError(null);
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
      openProductInEditor,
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
      openProductInEditor,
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
