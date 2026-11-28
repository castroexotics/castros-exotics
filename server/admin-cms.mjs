/**
 * Castro's Exotics — Owner-Only Admin Auth & Production CMS Engine
 *
 * Security model:
 * - Password salted & hashed with Node crypto.scryptSync (never stored in plaintext)
 * - Constant-time comparison with crypto.timingSafeEqual
 * - Brute-force rate limiter on /api/admin/login (6 attempts / 15 min per IP)
 * - Cryptographic 256-bit Bearer session tokens persisted in server/admin-sessions.json (7-day TTL)
 * - Public visitors can ONLY read GET /api/cms/content (zero write access)
 * - Owner can save siteContent.json (with rolling backups in server/cms-backups/) and upload images live
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_INITIAL_PASSWORD = process.env.ADMIN_PASSWORD || 'CastroAdmin2026!';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_LOGIN_ATTEMPTS = 6;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 min

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.svg']);
const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
};

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function hashPassword(plain, saltHex = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(plain), saltHex, 64).toString('hex');
  return `scrypt$${saltHex}$${derived}`;
}

function verifyPassword(plain, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, saltHex, expectedHex] = parts;
  const derivedBuf = crypto.scryptSync(String(plain), saltHex, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derivedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

function scanAssets(dir, baseDir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanAssets(full, baseDir, acc);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!IMAGE_EXTENSIONS.has(ext)) continue;
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      const stat = fs.statSync(full);
      const folder = rel.includes('/') ? rel.split('/')[0] : 'root';
      acc.push({
        url: `/assets/${rel}`,
        name: entry.name,
        folder,
        size: stat.size,
        mtimeMs: stat.mtimeMs,
      });
    }
  }
  return acc;
}

export function createAdminCmsHandler({
  projectRoot,
  serverDir,
  getConfig,
  saveConfig,
  readJsonBody,
  sendJson,
}) {
  const CONTENT_FILE = path.resolve(projectRoot, 'src/data/siteContent.json');
  const PUBLIC_ASSETS_DIR = path.resolve(projectRoot, 'public/assets');
  const PUBLIC_UPLOADS_DIR = path.resolve(PUBLIC_ASSETS_DIR, 'uploads');
  const DIST_DIR = path.resolve(projectRoot, 'dist');
  const DIST_UPLOADS_DIR = path.resolve(DIST_DIR, 'assets/uploads');
  const SESSIONS_FILE = path.resolve(serverDir, 'admin-sessions.json');
  const BACKUPS_DIR = path.resolve(serverDir, 'cms-backups');

  // Ensure initial hashed password exists in config (never stored in plaintext)
  function ensurePasswordHash() {
    const cfg = getConfig();
    if (!cfg.adminPasswordHash) {
      cfg.adminPasswordHash = hashPassword(DEFAULT_INITIAL_PASSWORD);
      cfg.adminUsingDefaultPassword = !process.env.ADMIN_PASSWORD;
      saveConfig(cfg);
    }
    return cfg;
  }
  ensurePasswordHash();

  // Persistent session store (survives server restarts)
  let sessions = {};
  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf-8'));
      if (parsed && typeof parsed === 'object') sessions = parsed;
    }
  } catch {
    sessions = {};
  }

  function persistSessions() {
    const now = Date.now();
    for (const [tok, info] of Object.entries(sessions)) {
      if (!info || info.expiresAt <= now) delete sessions[tok];
    }
    try {
      fs.writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2) + '\n', 'utf-8');
    } catch {
      /* ignore */
    }
  }

  // Per-IP login rate limiter
  const loginAttempts = new Map();
  function getClientIp(req) {
    const fwd = req.headers['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
    return req.socket?.remoteAddress || 'unknown';
  }

  function checkRateLimit(ip) {
    const now = Date.now();
    const rec = loginAttempts.get(ip);
    if (!rec || now - rec.firstAt > LOCKOUT_WINDOW_MS) {
      return { blocked: false, remaining: MAX_LOGIN_ATTEMPTS };
    }
    if (rec.count >= MAX_LOGIN_ATTEMPTS) {
      const retryMinutes = Math.max(1, Math.ceil((LOCKOUT_WINDOW_MS - (now - rec.firstAt)) / 60000));
      return { blocked: true, retryMinutes };
    }
    return { blocked: false, remaining: MAX_LOGIN_ATTEMPTS - rec.count };
  }

  function recordFailedAttempt(ip) {
    const now = Date.now();
    const rec = loginAttempts.get(ip);
    if (!rec || now - rec.firstAt > LOCKOUT_WINDOW_MS) {
      loginAttempts.set(ip, { count: 1, firstAt: now });
    } else {
      rec.count += 1;
    }
  }

  function extractBearerToken(req) {
    const auth = req.headers.authorization || '';
    if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
      return auth.slice(7).trim();
    }
    return '';
  }

  function isAuthenticated(req) {
    const token = extractBearerToken(req);
    if (!token) return false;
    const rec = sessions[token];
    if (!rec) return false;
    if (rec.expiresAt <= Date.now()) {
      delete sessions[token];
      persistSessions();
      return false;
    }
    return true;
  }

  function isLocalhostRequest(req) {
    const ip = req.socket?.remoteAddress || '';
    const host = String(req.headers.host || '');
    const isLocalIp = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
    const isLocalHost = host.startsWith('localhost:') || host.startsWith('127.0.0.1:');
    return isLocalIp && isLocalHost && process.env.NODE_ENV !== 'production';
  }

  function requireOwner(req, res) {
    if (isAuthenticated(req)) return true;
    // Allow seamless local dev editing ONLY on localhost when not in production mode
    if (isLocalhostRequest(req) && req.headers['x-enforce-auth'] !== '1') return true;
    sendJson(res, 401, {
      ok: false,
      error: 'Accesso riservato al proprietario. Effettua il login da Castro’s Studio.',
    });
    return false;
  }

  /**
   * Returns true if this handler handled the HTTP request, false otherwise.
   */
  async function handleRequest(req, res, url) {
    /* ======================== ADMIN AUTH ENDPOINTS ======================== */
    if (url === '/api/admin/status' && req.method === 'GET') {
      const cfg = ensurePasswordHash();
      sendJson(res, 200, {
        ok: true,
        authenticated: isAuthenticated(req),
        isDefaultPassword: Boolean(cfg.adminUsingDefaultPassword),
        hasLiveServer: true,
        productionMode: process.env.NODE_ENV === 'production' || process.env.SERVE_DIST === '1',
      });
      return true;
    }

    if (url === '/api/admin/login' && req.method === 'POST') {
      const ip = getClientIp(req);
      const limit = checkRateLimit(ip);
      if (limit.blocked) {
        sendJson(res, 429, {
          ok: false,
          error: `Troppi tentativi falliti. Riprova tra ${limit.retryMinutes} minuti.`,
        });
        return true;
      }

      try {
        const body = await readJsonBody(req, 64 * 1024);
        const password = typeof body?.password === 'string' ? body.password : '';
        const cfg = ensurePasswordHash();
        if (!password || !verifyPassword(password, cfg.adminPasswordHash)) {
          recordFailedAttempt(ip);
          sendJson(res, 401, { ok: false, error: 'Password errata.' });
          return true;
        }

        loginAttempts.delete(ip);
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = Date.now() + SESSION_TTL_MS;
        sessions[token] = { createdAt: Date.now(), expiresAt, ip };
        persistSessions();

        sendJson(res, 200, {
          ok: true,
          token,
          expiresAt: new Date(expiresAt).toISOString(),
          isDefaultPassword: Boolean(cfg.adminUsingDefaultPassword),
        });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Errore login' });
      }
      return true;
    }

    if (url === '/api/admin/logout' && req.method === 'POST') {
      const token = extractBearerToken(req);
      if (token && sessions[token]) {
        delete sessions[token];
        persistSessions();
      }
      sendJson(res, 200, { ok: true });
      return true;
    }

    if (url === '/api/admin/change-password' && req.method === 'POST') {
      if (!requireOwner(req, res)) return true;
      try {
        const body = await readJsonBody(req, 64 * 1024);
        const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
        const newPassword = typeof body?.newPassword === 'string' ? body.newPassword.trim() : '';
        if (newPassword.length < 8) {
          sendJson(res, 400, { ok: false, error: 'La nuova password deve avere almeno 8 caratteri.' });
          return true;
        }
        const cfg = ensurePasswordHash();
        if (currentPassword && !verifyPassword(currentPassword, cfg.adminPasswordHash)) {
          sendJson(res, 401, { ok: false, error: 'La password attuale non è corretta.' });
          return true;
        }
        // If not localhost auto-dev, require currentPassword explicitly
        if (!isLocalhostRequest(req) && !currentPassword) {
          sendJson(res, 400, { ok: false, error: 'Inserisci la password attuale per confermare.' });
          return true;
        }

        cfg.adminPasswordHash = hashPassword(newPassword);
        cfg.adminUsingDefaultPassword = false;
        saveConfig(cfg);

        // Revoke all old tokens and issue a fresh token for this session
        const freshToken = crypto.randomBytes(32).toString('hex');
        const expiresAt = Date.now() + SESSION_TTL_MS;
        sessions = { [freshToken]: { createdAt: Date.now(), expiresAt, ip: getClientIp(req) } };
        persistSessions();

        sendJson(res, 200, {
          ok: true,
          token: freshToken,
          message: 'Password proprietario aggiornata con successo!',
        });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Errore cambio password' });
      }
      return true;
    }

    /* ======================== PRODUCTION CMS ENDPOINTS ======================== */
    if (url === '/api/cms/content' && req.method === 'GET') {
      try {
        const raw = fs.readFileSync(CONTENT_FILE, 'utf-8');
        sendJson(res, 200, { ok: true, content: JSON.parse(raw) });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Errore lettura contenuto' });
      }
      return true;
    }

    if (url === '/api/cms/assets' && req.method === 'GET') {
      if (!requireOwner(req, res)) return true;
      try {
        const assets = scanAssets(PUBLIC_ASSETS_DIR, PUBLIC_ASSETS_DIR).sort((a, b) => {
          if (a.folder === 'uploads' && b.folder !== 'uploads') return -1;
          if (a.folder !== 'uploads' && b.folder === 'uploads') return 1;
          return b.mtimeMs - a.mtimeMs;
        });
        sendJson(res, 200, { ok: true, assets });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Errore scansione media' });
      }
      return true;
    }

    if (url === '/api/cms/save' && req.method === 'POST') {
      if (!requireOwner(req, res)) return true;
      try {
        const body = await readJsonBody(req, 25 * 1024 * 1024);
        if (!body || typeof body !== 'object' || !Array.isArray(body.products) || !body.brand) {
          sendJson(res, 400, { ok: false, error: 'Struttura contenuto non valida.' });
          return true;
        }
        // Rolling backup before overwriting (keep latest 10 snapshots)
        try {
          if (fs.existsSync(CONTENT_FILE)) {
            fs.mkdirSync(BACKUPS_DIR, { recursive: true });
            const stamp = new Date().toISOString().replace(/[:.]/g, '-');
            fs.copyFileSync(CONTENT_FILE, path.join(BACKUPS_DIR, `siteContent-${stamp}.json`));
            const files = fs
              .readdirSync(BACKUPS_DIR)
              .filter((f) => f.endsWith('.json'))
              .sort();
            while (files.length > 10) {
              const oldest = files.shift();
              if (oldest) fs.unlinkSync(path.join(BACKUPS_DIR, oldest));
            }
          }
        } catch {
          /* non-fatal backup error */
        }

        fs.mkdirSync(path.dirname(CONTENT_FILE), { recursive: true });
        fs.writeFileSync(CONTENT_FILE, JSON.stringify(body, null, 2) + '\n', 'utf-8');
        sendJson(res, 200, { ok: true, savedAt: new Date().toISOString() });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Errore salvataggio' });
      }
      return true;
    }

    if (url === '/api/cms/upload-image' && req.method === 'POST') {
      if (!requireOwner(req, res)) return true;
      try {
        const body = await readJsonBody(req, 25 * 1024 * 1024);
        if (!body?.dataUrl || typeof body.dataUrl !== 'string') {
          sendJson(res, 400, { ok: false, error: 'Immagine mancante.' });
          return true;
        }
        const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(body.dataUrl);
        if (!match) {
          sendJson(res, 400, { ok: false, error: 'Formato immagine non supportato.' });
          return true;
        }
        const ext = MIME_TO_EXT[match[1].toLowerCase()];
        if (!ext) {
          sendJson(res, 400, { ok: false, error: `Tipo immagine non supportato: ${match[1]}` });
          return true;
        }
        const baseRaw = path.basename(body.filename || 'upload', path.extname(body.filename || ''));
        const safeBase =
          baseRaw
            .toLowerCase()
            .replace(/[^a-z0-9-_]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 48) || 'image';

        const finalName = `${safeBase}-${Date.now()}${ext}`;
        const targetPath = path.resolve(PUBLIC_UPLOADS_DIR, finalName);
        if (!targetPath.startsWith(PUBLIC_UPLOADS_DIR)) {
          sendJson(res, 400, { ok: false, error: 'Percorso file non valido.' });
          return true;
        }

        const buffer = Buffer.from(match[2], 'base64');
        fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
        fs.writeFileSync(targetPath, buffer);

        // Also mirror into dist/assets/uploads if dist exists so production domain serves it immediately!
        if (fs.existsSync(DIST_DIR)) {
          fs.mkdirSync(DIST_UPLOADS_DIR, { recursive: true });
          fs.writeFileSync(path.resolve(DIST_UPLOADS_DIR, finalName), buffer);
        }

        sendJson(res, 200, {
          ok: true,
          url: `/assets/uploads/${finalName}`,
          name: finalName,
          size: buffer.length,
        });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Errore upload immagine' });
      }
      return true;
    }

    // Serve dynamically uploaded assets or full built SPA when running in production mode
    if (
      req.method === 'GET' &&
      (process.env.NODE_ENV === 'production' || process.env.SERVE_DIST === '1') &&
      !url.startsWith('/api/') &&
      url !== '/bot-panel'
    ) {
      // 1. Check /assets/uploads/* directly from public/assets/uploads first
      if (url.startsWith('/assets/')) {
        const rel = url.slice('/assets/'.length);
        const pubCandidate = path.resolve(PUBLIC_ASSETS_DIR, rel);
        if (pubCandidate.startsWith(PUBLIC_ASSETS_DIR) && fs.existsSync(pubCandidate) && fs.statSync(pubCandidate).isFile()) {
          const ext = path.extname(pubCandidate).toLowerCase();
          res.statusCode = 200;
          res.setHeader('Content-Type', STATIC_MIME[ext] || 'application/octet-stream');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          fs.createReadStream(pubCandidate).pipe(res);
          return true;
        }
      }
      // 2. Serve built dist/ files with SPA fallback to dist/index.html
      if (fs.existsSync(DIST_DIR)) {
        const cleanRel = url === '/' ? 'index.html' : url.replace(/^\/+/, '');
        const candidate = path.resolve(DIST_DIR, cleanRel);
        const fileToServe =
          candidate.startsWith(DIST_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()
            ? candidate
            : path.join(DIST_DIR, 'index.html');
        if (fs.existsSync(fileToServe)) {
          const ext = path.extname(fileToServe).toLowerCase();
          res.statusCode = 200;
          res.setHeader('Content-Type', STATIC_MIME[ext] || 'application/octet-stream');
          fs.createReadStream(fileToServe).pipe(res);
          return true;
        }
      }
    }

    return false;
  }

  return { handleRequest };
}
