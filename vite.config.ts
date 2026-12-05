import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

const PROJECT_ROOT = process.cwd();
const CONTENT_FILE = path.resolve(PROJECT_ROOT, 'src/data/siteContent.json');
const ASSETS_DIR = path.resolve(PROJECT_ROOT, 'public/assets');
const UPLOADS_DIR = path.resolve(ASSETS_DIR, 'uploads');

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.svg']);
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
};

function readJsonBody(req: IncomingMessage, maxBytes = 25 * 1024 * 1024): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;

    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload troppo grande (max 25 MB)'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf-8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('JSON non valido'));
      }
    });

    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

interface AssetEntry {
  url: string;
  name: string;
  folder: string;
  size: number;
  mtimeMs: number;
}

function scanAssets(dir: string, baseDir: string, acc: AssetEntry[] = []): AssetEntry[] {
  if (!fs.existsSync(dir)) return acc;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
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

/**
 * Dev-only CMS plugin: active ONLY in `vite` dev server (`configureServer`).
 * Completely inert during `vite build` / production.
 */
function castrosDevCmsPlugin(): Plugin {
  return {
    name: 'castros-dev-cms',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0] ?? '';

        if (url === '/__dev-cms/assets' && req.method === 'GET') {
          try {
            const assets = scanAssets(ASSETS_DIR, ASSETS_DIR).sort((a, b) => {
              if (a.folder === 'uploads' && b.folder !== 'uploads') return -1;
              if (a.folder !== 'uploads' && b.folder === 'uploads') return 1;
              return b.mtimeMs - a.mtimeMs;
            });
            sendJson(res, 200, { ok: true, assets });
          } catch (err) {
            sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Errore scansione assets' });
          }
          return;
        }

        if (url === '/__dev-cms/content' && req.method === 'GET') {
          try {
            const raw = fs.readFileSync(CONTENT_FILE, 'utf-8');
            sendJson(res, 200, { ok: true, content: JSON.parse(raw) });
          } catch (err) {
            sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Errore lettura contenuto' });
          }
          return;
        }

        if (url === '/__dev-cms/save' && req.method === 'POST') {
          try {
            const body = (await readJsonBody(req)) as Record<string, unknown>;
            if (!body || typeof body !== 'object' || !Array.isArray(body.products) || !body.brand) {
              sendJson(res, 400, { ok: false, error: 'Struttura contenuto non valida' });
              return;
            }
            fs.mkdirSync(path.dirname(CONTENT_FILE), { recursive: true });
            fs.writeFileSync(CONTENT_FILE, JSON.stringify(body, null, 2) + '\n', 'utf-8');
            sendJson(res, 200, { ok: true, savedAt: new Date().toISOString() });
          } catch (err) {
            sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Errore salvataggio' });
          }
          return;
        }

        if (url === '/__dev-cms/upload-image' && req.method === 'POST') {
          try {
            const body = (await readJsonBody(req)) as { filename?: string; dataUrl?: string };
            if (!body?.dataUrl || typeof body.dataUrl !== 'string') {
              sendJson(res, 400, { ok: false, error: 'Immagine mancante' });
              return;
            }
            const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(body.dataUrl);
            if (!match) {
              sendJson(res, 400, { ok: false, error: 'Formato data URL non supportato' });
              return;
            }
            const mime = match[1].toLowerCase();
            const ext = MIME_TO_EXT[mime];
            if (!ext) {
              sendJson(res, 400, { ok: false, error: `Tipo immagine non supportato: ${mime}` });
              return;
            }

            const baseRaw = path.basename(body.filename || 'upload', path.extname(body.filename || ''));
            const safeBase = baseRaw
              .toLowerCase()
              .replace(/[^a-z0-9-_]+/g, '-')
              .replace(/^-+|-+$/g, '')
              .slice(0, 48) || 'image';

            const finalName = `${safeBase}-${Date.now()}${ext}`;
            const targetPath = path.resolve(UPLOADS_DIR, finalName);

            if (!targetPath.startsWith(UPLOADS_DIR)) {
              sendJson(res, 400, { ok: false, error: 'Percorso file non valido' });
              return;
            }

            fs.mkdirSync(UPLOADS_DIR, { recursive: true });
            const buffer = Buffer.from(match[2], 'base64');
            fs.writeFileSync(targetPath, buffer);

            sendJson(res, 200, {
              ok: true,
              url: `/assets/uploads/${finalName}`,
              name: finalName,
              size: buffer.length,
            });
          } catch (err) {
            sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : 'Errore upload immagine' });
          }
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), castrosDevCmsPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-dom') || id.includes('/react/')) return 'react-vendor';
            if (id.includes('lucide-react')) return 'icons-vendor';
          }
          if (id.includes('siteContent.json')) return 'site-content';
          return undefined;
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
