import type { CmsAssetEntry } from '../context/SiteContentContext';

export const GITHUB_OWNER = 'castroexotics';
export const GITHUB_REPO = 'castros-exotics';
export const GITHUB_BRANCH = 'main';
export const CMS_API_ENDPOINT = '/api/cms';
export const OWNER_CMS_PASSWORD_KEY = 'castros_owner_cms_password';

const LEGACY_GITHUB_PAT_KEY = 'castros_owner_github_pat';
const LEGACY_GITHUB_SESSION_KEY = 'castros_owner_github_unlocked';
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.svg']);

export interface PendingGithubPhoto {
  /** URL currently used in the browser UI (blob:... on static host or /assets/uploads/... on local dev) */
  previewUrl: string;
  /** Final site path stored in siteContent.json (e.g. /assets/uploads/foto-123.jpg) */
  publicUrl: string;
  /** File path inside the GitHub repository (e.g. public/assets/uploads/foto-123.jpg) */
  repoPath: string;
  /** Raw base64 payload (without data:image/...;base64, prefix) */
  base64: string;
  name: string;
  size: number;
  mtimeMs: number;
}

export interface CmsVerifyResult {
  ok: boolean;
  status?: number;
  endpointAvailable: boolean;
  githubConfigured?: boolean;
  repo?: string;
  branch?: string;
  error?: string;
}

export interface CmsPublishResult {
  ok: boolean;
  status?: number;
  commitSha?: string;
  shortSha?: string;
  commitUrl?: string;
  uploadedPhotosCount?: number;
  error?: string;
}

