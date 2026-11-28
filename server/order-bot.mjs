/**
 * Castro's Exotics — Integrated WhatsApp ("ORDINI" Group) & SMTP Email Order Bot Server
 *
 * Run with: npm run bot
 * Default port: http://localhost:3001
 *
 * Features:
 * - Connects to WhatsApp Multi-Device via QR scan (@whiskeysockets/baileys) — persisted in server/baileys_auth/
 * - Automatically detects, selects, or creates the private WhatsApp group "ORDINI"
 * - If run on a dedicated bot SIM, auto-adds ownerPhone (+39 388 998 6430) & promotes to Group Admin
 * - If run on your single WhatsApp number (+39 388 998 6430), binds directly to your "ORDINI" group
 *   (or optionally creates it with a temporary contact / falls back to self-chat until created)
 * - Dispatches crisp, structured order messages to WhatsApp + HTML/Text Emails via SMTP (Gmail App Password)
 * - Exposes a standalone setup UI at http://localhost:3001/ and JSON API at /api/orders/* & /api/order-bot/*
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import QRCode from 'qrcode';
import nodemailer from 'nodemailer';
import pino from 'pino';
import {
  buildOrderEmailSubject,
  formatOrderForEmailHtml,
  formatOrderForEmailText,
  formatOrderForWhatsApp,
  normalizePhoneDigits,
} from './order-formatter.mjs';
import {
  ALLOWED_GEMINI_MODELS,
  DEFAULT_GEMINI_MODEL,
  maskApiKey,
  resolveSafeModel,
  runArakiGeminiChat,
  testGeminiConnection,
} from './araki-ai.mjs';
import { createAdminCmsHandler } from './admin-cms.mjs';

if (process.argv.includes('--prod')) {
  process.env.SERVE_DIST = '1';
  if (!process.env.NODE_ENV) process.env.NODE_ENV = 'production';
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

// Load optional .env file from server/.env or project root .env (zero external dotenv needed)
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf-8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(PROJECT_ROOT, '.env'));
loadEnvFile(path.join(__dirname, '.env'));

const PORT = Number(process.env.ORDER_BOT_PORT || 3001);
const AUTH_DIR = path.join(__dirname, 'baileys_auth');
const CONFIG_FILE = path.join(__dirname, 'bot-config.json');
const ORDERS_LOG_FILE = path.join(__dirname, 'orders-log.json');

const DEFAULT_CONFIG = {
  ownerPhone: process.env.WA_OWNER_PHONE || '393889986430',
  groupName: process.env.WA_GROUP_NAME || 'ORDINI',
  groupJid: process.env.WA_GROUP_JID || '',
  groupSubject: '',
  fallbackToSelfChat: true,
  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: Number(process.env.SMTP_PORT || 465),
  smtpSecure: String(process.env.SMTP_SECURE || 'true') !== 'false',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  orderToEmail: process.env.ORDER_TO_EMAIL || 'castrosexotics@gmail.com',
  sendCustomerCopy: String(process.env.ORDER_SEND_CUSTOMER_COPY || 'false') === 'true',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: resolveSafeModel(process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL),
};

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const saved = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
      return { ...DEFAULT_CONFIG, ...saved };
    }
  } catch (err) {
    console.warn('[OrderBot] Impossibile leggere bot-config.json:', err.message);
  }
  return { ...DEFAULT_CONFIG };
}

function saveConfig(cfg) {
  fs.mkdirSync(__dirname, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2) + '\n', 'utf-8');
}

function loadOrdersLog() {
  try {
    if (fs.existsSync(ORDERS_LOG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ORDERS_LOG_FILE, 'utf-8'));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore corrupted log
  }
  return [];
}

function appendOrderLog(entry) {
  const list = loadOrdersLog();
  list.unshift(entry);
  fs.writeFileSync(ORDERS_LOG_FILE, JSON.stringify(list.slice(0, 100), null, 2) + '\n', 'utf-8');
}

let config = loadConfig();

const botState = {
  status: 'starting', // starting | qr_ready | connecting | connected | disconnected | error
  qrDataUrl: null,
  qrUpdatedAt: null,
  connectedNumber: null,
  connectedName: null,
  lastError: null,
  groups: [],
  groupNotice: null,
};

let sock = null;
let reconnectTimer = null;
let startingSocket = false;

function sanitizeConfigForClient(cfg) {
  return {
    ownerPhone: cfg.ownerPhone,
    groupName: cfg.groupName,
    groupJid: cfg.groupJid,
    groupSubject: cfg.groupSubject,
    fallbackToSelfChat: cfg.fallbackToSelfChat,
    smtpHost: cfg.smtpHost,
    smtpPort: cfg.smtpPort,
    smtpSecure: cfg.smtpSecure,
    smtpUser: cfg.smtpUser,
    smtpPassConfigured: Boolean(cfg.smtpPass && cfg.smtpPass.trim()),
    orderToEmail: cfg.orderToEmail,
    sendCustomerCopy: cfg.sendCustomerCopy,
    geminiConfigured: Boolean((cfg.geminiApiKey || process.env.GEMINI_API_KEY || '').trim()),
    geminiModel: resolveSafeModel(cfg.geminiModel),
  };
}

let arakiLastError = null;

function getEffectiveGeminiKey() {
  if (config.geminiApiKey && config.geminiApiKey.trim()) {
    return { key: config.geminiApiKey.trim(), source: 'dev-studio' };
  }
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return { key: process.env.GEMINI_API_KEY.trim(), source: 'env' };
  }
  return { key: '', source: 'none' };
}

function getOwnJid() {
  const raw = sock?.user?.id || '';
  if (!raw) return '';
  const digits = raw.split(':')[0].split('@')[0].replace(/\D+/g, '');
  return digits ? `${digits}@s.whatsapp.net` : '';
}

async function refreshGroupsAndBind() {
  if (!sock || botState.status !== 'connected') return [];
  try {
    const participating = await sock.groupFetchAllParticipating();
    const list = Object.values(participating).map((g) => ({
      jid: g.id,
      subject: g.subject || '(Senza nome)',
      size: Array.isArray(g.participants) ? g.participants.length : 0,
      creation: g.creation || 0,
    }));
    list.sort((a, b) => a.subject.localeCompare(b.subject, 'it'));
    botState.groups = list;

    const targetName = (config.groupName || 'ORDINI').trim().toLowerCase();
    const existingByJid = config.groupJid ? list.find((g) => g.jid === config.groupJid) : null;
    const existingByName = list.find((g) => g.subject.trim().toLowerCase() === targetName);

    if (existingByJid) {
      config.groupSubject = existingByJid.subject;
      saveConfig(config);
      botState.groupNotice = `Collegato al gruppo "${existingByJid.subject}" (${existingByJid.size} membri).`;
    } else if (existingByName) {
      config.groupJid = existingByName.jid;
      config.groupSubject = existingByName.subject;
      saveConfig(config);
      botState.groupNotice = `Gruppo "${existingByName.subject}" rilevato e collegato automaticamente!`;
      console.log(`[OrderBot] Gruppo "${existingByName.subject}" collegato automaticamente: ${existingByName.jid}`);
    } else {
      botState.groupNotice = `Gruppo "${config.groupName}" non ancora trovato su WhatsApp. Puoi crearlo qui sotto oppure crearlo dal telefono e premere "Rileva Gruppi".`;
    }
    return list;
  } catch (err) {
    botState.lastError = `Errore lettura gruppi: ${err.message}`;
    return botState.groups;
  }
}

async function ensureOrdiniGroup(extraParticipantPhone = '') {
  if (!sock || botState.status !== 'connected') {
    return {
      ok: false,
      error: 'Collega prima WhatsApp scansionando il QR code.',
    };
  }

  const targetName = (config.groupName || 'ORDINI').trim() || 'ORDINI';
  const groups = await refreshGroupsAndBind();
  const matched = groups.find((g) => g.subject.trim().toLowerCase() === targetName.toLowerCase());
  if (matched) {
    config.groupJid = matched.jid;
    config.groupSubject = matched.subject;
    saveConfig(config);
    botState.groupNotice = `Gruppo "${matched.subject}" trovato e collegato!`;
    return { ok: true, created: false, group: matched, message: botState.groupNotice };
  }

  const ownDigits = normalizePhoneDigits(botState.connectedNumber || '');
  const ownerDigits = normalizePhoneDigits(config.ownerPhone || '393889986430');
  const extraDigits = normalizePhoneDigits(extraParticipantPhone || '');

  const participantJids = [];
  if (ownerDigits && ownerDigits !== ownDigits) {
    participantJids.push(`${ownerDigits}@s.whatsapp.net`);
  }
  if (extraDigits && extraDigits !== ownDigits && !participantJids.includes(`${extraDigits}@s.whatsapp.net`)) {
    participantJids.push(`${extraDigits}@s.whatsapp.net`);
  }

  try {
    const created = await sock.groupCreate(targetName, participantJids);
    const newJid = created.id;

    // If running on a separate dedicated bot number, promote owner to Group Admin!
    if (ownerDigits && ownerDigits !== ownDigits) {
      try {
        await sock.groupParticipantsUpdate(newJid, [`${ownerDigits}@s.whatsapp.net`], 'promote');
      } catch (promoErr) {
        console.warn('[OrderBot] Avviso promozione admin:', promoErr.message);
      }
    }

    // Set clear group description
    try {
      await sock.groupUpdateDescription(
        newJid,
        "Gruppo privato automatico per gli ordini e prenotazioni di Castro's Exotics.",
      );
    } catch {
      // non-fatal
    }

    // Send welcome confirmation inside the newly created group
    try {
      await sock.sendMessage(newJid, {
        text: `✅ *Bot Ordini Castro's Exotics attivo!*\nQuesto gruppo privato (*${targetName}*) riceverà in automatico tutti gli ordini inviati dal sito web.`,
      });
    } catch {
      // non-fatal
    }

    config.groupJid = newJid;
    config.groupSubject = targetName;
    saveConfig(config);
    await refreshGroupsAndBind();

    return {
      ok: true,
      created: true,
      group: { jid: newJid, subject: targetName },
      message:
        ownerDigits && ownerDigits !== ownDigits
          ? `Gruppo "${targetName}" creato! Il tuo numero (+${ownerDigits}) è stato aggiunto e promosso Amministratore.`
          : `Gruppo privato "${targetName}" creato e collegato con successo!`,
    };
  } catch (err) {
    const hint =
      ownDigits === ownerDigits && participantJids.length === 0
        ? `WhatsApp richiede almeno 1 contatto temporaneo quando crei un gruppo dallo stesso numero (+${ownDigits}). Crea il gruppo "${targetName}" sul tuo telefono (oppure inserisci un numero temporaneo qui sotto, poi rimuovilo dal gruppo) e clicca "Rileva Gruppi". Nel frattempo gli ordini possono comunque arrivare nella tua chat personale WhatsApp.`
        : `Impossibile creare il gruppo "${targetName}": ${err.message}`;

    botState.groupNotice = hint;
    return {
      ok: false,
      needsManualOrParticipant: true,
      error: hint,
    };
  }
}

async function startWhatsAppSocket() {
  if (startingSocket) return;
  startingSocket = true;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  try {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    let version;
    try {
      const latest = await fetchLatestBaileysVersion();
      version = latest.version;
    } catch {
      version = undefined;
    }

    botState.status = 'connecting';
    botState.lastError = null;

    const logger = pino({ level: 'silent' });

    const nextSock = makeWASocket({
      ...(version ? { version } : {}),
      auth: state,
      logger,
      browser: Browsers.macOS("Castro's Exotics Ordini Bot"),
      syncFullHistory: false,
      markOnlineOnConnect: false,
    });

    sock = nextSock;

    nextSock.ev.on('creds.update', saveCreds);

    nextSock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          botState.qrDataUrl = await QRCode.toDataURL(qr, { width: 290, margin: 2 });
          botState.qrUpdatedAt = new Date().toISOString();
          botState.status = 'qr_ready';
          botState.lastError = null;
          console.log('\n[OrderBot] Scansiona il QR code su http://localhost:' + PORT + ' (o in Dev Studio → Bot Ordini) per collegare WhatsApp!\n');
        } catch (qrErr) {
          botState.lastError = `Errore generazione QR: ${qrErr.message}`;
        }
      }

      if (connection === 'open') {
        botState.status = 'connected';
        botState.qrDataUrl = null;
        botState.lastError = null;
        const rawId = nextSock.user?.id || '';
        botState.connectedNumber = rawId.split(':')[0].split('@')[0];
        botState.connectedName = nextSock.user?.name || "Castro's Exotics";
        console.log(`[OrderBot] WhatsApp connesso come +${botState.connectedNumber} (${botState.connectedName})`);
        await refreshGroupsAndBind();
      }

      if (connection === 'close') {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = statusCode === DisconnectReason.loggedOut;
        botState.status = 'disconnected';
        botState.qrDataUrl = null;

        if (loggedOut) {
          botState.connectedNumber = null;
          botState.connectedName = null;
          botState.lastError = 'Sessione WhatsApp scollegata dal telefono. Clicca "Rigenera QR" per ricollegare.';
          console.log('[OrderBot] Disconnesso (logged out).');
        } else {
          botState.lastError = `Connessione chiusa (codice ${statusCode || 'rete'}). Riconnessione automatica...`;
          reconnectTimer = setTimeout(() => {
            void startWhatsAppSocket();
          }, 4000);
        }
      }
    });
  } catch (err) {
    botState.status = 'error';
    botState.lastError = err.message || 'Errore avvio client WhatsApp';
    console.error('[OrderBot] Errore avvio Baileys:', err);
  } finally {
    startingSocket = false;
  }
}

async function logoutAndResetWhatsApp() {
  try {
    if (sock) {
      await sock.logout().catch(() => {});
      sock.end?.(undefined);
      sock = null;
    }
  } catch {
    // ignore
  }
  try {
    fs.rmSync(AUTH_DIR, { recursive: true, force: true });
  } catch {
    // ignore
  }
  botState.status = 'disconnected';
  botState.qrDataUrl = null;
  botState.connectedNumber = null;
  botState.connectedName = null;
  botState.groups = [];
  config.groupJid = '';
  config.groupSubject = '';
  saveConfig(config);
  await startWhatsAppSocket();
}

async function dispatchWhatsAppMessage(text) {
  if (!sock || botState.status !== 'connected') {
    return {
      requested: true,
      sent: false,
      mode: 'queued',
      detail: 'Bot WhatsApp non ancora collegato: scansiona il QR code in Dev Studio → Bot Ordini (o http://localhost:' + PORT + ').',
    };
  }

  // If no group JID saved yet, attempt one quick refresh in case user just created ORDINI on phone
  if (!config.groupJid) {
    await refreshGroupsAndBind();
  }

  if (config.groupJid) {
    try {
      await sock.sendMessage(config.groupJid, { text });
      return {
        requested: true,
        sent: true,
        mode: 'group',
        target: config.groupSubject || config.groupName || 'ORDINI',
        detail: `Messaggio inviato automaticamente dal Bot nel gruppo WhatsApp "${config.groupSubject || config.groupName || 'ORDINI'}".`,
      };
    } catch (err) {
      return {
        requested: true,
        sent: false,
        mode: 'error',
        detail: `Errore invio nel gruppo "${config.groupSubject || config.groupName}": ${err.message}`,
      };
    }
  }

  // Fallback to owner chat / self-chat so no order is ever lost before ORDINI group is created
  if (config.fallbackToSelfChat) {
    const ownerDigits = normalizePhoneDigits(config.ownerPhone || '');
    const targetJid = ownerDigits ? `${ownerDigits}@s.whatsapp.net` : getOwnJid();
    if (targetJid) {
      try {
        await sock.sendMessage(targetJid, { text });
        return {
          requested: true,
          sent: true,
          mode: 'self_chat',
          target: `+${ownerDigits || botState.connectedNumber}`,
          detail: `Gruppo "${config.groupName}" non ancora collegato: ordine inviato nella tua chat WhatsApp (+${ownerDigits || botState.connectedNumber}).`,
        };
      } catch (err) {
        return {
          requested: true,
          sent: false,
          mode: 'error',
          detail: `Errore invio su WhatsApp: ${err.message}`,
        };
      }
    }
  }

  return {
    requested: true,
    sent: false,
    mode: 'queued',
    detail: `Gruppo WhatsApp "${config.groupName}" non ancora collegato. Collegalo dal pannello Bot Ordini.`,
  };
}

async function dispatchEmailMessage(order, plainText, htmlBody) {
  const toEmail = config.orderToEmail || order.brandEmail || 'castrosexotics@gmail.com';

  if (!config.smtpUser || !config.smtpPass) {
    return {
      requested: true,
      sent: false,
      mode: 'fallback_manual',
      target: toEmail,
      detail: `SMTP non ancora configurato: usa il pulsante "Apri Email Precompilata" oppure configura Gmail App Password nel pannello Bot Ordini.`,
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: config.smtpHost || 'smtp.gmail.com',
      port: Number(config.smtpPort || 465),
      secure: Boolean(config.smtpSecure),
      auth: {
        user: config.smtpUser,
        pass: config.smtpPass,
      },
    });

    const subject = buildOrderEmailSubject(order);
    await transporter.sendMail({
      from: `"Castro's Exotics Ordini" <${config.smtpUser}>`,
      to: toEmail,
      replyTo: order.customer?.email || undefined,
      subject,
      text: plainText,
      html: htmlBody,
    });

    // Optional confirmation copy to customer
    if (config.sendCustomerCopy && order.customer?.email) {
      await transporter
        .sendMail({
          from: `"Castro's Exotics" <${config.smtpUser}>`,
          to: order.customer.email,
          replyTo: toEmail,
          subject: `Conferma Ricezione Ordine ${order.code} — Castro's Exotics`,
          text: plainText,
          html: htmlBody,
        })
        .catch(() => {});
    }

    return {
      requested: true,
      sent: true,
      mode: 'smtp',
      target: toEmail,
      detail: `Email HTML ordinata inviata automaticamente a ${toEmail}.`,
    };
  } catch (err) {
    return {
      requested: true,
      sent: false,
      mode: 'error',
      target: toEmail,
      detail: `Errore invio SMTP (${err.message}). Puoi comunque usare il pulsante "Apri Email Precompilata".`,
    };
  }
}

// HTTP utilities
function readJsonBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Richiesta troppo grande'));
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

const IS_PRODUCTION = process.env.NODE_ENV === 'production' || process.env.SERVE_DIST === '1';
const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGIN || (IS_PRODUCTION ? '' : 'http://localhost:5174,http://127.0.0.1:5174')
)
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

function resolveAllowedOrigin(req) {
  const origin = typeof req?.headers?.origin === 'string' ? req.headers.origin.trim().replace(/\/+$/, '') : '';
  if (!origin) return ALLOWED_ORIGINS[0] || '';
  if (ALLOWED_ORIGINS.includes(origin)) return origin;
  return '';
}

function applySecurityAndCorsHeaders(req, res) {
  const allowedOrigin = resolveAllowedOrigin(req);
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Enforce-Auth');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

// Per-IP sliding-window rate limiter for Araki chatbot (max 18 requests / minute)
const CHAT_RATE_LIMIT_MAX = 18;
const CHAT_RATE_LIMIT_WINDOW_MS = 60 * 1000;
const chatRateBuckets = new Map();

function getClientIp(req) {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return cfIp.trim();
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function checkChatRateLimit(req) {
  const now = Date.now();
  const ip = getClientIp(req);
  const cutoff = now - CHAT_RATE_LIMIT_WINDOW_MS;
  const timestamps = (chatRateBuckets.get(ip) || []).filter((ts) => ts > cutoff);
  if (timestamps.length >= CHAT_RATE_LIMIT_MAX) {
    const retryAfterSec = Math.max(1, Math.ceil((timestamps[0] + CHAT_RATE_LIMIT_WINDOW_MS - now) / 1000));
    chatRateBuckets.set(ip, timestamps);
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  chatRateBuckets.set(ip, timestamps);
  if (chatRateBuckets.size > 500) {
    for (const [k, v] of chatRateBuckets.entries()) {
      if (v.every((ts) => ts <= cutoff)) chatRateBuckets.delete(k);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

function sanitizeChatMessage(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

function sendJson(res, status, payload, req = null) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req) applySecurityAndCorsHeaders(req, res);
  res.end(JSON.stringify(payload));
}

function renderDashboardHtml() {
  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Castro's Exotics — Bot Ordini WhatsApp &amp; Email</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #07070b; color: #f4f4f6; padding: 24px 16px 48px; }
    .wrap { max-width: 820px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
    .card { background: #101017; border: 1px solid rgba(255,255,255,0.1); border-radius: 14px; padding: 20px; }
    h1 { margin: 0; font-size: 1.4rem; }
    h2 { margin: 0 0 10px; font-size: 1.05rem; }
    .muted { color: #9ca3af; font-size: 0.86rem; line-height: 1.5; }
    .pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px; border-radius: 999px; font-size: 0.75rem; font-weight: 700; }
    .ok { background: rgba(16,185,129,0.15); border: 1px solid rgba(16,185,129,0.45); color: #6ee7b7; }
    .warn { background: rgba(245,163,0,0.15); border: 1px solid rgba(245,163,0,0.45); color: #fcd34d; }
    .err { background: rgba(217,4,4,0.18); border: 1px solid rgba(255,64,64,0.5); color: #fecaca; }
    .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    input, select { background: #07070b; color: #fff; border: 1px solid rgba(255,255,255,0.15); border-radius: 9px; padding: 9px 12px; font-size: 0.88rem; }
    button { background: #d90404; color: #fff; border: 0; border-radius: 9px; padding: 9px 15px; font-weight: 700; font-size: 0.84rem; cursor: pointer; }
    button.sec { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16); }
    button:hover { opacity: 0.92; }
    .qr-box { background: #fff; padding: 10px; border-radius: 12px; display: inline-block; margin-top: 10px; }
    pre { background: #07070b; border: 1px solid rgba(255,255,255,0.08); padding: 12px; border-radius: 10px; white-space: pre-wrap; font-size: 0.78rem; color: #d1d5db; max-height: 220px; overflow: auto; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="row" style="justify-content:space-between;">
        <div>
          <div style="font-size:0.7rem;letter-spacing:0.12em;color:#f87171;font-weight:700;">CASTRO'S EXOTICS • SERVER ORDINI</div>
          <h1>Bot WhatsApp (Gruppo ORDINI) &amp; Email SMTP</h1>
        </div>
        <span id="statusPill" class="pill warn">Avvio...</span>
      </div>
      <p class="muted" id="statusDetail" style="margin:10px 0 0;"></p>
      <div id="qrArea"></div>
      <div class="row" style="margin-top:14px;">
        <button class="sec" onclick="refreshAll()">Aggiorna Stato</button>
        <button class="sec" onclick="apiPost('/api/order-bot/reconnect')">Riconnetti / Genera QR</button>
        <button class="sec" onclick="apiPost('/api/order-bot/logout')">Scollega Sessione</button>
        <button onclick="sendTest()">Invia Ordine di Prova</button>
      </div>
      <div id="feedback" style="margin-top:12px;"></div>
    </div>

    <div class="card">
      <h2>Gruppo WhatsApp "ORDINI"</h2>
      <p class="muted" id="groupNotice">Collega prima WhatsApp per rilevare o creare il gruppo ORDINI.</p>
      <div class="row" style="margin-top:10px;">
        <select id="groupSelect" style="flex:1;min-width:220px;"></select>
        <button class="sec" onclick="selectGroup()">Salva Gruppo Scelto</button>
      </div>
      <div class="row" style="margin-top:10px;">
        <input id="tempParticipant" placeholder="Opzionale: numero temporaneo per creare ORDINI (es. +39 333...)" style="flex:1;min-width:240px;" />
        <button onclick="ensureGroup()">Rileva / Crea Gruppo ORDINI</button>
      </div>
    </div>

    <div class="card">
      <h2>Ultimi Ordini Ricevuti dal Sito</h2>
      <div id="ordersBox" class="muted">Nessun ordine ancora registrato.</div>
    </div>
  </div>
  <script>
    async function apiPost(url, body = {}) {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      document.getElementById('feedback').innerHTML = '<div class="pill ' + (data.ok === false ? 'err' : 'ok') + '">' + (data.message || data.error || 'Operazione eseguita') + '</div>';
      setTimeout(refreshAll, 500);
      return data;
    }
    async function ensureGroup() {
      const p = document.getElementById('tempParticipant').value.trim();
      await apiPost('/api/order-bot/group/ensure', { participantPhone: p });
    }
    async function selectGroup() {
      const jid = document.getElementById('groupSelect').value;
      await apiPost('/api/order-bot/group/select', { groupJid: jid });
    }
    async function sendTest() {
      const data = await apiPost('/api/order-bot/test', { sendWhatsApp: true, sendEmail: true });
      if (data.whatsapp || data.email) {
        document.getElementById('feedback').innerHTML =
          '<div class="pill ' + (data.whatsapp?.sent ? 'ok' : 'warn') + '">WA: ' + (data.whatsapp?.detail || '') + '</div> ' +
          '<div class="pill ' + (data.email?.sent ? 'ok' : 'warn') + '" style="margin-top:6px;">Email: ' + (data.email?.detail || '') + '</div>';
      }
    }
    async function refreshAll() {
      const res = await fetch('/api/order-bot/status');
      const d = await res.json();
      const pill = document.getElementById('statusPill');
      const detail = document.getElementById('statusDetail');
      if (d.status === 'connected') {
        pill.className = 'pill ok';
        pill.textContent = 'Connesso +' + (d.connectedNumber || '');
        detail.textContent = 'Bot connesso a WhatsApp. Gruppo attivo: ' + (d.config.groupSubject || d.config.groupJid || 'Nessuno (fallback chat personale)');
      } else if (d.status === 'qr_ready') {
        pill.className = 'pill warn';
        pill.textContent = 'Scansiona QR';
        detail.textContent = 'Apri WhatsApp sul telefono → Dispositivi collegati → Collega un dispositivo e inquadra il QR qui sotto.';
      } else {
        pill.className = 'pill warn';
        pill.textContent = d.status;
        detail.textContent = d.lastError || 'Connessione in corso...';
      }
      document.getElementById('qrArea').innerHTML = d.qrDataUrl ? '<div class="qr-box"><img src="' + d.qrDataUrl + '" width="240" height="240" alt="QR WhatsApp" /></div>' : '';
      document.getElementById('groupNotice').textContent = d.groupNotice || '';
      const sel = document.getElementById('groupSelect');
      sel.innerHTML = '<option value="">-- Seleziona un gruppo WhatsApp (' + (d.groups?.length || 0) + ') --</option>' +
        (d.groups || []).map(g => '<option value="' + g.jid + '"' + (g.jid === d.config.groupJid ? ' selected' : '') + '>' + g.subject + ' (' + g.size + ' membri)</option>').join('');
      const ordersRes = await fetch('/api/order-bot/orders');
      const ordersJson = await ordersRes.json();
      const box = document.getElementById('ordersBox');
      if (!ordersJson.orders?.length) {
        box.textContent = 'Nessun ordine ancora registrato dal sito.';
      } else {
        box.innerHTML = ordersJson.orders.slice(0, 8).map(o =>
          '<div style="margin-bottom:12px;"><div style="font-weight:700;color:#fff;">' + o.orderCode + ' — ' + (o.customerName || '') + ' (' + (o.deliveryLabel || '') + ')</div><pre>' + (o.formattedWhatsApp || '') + '</pre></div>'
        ).join('');
      }
    }
    refreshAll();
    setInterval(refreshAll, 5000);
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  const url = (req.url || '/').split('?')[0];
  applySecurityAndCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    const reqOrigin = typeof req.headers.origin === 'string' ? req.headers.origin.trim().replace(/\/+$/, '') : '';
    if (reqOrigin && !resolveAllowedOrigin(req)) {
      res.statusCode = 403;
      res.end();
      return;
    }
    res.statusCode = 204;
    res.end();
    return;
  }

  // Handle Owner Admin Auth & Production CMS endpoints (/api/admin/*, /api/cms/*)
  if (url.startsWith('/api/admin/') || url.startsWith('/api/cms/')) {
    const handled = await adminCms.handleRequest(req, res, url);
    if (handled) return;
  }

  const isProdStaticMode = process.env.NODE_ENV === 'production' || process.env.SERVE_DIST === '1';

  if ((url === '/bot-panel' || (!isProdStaticMode && url === '/')) && req.method === 'GET') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(renderDashboardHtml());
    return;
  }

  if (url === '/api/order-bot/status' && req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      port: PORT,
      status: botState.status,
      qrDataUrl: botState.qrDataUrl,
      qrUpdatedAt: botState.qrUpdatedAt,
      connectedNumber: botState.connectedNumber,
      connectedName: botState.connectedName,
      lastError: botState.lastError,
      groups: botState.groups,
      groupNotice: botState.groupNotice,
      config: sanitizeConfigForClient(config),
    });
    return;
  }

  if (url === '/api/order-bot/orders' && req.method === 'GET') {
    sendJson(res, 200, { ok: true, orders: loadOrdersLog() });
    return;
  }

  if (url === '/api/order-bot/groups/refresh' && req.method === 'POST') {
    const groups = await refreshGroupsAndBind();
    sendJson(res, 200, {
      ok: true,
      groups,
      groupNotice: botState.groupNotice,
      config: sanitizeConfigForClient(config),
    });
    return;
  }

  if (url === '/api/order-bot/group/ensure' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const result = await ensureOrdiniGroup(body?.participantPhone || '');
      sendJson(res, result.ok ? 200 : 400, {
        ...result,
        groups: botState.groups,
        config: sanitizeConfigForClient(config),
      });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message });
    }
    return;
  }

  if (url === '/api/order-bot/group/select' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const jid = String(body?.groupJid || '').trim();
      const found = botState.groups.find((g) => g.jid === jid);
      config.groupJid = jid;
      config.groupSubject = found ? found.subject : jid ? config.groupName : '';
      saveConfig(config);
      botState.groupNotice = found
        ? `Gruppo selezionato: "${found.subject}".`
        : jid
        ? `ID gruppo salvato (${jid}).`
        : 'Nessun gruppo fisso selezionato (verrà usato il fallback).';
      sendJson(res, 200, {
        ok: true,
        message: botState.groupNotice,
        config: sanitizeConfigForClient(config),
      });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (url === '/api/order-bot/config' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      if (typeof body.ownerPhone === 'string') config.ownerPhone = normalizePhoneDigits(body.ownerPhone) || config.ownerPhone;
      if (typeof body.groupName === 'string' && body.groupName.trim()) config.groupName = body.groupName.trim();
      if (typeof body.fallbackToSelfChat === 'boolean') config.fallbackToSelfChat = body.fallbackToSelfChat;
      if (typeof body.smtpHost === 'string' && body.smtpHost.trim()) config.smtpHost = body.smtpHost.trim();
      if (body.smtpPort !== undefined && Number(body.smtpPort) > 0) config.smtpPort = Number(body.smtpPort);
      if (typeof body.smtpSecure === 'boolean') config.smtpSecure = body.smtpSecure;
      if (typeof body.smtpUser === 'string') config.smtpUser = body.smtpUser.trim();
      if (typeof body.smtpPass === 'string' && body.smtpPass.trim()) config.smtpPass = body.smtpPass.trim();
      if (typeof body.orderToEmail === 'string' && body.orderToEmail.trim()) config.orderToEmail = body.orderToEmail.trim();
      if (typeof body.sendCustomerCopy === 'boolean') config.sendCustomerCopy = body.sendCustomerCopy;
      saveConfig(config);
      sendJson(res, 200, {
        ok: true,
        message: 'Configurazione Bot & Email salvata!',
        config: sanitizeConfigForClient(config),
      });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (url === '/api/order-bot/reconnect' && req.method === 'POST') {
    await startWhatsAppSocket();
    sendJson(res, 200, { ok: true, message: 'Riconnessione WhatsApp avviata.' });
    return;
  }

  if (url === '/api/order-bot/logout' && req.method === 'POST') {
    await logoutAndResetWhatsApp();
    sendJson(res, 200, { ok: true, message: 'Sessione WhatsApp scollegata. Nuovo QR in generazione.' });
    return;
  }

  if (url === '/api/order-bot/test' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const sampleOrder = {
        code: `CE-TEST-${Math.floor(1000 + Math.random() * 9000)}`,
        createdAt: new Date().toISOString(),
        brandName: "Castro's Exotics",
        brandEmail: config.orderToEmail || 'castrosexotics@gmail.com',
        brandWhatsappNumber: '+39 388 998 6430',
        brandWhatsappDigits: '393889986430',
        customer: {
          firstName: 'Luca',
          lastName: 'Rossi',
          fullName: 'Luca Rossi (Ordine di Prova)',
          email: 'cliente.test@example.it',
          phone: '+39 333 123 4567',
        },
        delivery: {
          method: 'shipping',
          methodLabel: 'Corriere Termico 24/48h',
          shipping: {
            street: 'Via Emilia Centro 42',
            postalCode: '41121',
            city: 'Modena',
            province: 'MO',
            country: 'Italia',
          },
          nextDepartureLabel: 'Lunedì — Corriere Termico 24/48h',
        },
        items: [
          {
            productId: 'test-1',
            name: 'Grammostola pulchripes 3fh',
            scientificName: 'Grammostola pulchripes',
            quantity: 1,
            unitPrice: 20,
            lineTotal: 20,
          },
          {
            productId: 'test-2',
            name: 'Substrato Professionale per Aracnidi',
            variantLabel: '1 kg',
            quantity: 2,
            unitPrice: 8,
            lineTotal: 16,
          },
        ],
        totals: {
          subtotal: 36,
          shippingCost: 15,
          total: 51,
        },
        notes: 'Messaggio di prova automatico dal Bot Ordini Castro\'s Exotics.',
        channels: {
          whatsapp: body?.sendWhatsApp !== false,
          email: body?.sendEmail !== false,
        },
      };

      const waText = formatOrderForWhatsApp(sampleOrder);
      const emailText = formatOrderForEmailText(sampleOrder);
      const emailHtml = formatOrderForEmailHtml(sampleOrder);

      const whatsapp = sampleOrder.channels.whatsapp
        ? await dispatchWhatsAppMessage(waText)
        : { requested: false, sent: false, mode: 'skipped', detail: 'Non richiesto.' };
      const email = sampleOrder.channels.email
        ? await dispatchEmailMessage(sampleOrder, emailText, emailHtml)
        : { requested: false, sent: false, mode: 'skipped', detail: 'Non richiesta.' };

      sendJson(res, 200, {
        ok: true,
        orderCode: sampleOrder.code,
        message: 'Test inviato!',
        whatsapp,
        email,
        formattedWhatsApp: waText,
        formattedEmailText: emailText,
      });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message });
    }
    return;
  }

  if (url === '/api/orders/dispatch' && req.method === 'POST') {
    try {
      const order = await readJsonBody(req);
      if (!order || !order.code || !order.customer || !Array.isArray(order.items)) {
        sendJson(res, 400, { ok: false, error: 'Dati ordine incompleti.' });
        return;
      }

      const wantWa = Boolean(order.channels?.whatsapp);
      const wantEmail = Boolean(order.channels?.email);

      const formattedWhatsApp = formatOrderForWhatsApp(order);
      const formattedEmailText = formatOrderForEmailText(order);
      const formattedEmailHtml = formatOrderForEmailHtml(order);

      const whatsapp = wantWa
        ? await dispatchWhatsAppMessage(formattedWhatsApp)
        : { requested: false, sent: false, mode: 'skipped', detail: 'Canale WhatsApp non selezionato dal cliente.' };

      const email = wantEmail
        ? await dispatchEmailMessage(order, formattedEmailText, formattedEmailHtml)
        : { requested: false, sent: false, mode: 'skipped', detail: 'Canale Email non selezionato dal cliente.' };

      appendOrderLog({
        orderCode: order.code,
        receivedAt: new Date().toISOString(),
        customerName: order.customer.fullName,
        customerPhone: order.customer.phone,
        customerEmail: order.customer.email,
        deliveryLabel:
          order.delivery?.method === 'fair'
            ? `Ritiro Fiera/Sede (${order.delivery.fairChoice || 'Sede'})`
            : `Corriere 24/48h (${order.delivery?.shipping?.city || 'Italia'})`,
        total: order.totals?.total,
        whatsapp,
        email,
        formattedWhatsApp,
      });

      sendJson(res, 200, {
        ok: true,
        orderCode: order.code,
        savedOnServer: true,
        whatsapp,
        email,
        formattedWhatsApp,
        formattedEmailText,
      });
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        error: err instanceof Error ? err.message : 'Errore gestione ordine',
      });
    }
    return;
  }

  /* ======================== ARAKI GEMINI AI ENDPOINTS ======================== */
  if ((url === '/api/araki/status' || url === '/api/chat') && req.method === 'GET') {
    const { key, source } = getEffectiveGeminiKey();
    sendJson(res, 200, {
      ok: true,
      configured: Boolean(key),
      keySource: source,
      maskedKey: maskApiKey(key),
      model: resolveSafeModel(config.geminiModel),
      models: ALLOWED_GEMINI_MODELS,
      lastError: arakiLastError,
    });
    return;
  }

  if (url === '/api/araki/config' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      if (body.clearKey === true) {
        config.geminiApiKey = '';
        arakiLastError = null;
      } else if (typeof body.geminiApiKey === 'string' && body.geminiApiKey.trim()) {
        config.geminiApiKey = body.geminiApiKey.trim();
        arakiLastError = null;
      }
      if (typeof body.geminiModel === 'string' && body.geminiModel.trim()) {
        config.geminiModel = resolveSafeModel(body.geminiModel);
      }
      saveConfig(config);
      const { key, source } = getEffectiveGeminiKey();
      sendJson(res, 200, {
        ok: true,
        message: key
          ? `Cervello Gemini AI salvato (${resolveSafeModel(config.geminiModel)})!`
          : 'Chiave Gemini rimossa (Araki usa il motore locale).',
        configured: Boolean(key),
        keySource: source,
        maskedKey: maskApiKey(key),
        model: resolveSafeModel(config.geminiModel),
        models: ALLOWED_GEMINI_MODELS,
      });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Errore salvataggio Gemini' });
    }
    return;
  }

  if (url === '/api/araki/test' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const { key: savedKey } = getEffectiveGeminiKey();
      const testKey = typeof body.geminiApiKey === 'string' && body.geminiApiKey.trim() ? body.geminiApiKey.trim() : savedKey;
      const testModel = resolveSafeModel(body.geminiModel || config.geminiModel);
      const result = await testGeminiConnection(testKey, testModel);
      arakiLastError = null;
      sendJson(res, 200, result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Errore connessione Gemini';
      arakiLastError = msg;
      sendJson(res, 502, { ok: false, error: msg });
    }
    return;
  }

  if ((url === '/api/araki/chat' || url === '/api/chat') && req.method === 'POST') {
    try {
      const rate = checkChatRateLimit(req);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        sendJson(res, 429, {
          ok: false,
          reason: 'rate_limited',
          retryAfterSec: rate.retryAfterSec,
          error: `Troppe richieste in poco tempo. Attendi ${rate.retryAfterSec} secondi prima di scrivere di nuovo ad Araki.`,
        });
        return;
      }

      const body = await readJsonBody(req);
      const message = sanitizeChatMessage(body?.message);
      if (!message) {
        sendJson(res, 400, { ok: false, reason: 'empty_message', error: 'Scrivi un messaggio prima di inviare.' });
        return;
      }
      if (message.length > 1000) {
        sendJson(res, 400, {
          ok: false,
          reason: 'message_too_long',
          error: 'Messaggio troppo lungo (massimo 1000 caratteri). Prova a sintetizzare la domanda.',
        });
        return;
      }
      const { key } = getEffectiveGeminiKey();
      if (!key) {
        sendJson(res, 200, {
          ok: false,
          reason: 'not_configured',
          error: 'Chiave Gemini non ancora configurata.',
        });
        return;
      }
      const result = await runArakiGeminiChat({
        apiKey: key,
        model: config.geminiModel,
        message,
        history: Array.isArray(body.history) ? body.history : [],
        previousInteractionId: typeof body.previousInteractionId === 'string' ? body.previousInteractionId : '',
        shownVideoIds: Array.isArray(body.shownVideoIds) ? body.shownVideoIds : [],
        siteSnapshot: body.siteSnapshot && typeof body.siteSnapshot === 'object' ? body.siteSnapshot : {},
      });
      arakiLastError = null;
      sendJson(res, 200, result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Errore Gemini API';
      arakiLastError = msg;
      console.warn('[ArakiAI] Errore Gemini API:', msg);
      sendJson(res, 200, {
        ok: false,
        reason: 'gemini_error',
        error: msg,
      });
    }
    return;
  }

  // In production static mode (--prod), serve dist/ storefront & dynamically uploaded assets
  const staticHandled = await adminCms.handleRequest(req, res, url);
  if (staticHandled) return;

  sendJson(res, 404, { ok: false, error: 'Endpoint non trovato' });
});

