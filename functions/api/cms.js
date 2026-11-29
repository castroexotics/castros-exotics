/**
 * Cloudflare Pages Function — /api/cms
 *
 * Serverless backend for Castro's Owner Studio.
 * - Verifies Owner password against `context.env.ADMIN_PASSWORD` (constant-time SHA-256 comparison)
 * - Uses server-side `context.env.GITHUB_TOKEN` to push atomic commits (src/data/siteContent.json + uploaded photos)
 *   to `castroexotics/castros-exotics` (branch `main`) via GitHub Git Data API
 * - ZERO hardcoded passwords or GitHub tokens anywhere in code
 * - 100% Web APIs (Cloudflare Workers / Pages Functions compatible)
 */

const GITHUB_OWNER = 'castroexotics';
const GITHUB_REPO = 'castros-exotics';
const GITHUB_BRANCH = 'main';
const GITHUB_CONTENT_PATH = 'src/data/siteContent.json';
const GITHUB_API_BASE = 'https://api.github.com';

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.svg']);
const SAFE_UPLOAD_PATH_RE = /^public\/assets\/uploads\/[a-z0-9][a-z0-9._-]{0,110}\.(jpg|jpeg|png|webp|avif|gif|svg)$/i;

const MAX_FAILED_ATTEMPTS = 12;
const FAILED_WINDOW_MS = 5 * 60 * 1000;
const MAX_PHOTOS_PER_COMMIT = 20;
const MAX_PHOTO_BASE64_LENGTH = 22 * 1024 * 1024; // ~16 MB binary

// In-isolate failed-auth tracker per client IP
const failedAuthBuckets = new Map();

function getClientIp(request) {
  return (
    request?.headers?.get('CF-Connecting-IP') ||
    request?.headers?.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'anonymous'
  );
}

function isAuthRateLimited(ip) {
  const now = Date.now();
  const cutoff = now - FAILED_WINDOW_MS;
  const recent = (failedAuthBuckets.get(ip) || []).filter((ts) => ts > cutoff);
  if (recent.length === 0) {
    failedAuthBuckets.delete(ip);
    return { limited: false, retryAfterSec: 0 };
  }
  failedAuthBuckets.set(ip, recent);
  if (recent.length >= MAX_FAILED_ATTEMPTS) {
    const retryAfterSec = Math.max(1, Math.ceil((recent[0] + FAILED_WINDOW_MS - now) / 1000));
    return { limited: true, retryAfterSec };
  }
  return { limited: false, retryAfterSec: 0 };
}

function recordFailedAuth(ip) {
  const now = Date.now();
  const cutoff = now - FAILED_WINDOW_MS;
  const recent = (failedAuthBuckets.get(ip) || []).filter((ts) => ts > cutoff);
  recent.push(now);
  failedAuthBuckets.set(ip, recent);
  if (failedAuthBuckets.size > 500) {
    for (const [k, v] of failedAuthBuckets.entries()) {
      if (v.every((ts) => ts <= cutoff)) failedAuthBuckets.delete(k);
    }
  }
}

function clearFailedAuth(ip) {
  failedAuthBuckets.delete(ip);
}

function getCorsHeaders(context) {
  const req = context?.request;
  const reqOrigin = req?.headers?.get('Origin')?.trim().replace(/\/+$/, '') || '';
  const reqUrlOrigin = req?.url ? new URL(req.url).origin : '';
  const envAllowed = (context?.env?.ALLOWED_ORIGIN || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const devFallbacks = envAllowed.length === 0 ? ['http://localhost:5174', 'http://127.0.0.1:5174'] : [];
  const allowedList = [...envAllowed, ...devFallbacks];

  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  };

  if (reqOrigin && (reqOrigin === reqUrlOrigin || allowedList.includes(reqOrigin))) {
    headers['Access-Control-Allow-Origin'] = reqOrigin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return headers;
}

function jsonResponse(context, payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...getCorsHeaders(context),
      ...extraHeaders,
    },
  });
}