export function purgeLegacyGithubPatStorage(): void {
  try {
    localStorage.removeItem(LEGACY_GITHUB_PAT_KEY);
    localStorage.removeItem(LEGACY_GITHUB_SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export function getStoredCmsPassword(): string {
  try {
    return (localStorage.getItem(OWNER_CMS_PASSWORD_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setStoredCmsPassword(password: string): void {
  const cleaned = password.trim();
  try {
    if (cleaned) {
      localStorage.setItem(OWNER_CMS_PASSWORD_KEY, cleaned);
    } else {
      localStorage.removeItem(OWNER_CMS_PASSWORD_KEY);
    }
  } catch {
    /* ignore */
  }
}

export function clearStoredCmsPassword(): void {
  try {
    localStorage.removeItem(OWNER_CMS_PASSWORD_KEY);
  } catch {
    /* ignore */
  }
}

function getExtension(filename: string, mimeType?: string): string {
  const match = filename.toLowerCase().match(/(\.[a-z0-9]+)$/);
  if (match && IMAGE_EXTENSIONS.has(match[1])) {
    return match[1];
  }
  const mime = (mimeType || '').toLowerCase();
  if (mime.includes('png')) return '.png';
  if (mime.includes('webp')) return '.webp';
  if (mime.includes('avif')) return '.avif';
  if (mime.includes('gif')) return '.gif';
  if (mime.includes('svg')) return '.svg';
  return '.jpg';
}

export function sanitizeUploadFilename(originalName: string, mimeType?: string): string {
  const ext = getExtension(originalName, mimeType);
  const rawBase = originalName.replace(/\.[^/.]+$/, '');
  const slug = rawBase
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const safeBase = slug || 'foto';
  return `${safeBase}-${Date.now()}${ext}`;
}

export function dataUrlToBase64(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(',');
  return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
}

/**
 * Recursively replaces any temporary browser preview URLs (blob:...) inside siteContent
 * with their permanent repository public paths (/assets/uploads/...).
 */
export function resolveContentPreviewUrls<T>(value: T, aliasMap: ReadonlyMap<string, string>): T {
  if (aliasMap.size === 0) return value;

  const visit = (node: unknown): unknown => {
    if (typeof node === 'string') {
      return aliasMap.get(node) ?? node;
    }
    if (Array.isArray(node)) {
      return node.map(visit);
    }
    if (node && typeof node === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        out[k] = visit(v);
      }
      return out;
    }
    return node;
  };

  return visit(value) as T;
}

export async function verifyCmsPassword(password: string): Promise<CmsVerifyResult> {
  const cleaned = password.trim();
  if (!cleaned) {
    return { ok: false, endpointAvailable: true, error: 'Inserisci la password proprietario.' };
  }

  try {
    const res = await fetch(CMS_API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', password: cleaned }),
      cache: 'no-store',
    });
    const ctype = res.headers.get('content-type') || '';
    if (!ctype.includes('application/json')) {
      return {
        ok: false,
        status: res.status,
        endpointAvailable: false,
        error: 'Endpoint /api/cms non disponibile su questo ambiente.',
      };
    }

    const json = (await res.json()) as {
      ok?: boolean;
      githubConfigured?: boolean;
      repo?: string;
      branch?: string;
      error?: string;
    };

    if (!res.ok || !json.ok) {
      return {
        ok: false,
        status: res.status,
        endpointAvailable: true,
        error: json.error || `Verifica password non riuscita (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      status: res.status,
      endpointAvailable: true,
      githubConfigured: json.githubConfigured,
      repo: json.repo,
      branch: json.branch,
    };
  } catch (err) {
    return {
      ok: false,
      endpointAvailable: false,
      error: err instanceof Error ? err.message : 'Impossibile contattare /api/cms.',
    };
  }
}

export async function publishViaCmsApi(params: {
  password: string;
  contentJson: string;
  pendingPhotos: PendingGithubPhoto[];
  commitMessage?: string;
}): Promise<CmsPublishResult> {
  const password = params.password.trim();
  if (!password) {
    return { ok: false, status: 401, error: 'Sessione proprietario non attiva. Accedi nuovamente.' };
  }

  try {
    const res = await fetch(CMS_API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'publish',
        password,
        contentJson: params.contentJson,
        pendingPhotos: params.pendingPhotos.map((p) => ({
          repoPath: p.repoPath,
          base64: p.base64,
        })),
        commitMessage: params.commitMessage,
      }),
      cache: 'no-store',
    });

    const ctype = res.headers.get('content-type') || '';
    if (!ctype.includes('application/json')) {
      return {
        ok: false,
        status: res.status,
        error: `Endpoint /api/cms non raggiungibile (HTTP ${res.status}).`,
      };
    }

    const json = (await res.json()) as {
      ok?: boolean;
      commitSha?: string;
      shortSha?: string;
      commitUrl?: string;
      uploadedPhotosCount?: number;
      error?: string;
    };

    if (!res.ok || !json.ok) {
      return {
        ok: false,
        status: res.status,
        error: json.error || `Errore pubblicazione CMS (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      status: res.status,
      commitSha: json.commitSha,
      shortSha: json.shortSha,
      commitUrl: json.commitUrl,
      uploadedPhotosCount: json.uploadedPhotosCount ?? 0,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Errore di rete durante la pubblicazione.',
    };
  }
}

export async function listCmsMediaAssets(password?: string): Promise<CmsAssetEntry[]> {
  // 1. Prefer server-side /api/cms (uses GITHUB_TOKEN on Cloudflare Pages -> higher rate limit & works on private repos)
  if (password && password.trim()) {
    try {
      const res = await fetch(CMS_API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'assets', password: password.trim() }),
        cache: 'no-store',
      });
      const ctype = res.headers.get('content-type') || '';
      if (res.ok && ctype.includes('application/json')) {
        const json = (await res.json()) as { ok?: boolean; assets?: CmsAssetEntry[] };
        if (json.ok && Array.isArray(json.assets)) {
          return json.assets;
        }
      }
    } catch {
      /* fallback below */
    }
  }

  // 2. Public repository tree read fallback
  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/trees/${GITHUB_BRANCH}?recursive=1`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        cache: 'no-store',
      },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      tree?: Array<{ path?: string; type?: string; size?: number }>;
    };
    if (!Array.isArray(data.tree)) return [];

    const now = Date.now();
    const assets: CmsAssetEntry[] = [];
    for (const item of data.tree) {
      if (item.type !== 'blob' || !item.path || !item.path.startsWith('public/assets/')) continue;
      const lower = item.path.toLowerCase();
      const dotIdx = lower.lastIndexOf('.');
      const ext = dotIdx >= 0 ? lower.slice(dotIdx) : '';
      if (!IMAGE_EXTENSIONS.has(ext)) continue;

      const relPath = item.path.slice('public'.length);
      const afterAssets = item.path.slice('public/assets/'.length);
      const parts = afterAssets.split('/');
      const name = parts[parts.length - 1] || afterAssets;
      const topFolder = parts.length > 1 ? parts[0] : 'root';
      const folder =
        topFolder === 'uploads' || topFolder === 'products' || topFolder === 'categories'
          ? topFolder
          : 'root';

      assets.push({
        url: relPath,
        name,
        folder,
        size: typeof item.size === 'number' ? item.size : 0,
        mtimeMs: now,
      });
    }

    assets.sort((a, b) => a.name.localeCompare(b.name));
    return assets;
  } catch {
    return [];
  }
}