const adminCms = createAdminCmsHandler({
  projectRoot: PROJECT_ROOT,
  serverDir: __dirname,
  getConfig: () => config,
  saveConfig,
  readJsonBody,
  sendJson,
});

server.listen(PORT, () => {
  const isProdMode = process.env.NODE_ENV === 'production' || process.env.SERVE_DIST === '1';
  console.log(`\n🦎 Castro's Exotics Server attivo su http://localhost:${PORT} ${isProdMode ? '(PRODUZIONE · Sito + Admin CMS + Bot)' : '(Bot Ordini + Araki AI + Admin CMS)'}`);
  if (isProdMode) {
    console.log(`   • Storefront pubblico: http://localhost:${PORT}/`);
    console.log(`   • Accesso riservato Owner Studio: http://localhost:${PORT}/#/admin`);
  } else {
    console.log(`   • Pannello configurazione QR & Gruppo ORDINI: http://localhost:${PORT}/`);
  }
  console.log(`   • Endpoint checkout sito: http://localhost:${PORT}/api/orders/dispatch`);
  console.log(`   • Endpoint Araki Gemini AI: http://localhost:${PORT}/api/araki/chat`);
  console.log(`   • Endpoint Owner CMS: http://localhost:${PORT}/api/cms/content\n`);
  void startWhatsAppSocket();
});