async function sha256Bytes(value) {
  const data = new TextEncoder().encode(String(value));
  const hashBuf = await crypto.subtle.digest('SHA-256', data);
  return new Uint8Array(hashBuf);
}

async function timingSafePasswordMatch(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string') return false;
  if (!provided || !expected) return false;
  const [a, b] = await Promise.all([sha256Bytes(provided), sha256Bytes(expected)]);
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function redactSecret(text, secret) {
  if (!text || !secret) return text || '';
  return String(text).split(secret).join('[REDACTED]');
}

function buildGithubHeaders(token, hasBody = false) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'castros-exotics-pages-cms',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (hasBody) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function parseGithubError(res, token) {
  let apiMsg = '';
  try {
    const json = await res.json();
    if (json && typeof json.message === 'string') {
      apiMsg = redactSecret(json.message, token);
    }
  } catch {
    /* non-JSON error */
  }

  if (res.status === 401) {
    return 'GITHUB_TOKEN su Cloudflare Pages non valido o scaduto (HTTP 401). Aggiorna la variabile GITHUB_TOKEN nelle impostazioni di Cloudflare Pages.';
  }
  if (res.status === 403) {
    return `Permessi GITHUB_TOKEN insufficienti (HTTP 403)${apiMsg ? `: ${apiMsg}` : ''}. Assicurati che il token abbia il permesso "Contents: Read and write" su ${GITHUB_OWNER}/${GITHUB_REPO}.`;
  }
  if (res.status === 404) {
    return `Repository o branch "${GITHUB_BRANCH}" non trovato su GitHub (HTTP 404). Verifica che GITHUB_TOKEN abbia accesso a ${GITHUB_OWNER}/${GITHUB_REPO}.`;
  }
  if (res.status === 409 || res.status === 422) {
    return `Conflitto di sincronizzazione su GitHub (HTTP ${res.status})${apiMsg ? `: ${apiMsg}` : ''}. Riprova a salvare tra qualche secondo.`;
  }
  return `Errore GitHub API (HTTP ${res.status})${apiMsg ? `: ${apiMsg}` : ''}`;
}

async function githubRequest(endpoint, token, options = {}) {
  const hasBody = options.body !== undefined;
  const res = await fetch(`${GITHUB_API_BASE}${endpoint}`, {
    method: options.method || 'GET',
    headers: buildGithubHeaders(token, hasBody),
    body: hasBody ? JSON.stringify(options.body) : undefined,
  });
  if (!res.ok) {
    throw new Error(await parseGithubError(res, token));
  }
  return res.json();
}

async function listRepoAssets(token) {
  const res = await fetch(
    `${GITHUB_API_BASE}/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/trees/${GITHUB_BRANCH}?recursive=1`,
    { headers: buildGithubHeaders(token, false) },
  );
  if (!res.ok) {
    throw new Error(await parseGithubError(res, token));
  }
  const data = await res.json();
  if (!Array.isArray(data?.tree)) return [];

  const now = Date.now();
  const assets = [];
  for (const item of data.tree) {
    if (item.type !== 'blob' || typeof item.path !== 'string' || !item.path.startsWith('public/assets/')) {
      continue;
    }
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
}

async function pushAtomicCommit({ token, contentJson, pendingPhotos, commitMessage }) {
  // 1. Validate siteContent.json structure before touching GitHub
  if (typeof contentJson !== 'string' || !contentJson.trim()) {
    throw new Error('Contenuto siteContent.json mancante.');
  }
  let parsedContent;
  try {
    parsedContent = JSON.parse(contentJson);
  } catch {
    throw new Error('Formato JSON di siteContent.json non valido.');
  }
  if (!parsedContent || typeof parsedContent !== 'object' || !parsedContent.brand || !Array.isArray(parsedContent.products)) {
    throw new Error('Struttura di siteContent.json non valida (mancano brand o products).');
  }

  // 2. Validate uploaded photos against strict path allowlist
  const safePhotos = new Map();
  if (Array.isArray(pendingPhotos)) {
    if (pendingPhotos.length > MAX_PHOTOS_PER_COMMIT) {
      throw new Error(`Puoi caricare al massimo ${MAX_PHOTOS_PER_COMMIT} nuove foto per singolo salvataggio.`);
    }
    for (const item of pendingPhotos) {
      if (!item || typeof item !== 'object') continue;
      const repoPath = typeof item.repoPath === 'string' ? item.repoPath.trim() : '';
      const base64 = typeof item.base64 === 'string' ? item.base64.trim() : '';
      if (!repoPath || repoPath.includes('..') || !SAFE_UPLOAD_PATH_RE.test(repoPath)) {
        throw new Error(`Percorso foto non consentito: ${repoPath || '(vuoto)'}`);
      }
      if (!base64 || base64.length > MAX_PHOTO_BASE64_LENGTH) {
        throw new Error(`Immagine non valida o troppo grande: ${repoPath}`);
      }
      safePhotos.set(repoPath, base64);
    }
  }

  // 3. Read current branch ref -> base commit SHA
  const refData = await githubRequest(
    `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/ref/heads/${GITHUB_BRANCH}`,
    token,
  );
  const baseCommitSha = refData?.object?.sha;
  if (!baseCommitSha) {
    throw new Error(`Impossibile leggere lo SHA del branch ${GITHUB_BRANCH}.`);
  }

  // 4. Read base commit -> base tree SHA
  const commitData = await githubRequest(
    `/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/commits/${baseCommitSha}`,
    token,
  );
  const baseTreeSha = commitData?.tree?.sha;
  if (!baseTreeSha) {
    throw new Error('Impossibile leggere il git tree corrente su GitHub.');
  }

  // 5. Create blobs for uploaded photos + src/data/siteContent.json
  const treeEntries = [];

  for (const [repoPath, base64] of safePhotos.entries()) {
    const blob = await githubRequest(`/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/blobs`, token, {
      method: 'POST',
      body: {
        content: base64,
        encoding: 'base64',
      },
    });
    treeEntries.push({
      path: repoPath,
      mode: '100644',
      type: 'blob',
      sha: blob.sha,
    });
  }

  const normalizedContentJson = `${JSON.stringify(parsedContent, null, 2)}\n`;
  const contentBlob = await githubRequest(`/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/blobs`, token, {
    method: 'POST',
    body: {
      content: normalizedContentJson,
      encoding: 'utf-8',
    },
  });
  treeEntries.push({
    path: GITHUB_CONTENT_PATH,
    mode: '100644',
    type: 'blob',
    sha: contentBlob.sha,
  });

  // 6. Create new tree extending baseTreeSha
  const newTree = await githubRequest(`/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/trees`, token, {
    method: 'POST',
    body: {
      base_tree: baseTreeSha,
      tree: treeEntries,
    },
  });

  // 7. Create commit
  const photoCount = safePhotos.size;
  const cleanCustomMsg =
    typeof commitMessage === 'string' && commitMessage.trim()
      ? commitMessage.trim().slice(0, 140)
      : '';
  const finalCommitMsg =
    cleanCustomMsg ||
    (photoCount > 0
      ? `chore(cms): aggiorna catalogo, testi e ${photoCount} foto da Owner Studio`
      : 'chore(cms): aggiorna prodotti e testi da Owner Studio');

  const newCommit = await githubRequest(`/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/commits`, token, {
    method: 'POST',
    body: {
      message: finalCommitMsg,
      tree: newTree.sha,
      parents: [baseCommitSha],
    },
  });

  // 8. Update branch ref heads/main
  await githubRequest(`/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/refs/heads/${GITHUB_BRANCH}`, token, {
    method: 'PATCH',
    body: {
      sha: newCommit.sha,
      force: false,
    },
  });

  return {
    commitSha: newCommit.sha,
    shortSha: newCommit.sha.slice(0, 7),
    commitUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/commit/${newCommit.sha}`,
    uploadedPhotosCount: photoCount,
  };
}

export async function onRequestOptions(context) {
  return new Response(null, { status: 204, headers: getCorsHeaders(context) });
}

export async function onRequestGet(context) {
  const adminPasswordSet = Boolean((context?.env?.ADMIN_PASSWORD || '').trim());
  const githubTokenSet = Boolean((context?.env?.GITHUB_TOKEN || '').trim());
  return jsonResponse(context, {
    ok: true,
    endpoint: '/api/cms',
    repo: `${GITHUB_OWNER}/${GITHUB_REPO}`,
    branch: GITHUB_BRANCH,
    configured: {
      adminPassword: adminPasswordSet,
      githubToken: githubTokenSet,
    },
  });
}

export async function onRequestPost(context) {
  const ip = getClientIp(context.request);
  const rate = isAuthRateLimited(ip);
  if (rate.limited) {
    return jsonResponse(
      context,
      {
        ok: false,
        error: `Troppi tentativi di accesso errati. Riprova tra ${rate.retryAfterSec} secondi.`,
      },
      429,
      { 'Retry-After': String(rate.retryAfterSec) },
    );
  }

  const expectedPassword = (context?.env?.ADMIN_PASSWORD || '').trim();
  const githubToken = (context?.env?.GITHUB_TOKEN || '').trim();

  if (!expectedPassword) {
    return jsonResponse(
      context,
      {
        ok: false,
        error:
          'Variabile d\'ambiente ADMIN_PASSWORD non configurata su Cloudflare Pages (Settings → Variables and Secrets).',
      },
      503,
    );
  }

  let body;
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse(context, { ok: false, error: 'Richiesta JSON non valida.' }, 400);
  }

  const action = typeof body?.action === 'string' ? body.action.trim().toLowerCase() : 'publish';
  const providedPassword = typeof body?.password === 'string' ? body.password.trim() : '';

  const isPasswordValid = await timingSafePasswordMatch(providedPassword, expectedPassword);
  if (!isPasswordValid) {
    recordFailedAuth(ip);
    return jsonResponse(context, { ok: false, error: 'Password proprietario errata.' }, 401);
  }

  clearFailedAuth(ip);

  // Action 1: Verify password only (Owner Studio login)
  if (action === 'verify' || action === 'login') {
    return jsonResponse(context, {
      ok: true,
      githubConfigured: Boolean(githubToken),
      repo: `${GITHUB_OWNER}/${GITHUB_REPO}`,
      branch: GITHUB_BRANCH,
    });
  }

  // Action 2: List media assets from GitHub repository
  if (action === 'assets') {
    try {
      const assets = await listRepoAssets(githubToken);
      return jsonResponse(context, { ok: true, assets });
    } catch (err) {
      return jsonResponse(
        context,
        {
          ok: false,
          error: redactSecret(err instanceof Error ? err.message : 'Errore caricamento libreria media.', githubToken),
        },
        502,
      );
    }
  }

  // Action 3: Publish updated siteContent.json + uploaded photos atomically to GitHub
  if (action === 'publish') {
    if (!githubToken) {
      return jsonResponse(
        context,
        {
          ok: false,
          error:
            'Variabile d\'ambiente GITHUB_TOKEN non configurata su Cloudflare Pages (Settings → Variables and Secrets).',
        },
        503,
      );
    }

    try {
      const result = await pushAtomicCommit({
        token: githubToken,
        contentJson: body?.contentJson,
        pendingPhotos: body?.pendingPhotos,
        commitMessage: body?.commitMessage,
      });
      return jsonResponse(context, {
        ok: true,
        ...result,
      });
    } catch (err) {
      return jsonResponse(
        context,
        {
          ok: false,
          error: redactSecret(
            err instanceof Error ? err.message : 'Errore durante la pubblicazione su GitHub.',
            githubToken,
          ),
        },
        502,
      );
    }
  }

  return jsonResponse(context, { ok: false, error: `Azione CMS non supportata: ${action}` }, 400);
}
