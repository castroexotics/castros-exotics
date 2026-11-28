import type { CmsAssetEntry } from '../context/SiteContentContext';

export const GITHUB_OWNER = 'castroexotics';
export const GITHUB_REPO = 'castros-exotics';
export const GITHUB_BRANCH = 'main';
export const GITHUB_CONTENT_PATH = 'src/data/siteContent.json';
export const GITHUB_PAT_STORAGE_KEY = 'castros_owner_github_pat';

const GITHUB_API_BASE = 'https://api.github.com';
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

export interface GithubConnectionResult {
  ok: boolean;
  repoFullName?: string;
  defaultBranch?: string;
  canPush?: boolean;
  error?: string;
}

export interface GithubPublishResult {
  ok: boolean;
  commitSha?: string;
  shortSha?: string;
  commitUrl?: string;
  uploadedPhotosCount?: number;
  error?: string;
}

export function getStoredGithubPat(): string {
  try {
    return (localStorage.getItem(GITHUB_PAT_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
}

export function setStoredGithubPat(token: string): void {
  const cleaned = token.trim();
  try {
    if (cleaned) {
      localStorage.setItem(GITHUB_PAT_STORAGE_KEY, cleaned);
    } else {
      localStorage.removeItem(GITHUB_PAT_STORAGE_KEY);
    }
  } catch {
    /* ignore storage quota errors */
  }
}

export function clearStoredGithubPat(): void {
  try {
    localStorage.removeItem(GITHUB_PAT_STORAGE_KEY);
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

function buildGithubHeaders(token?: string, hasBody = false): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const trimmed = (token || '').trim();
  if (trimmed) {
    headers.Authorization = `Bearer ${trimmed}`;
  }
  if (hasBody) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function parseGithubError(res: Response): Promise<string> {
  let apiMsg = '';
  try {
    const json = (await res.json()) as { message?: string };
    if (json && typeof json.message === 'string') {
      apiMsg = json.message;
    }
  } catch {
    /* non-JSON body */
  }

  if (res.status === 401) {
    return 'Token GitHub non valido o scaduto (HTTP 401). Controlla il Personal Access Token nella scheda Accesso.';
  }
  if (res.status === 403) {
    return `Permessi GitHub insufficienti (HTTP 403)${apiMsg ? `: ${apiMsg}` : ''}. Verifica che il token abbia il permesso "Contents: Read and write" su ${GITHUB_OWNER}/${GITHUB_REPO}.`;
  }
  if (res.status === 404) {
    return `Repository o branch "${GITHUB_BRANCH}" non trovato (HTTP 404). Assicurati che il token abbia accesso a ${GITHUB_OWNER}/${GITHUB_REPO}.`;
  }
  if (res.status === 409 || res.status === 422) {
    return `Conflitto di sincronizzazione su GitHub (HTTP ${res.status})${apiMsg ? `: ${apiMsg}` : ''}. Riprova a salvare tra un attimo.`;
  }
  return `Errore GitHub API (HTTP ${res.status})${apiMsg ? `: ${apiMsg}` : ''}`;
}

async function githubRequest<T>(
  endpoint: string,
  token: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const hasBody = options.body !== undefined;
  const res = await fetch(`${GITHUB_API_BASE}${endpoint}`, {
    method: options.method || 'GET',
    headers: buildGithubHeaders(token, hasBody),
    body: hasBody ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(await parseGithubError(res));
  }
  return (await res.json()) as T;
}

export async function testGithubConnection(token: string): Promise<GithubConnectionResult> {
  const trimmed = token.trim();
  if (!trimmed) {
    return { ok: false, error: 'Incolla prima un GitHub Personal Access Token.' };
  }
  try {
    const repo = await githubRequest<{
      full_name?: string;
      default_branch?: string;
      permissions?: { push?: boolean; admin?: boolean; maintain?: boolean };
    }>(`/repos/${GITHUB_OWNER}/${GITHUB_REPO}`, trimmed);

    const hasWritePermission = repo.permissions
      ? Boolean(repo.permissions.push || repo.permissions.admin || repo.permissions.maintain)
      : false;

    if (!hasWritePermission) {
      return {
        ok: false,
        repoFullName: repo.full_name,
        defaultBranch: repo.default_branch,
        canPush: false,
        error: `Accesso in sola lettura su ${repo.full_name || `${GITHUB_OWNER}/${GITHUB_REPO}`}. Il token deve avere il permesso "Contents: Read and write" su questo repository.`,
      };
    }

    // Also verify Git Data API access to the target branch ref (catches fine-grained PATs missing Contents permission)
    await githubRequest<{ object?: { sha?: string } }>(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/ref/heads/${GITHUB_BRANCH}`,
      trimmed,
    );

    return {
      ok: true,
      repoFullName: repo.full_name || `${GITHUB_OWNER}/${GITHUB_REPO}`,
      defaultBranch: repo.default_branch || GITHUB_BRANCH,
      canPush: true,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Impossibile contattare GitHub.',
    };
  }
}

export async function listGithubMediaAssets(token?: string): Promise<CmsAssetEntry[]> {
  try {
    const res = await fetch(
      `${GITHUB_API_BASE}/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/trees/${GITHUB_BRANCH}?recursive=1`,
      {
        headers: buildGithubHeaders(token, false),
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

      const relPath = item.path.slice('public'.length); // "/assets/..."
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

export async function pushChangesToGithub(params: {
  token: string;
  contentJson: string;
  pendingPhotos: PendingGithubPhoto[];
  commitMessage?: string;
}): Promise<GithubPublishResult> {
  const token = params.token.trim();
  if (!token) {
    return { ok: false, error: 'Nessun GitHub Personal Access Token configurato.' };
  }

  try {
    // 1. Read current branch ref -> base commit SHA
    const refData = await githubRequest<{ object?: { sha?: string } }>(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/ref/heads/${GITHUB_BRANCH}`,
      token,
    );
    const baseCommitSha = refData.object?.sha;
    if (!baseCommitSha) {
      throw new Error(`Impossibile leggere lo SHA del branch ${GITHUB_BRANCH}.`);
    }

    // 2. Read base commit -> base tree SHA
    const commitData = await githubRequest<{ tree?: { sha?: string } }>(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/commits/${baseCommitSha}`,
      token,
    );
    const baseTreeSha = commitData.tree?.sha;
    if (!baseTreeSha) {
      throw new Error('Impossibile leggere il git tree corrente su GitHub.');
    }

    // 3. Create blobs for all pending uploaded photos (base64) + src/data/siteContent.json (utf-8)
    const treeEntries: Array<{ path: string; mode: '100644'; type: 'blob'; sha: string }> = [];

    // Deduplicate pending photos by repoPath (keep latest if same path)
    const uniquePhotos = new Map<string, PendingGithubPhoto>();
    for (const photo of params.pendingPhotos) {
      uniquePhotos.set(photo.repoPath, photo);
    }

    for (const photo of uniquePhotos.values()) {
      const blob = await githubRequest<{ sha: string }>(
        `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/blobs`,
        token,
        {
          method: 'POST',
          body: {
            content: photo.base64,
            encoding: 'base64',
          },
        },
      );
      treeEntries.push({
        path: photo.repoPath,
        mode: '100644',
        type: 'blob',
        sha: blob.sha,
      });
    }

    const contentBlob = await githubRequest<{ sha: string }>(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/blobs`,
      token,
      {
        method: 'POST',
        body: {
          content: params.contentJson,
          encoding: 'utf-8',
        },
      },
    );
    treeEntries.push({
      path: GITHUB_CONTENT_PATH,
      mode: '100644',
      type: 'blob',
      sha: contentBlob.sha,
    });

    // 4. Create new tree extending baseTreeSha
    const newTree = await githubRequest<{ sha: string }>(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/trees`,
      token,
      {
        method: 'POST',
        body: {
          base_tree: baseTreeSha,
          tree: treeEntries,
        },
      },
    );

    // 5. Create new commit
    const photoCount = uniquePhotos.size;
    const defaultMsg =
      photoCount > 0
        ? `chore(cms): aggiorna catalogo, testi e ${photoCount} ${photoCount === 1 ? 'foto' : 'foto'} da Owner Studio`
        : 'chore(cms): aggiorna prodotti e testi da Owner Studio';

    const newCommit = await githubRequest<{ sha: string }>(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/commits`,
      token,
      {
        method: 'POST',
        body: {
          message: params.commitMessage || defaultMsg,
          tree: newTree.sha,
          parents: [baseCommitSha],
        },
      },
    );

    // 6. Fast-forward branch ref heads/main to the new commit
    await githubRequest(
      `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/refs/heads/${GITHUB_BRANCH}`,
      token,
      {
        method: 'PATCH',
        body: {
          sha: newCommit.sha,
          force: false,
        },
      },
    );

    return {
      ok: true,
      commitSha: newCommit.sha,
      shortSha: newCommit.sha.slice(0, 7),
      commitUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/commit/${newCommit.sha}`,
      uploadedPhotosCount: photoCount,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Errore imprevisto durante il push su GitHub.',
    };
  }
}
