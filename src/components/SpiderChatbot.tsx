import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  Instagram,
  MessageCircle,
  Minus,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  X,
  Youtube,
} from 'lucide-react';
import type { Product } from '../data/catalog';
import type { ChatbotYoutubeVideo } from '../data/siteContent';
import { useSiteContent } from '../context/SiteContentContext';
import { SpiderMascot } from './SpiderMascot';
import { generateChatbotReply } from '../utils/chatbotBrain';

type WidgetMode = 'hidden_init' | 'popup' | 'minimized' | 'open' | 'closed';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  youtubeVideos?: ChatbotYoutubeVideo[];
  matchedProducts?: Product[];
  suggestInstagram?: boolean;
  instagramReason?: string;
  suggestWhatsapp?: boolean;
  whatsappReason?: string;
  whatsappPrefill?: string;
  quickFollowUps?: string[];
  topic?: string;
  poweredBy?: 'gemini' | 'local';
  timestamp: string;
}

interface SpiderChatbotProps {
  onOpenProduct: (product: Product) => void;
}

const SESSION_STATE_KEY = 'castros_exotics_spider_bot_mode';
const CHAT_API_ENDPOINT = '/api/chat';
const MAX_CHAT_MESSAGE_LENGTH = 800;
const CHAT_REQUEST_TIMEOUT_MS = 45000;

const STARTER_PROMPTS = [
  'Cerco qualcosa di semplice per iniziare',
  'Stabulazione geco leopardino',
  'Come preparo un terrario bioattivo?',
  'Quanto costa la spedizione?',
];

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    if (!line.trim()) {
      return <div key={`br-${lineIdx}`} style={{ height: '6px' }} />;
    }

    // Parse **bold**, *italic* and `inline code` safely into React nodes
    const parts: React.ReactNode[] = [];
    const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let keyIdx = 0;

    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={`b-${lineIdx}-${keyIdx++}`} className="v2-bot-strong">
            {token.slice(2, -2)}
          </strong>,
        );
      } else if (token.startsWith('*') && token.endsWith('*')) {
        parts.push(
          <em key={`i-${lineIdx}-${keyIdx++}`} className="v2-bot-em">
            {token.slice(1, -1)}
          </em>,
        );
      } else if (token.startsWith('`') && token.endsWith('`')) {
        parts.push(
          <code
            key={`c-${lineIdx}-${keyIdx++}`}
            style={{
              fontFamily: 'var(--font-mono, monospace)',
              fontSize: '0.9em',
              background: 'rgba(255, 255, 255, 0.08)',
              padding: '1px 5px',
              borderRadius: '4px',
            }}
          >
            {token.slice(1, -1)}
          </code>,
        );
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }

    const isBullet = line.trim().startsWith('•') || line.trim().startsWith('- ') || /^\d+\.\s/.test(line.trim());
    return (
      <div key={`ln-${lineIdx}`} className={isBullet ? 'v2-bot-line bullet' : 'v2-bot-line'}>
        {parts}
      </div>
    );
  });
}

function buildWelcomeMessage(botName: string): ChatMessage {
  return {
    id: 'welcome-0',
    sender: 'bot',
    text: `Ciao! Sono **${botName}**, la mascotte di Castro's Exotics — nonché, a mio modesto parere, la mente dietro tutto questo.\n\nDimmi pure cosa stai cercando oggi: un nuovo esemplare, attrezzatura, spedizioni o un consiglio tecnico su qualsiasi animale.`,
    quickFollowUps: STARTER_PROMPTS,
    timestamp: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
  };
}

export const SpiderChatbot: React.FC<SpiderChatbotProps> = ({ onOpenProduct }) => {
  const { content } = useSiteContent();
  const cfg = content.chatbot;
  const botName = cfg?.name?.trim() || 'Araki';
  const botSubtitle = cfg?.subtitle?.trim() || 'Naturalista & Guida Animali';
  const igUrl = cfg?.instagramUrl || content.brand.socials.instagram;
  const igHandle = cfg?.instagramHandle || '@castro.exotics';

  const [mode, setMode] = useState<WidgetMode>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_STATE_KEY);
      if (saved === 'minimized') return 'minimized';
      if (saved === 'closed') {
        sessionStorage.removeItem(SESSION_STATE_KEY);
      }
    } catch {
      /* ignore */
    }
    return 'hidden_init';
  });

  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [geminiActive, setGeminiActive] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [buildWelcomeMessage(botName)]);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousInteractionIdRef = useRef<string>('');

  // Check whether live Gemini AI is configured on the backend (/api/chat)
  useEffect(() => {
    let active = true;
    const checkStatus = async () => {
      try {
        const res = await fetch(CHAT_API_ENDPOINT, { method: 'GET' });
        if (!res.ok) return;
        const data = await res.json();
        if (active && typeof data.configured === 'boolean') {
          setGeminiActive(data.configured);
        }
      } catch {
        // Offline / static preview — silently keep fallback available
      }
    };
    void checkStatus();
    const onAiUpdated = () => {
      previousInteractionIdRef.current = '';
      void checkStatus();
    };
    window.addEventListener('castros:araki-ai-updated', onAiUpdated);
    return () => {
      active = false;
      window.removeEventListener('castros:araki-ai-updated', onAiUpdated);
    };
  }, []);

  // Keep intro message synced live if owner renames the bot in Dev Studio
  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome-0'
          ? {
              ...m,
              text: buildWelcomeMessage(botName).text,
            }
          : m,
      ),
    );
  }, [botName]);

  // Show sleek greeting popup right after site opens (unless previously minimized or closed in this session)
  useEffect(() => {
    if (mode !== 'hidden_init') return;
    const t = window.setTimeout(() => {
      setMode('popup');
    }, 650);
    return () => window.clearTimeout(t);
  }, [mode]);

  // Listen for Dev Studio "Riapri Anteprima Pop-up" or Footer reopen triggers
  useEffect(() => {
    const onReopen = (ev: Event) => {
      const custom = ev as CustomEvent<{ mode?: WidgetMode }>;
      const target = custom.detail?.mode || 'popup';
      setMode(target);
      try {
        sessionStorage.removeItem(SESSION_STATE_KEY);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('castros:reopen-chatbot', onReopen);
    return () => window.removeEventListener('castros:reopen-chatbot', onReopen);
  }, []);

  // Auto-scroll chat feed when messages change
  useEffect(() => {
    if (mode === 'open' && feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, isTyping, mode]);

  useEffect(() => {
    if (mode === 'open') {
      window.setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [mode]);

  if (cfg && cfg.enabled === false) return null;
  if (mode === 'hidden_init') return null;

  const persistMode = (next: WidgetMode) => {
    const safeNext: WidgetMode = next === 'closed' ? 'minimized' : next;
    setMode(safeNext);
    try {
      if (safeNext === 'minimized') {
        sessionStorage.setItem(SESSION_STATE_KEY, safeNext);
      } else {
        sessionStorage.removeItem(SESSION_STATE_KEY);
      }
    } catch {
      /* ignore */
    }
  };

  const handleMinimize = () => persistMode('minimized');
  const handleCloseCompletely = () => persistMode('minimized');
  const handleOpenChat = () => persistMode('open');
  const handleResetChat = () => {
    previousInteractionIdRef.current = '';
    setMessages([buildWelcomeMessage(botName)]);
    setInput('');
  };

  const sendQuestion = async (rawText: string) => {
    if (isTyping) return;
    const trimmed = rawText.trim();
    if (!trimmed) {
      setInputError('Scrivi una domanda prima di inviare.');
      return;
    }
    if (trimmed.length > MAX_CHAT_MESSAGE_LENGTH) {
      setInputError(`Messaggio troppo lungo (massimo ${MAX_CHAT_MESSAGE_LENGTH} caratteri).`);
      return;
    }

    setInputError(null);
    const now = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: now,
    };

    if (mode !== 'open') setMode('open');

    const priorMessages = messages;
    const priorHistory = priorMessages.map((m) => ({
      sender: m.sender,
      text: m.text,
      topic: m.topic,
    }));

    // Track all YouTube video IDs already shown in this chat so Araki NEVER spams or repeats them!
    const shownVideoIds = Array.from(
      new Set(
        priorMessages.flatMap((m) => (m.youtubeVideos ? m.youtubeVideos.map((v) => v.id) : [])),
      ),
    );

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    let shouldUseLocalFallback = false;
    let networkErrorMessage: string | null = null;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), CHAT_REQUEST_TIMEOUT_MS);

    try {
      // 1. Call relative backend endpoint (/api/chat — Cloudflare Pages Function in prod, Vite proxy in local dev)
      const siteSnapshot = {
        botName,
        instagramHandle: igHandle,
        address: content.brand.address,
        shipping: content.brand.shipping,
        fairs: content.fairs,
        products: content.products.map((p) => ({
          id: p.id,
          name: p.name,
          scientificName: p.scientificName,
          price: p.price,
          macroCategory: p.macroCategory,
          category: p.category,
          categoryLabel: p.categoryLabel,
          isVertebrate: p.isVertebrate,
          status: p.status,
          inStock: p.status !== 'incoming',
          description: p.description,
          care: p.care,
        })),
        youtubeVideos: content.chatbot?.youtubeVideos ?? [],
      };

      const res = await fetch(CHAT_API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          history: priorHistory.slice(-12),
          previousInteractionId: previousInteractionIdRef.current,
          shownVideoIds,
          siteSnapshot,
        }),
      });

      let data: Record<string, any> | null = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (res.ok && data?.ok && data.reply?.text) {
        setGeminiActive(true);
        if (typeof data.interactionId === 'string' && data.interactionId) {
          previousInteractionIdRef.current = data.interactionId;
        }

        const allVideos = content.chatbot?.youtubeVideos ?? [];
        const recVideos = Array.isArray(data.reply.recommendedVideoIds)
          ? data.reply.recommendedVideoIds
              .map((id: string) => allVideos.find((v) => v.id === id))
              .filter((v: ChatbotYoutubeVideo | undefined): v is ChatbotYoutubeVideo => Boolean(v))
          : [];

        const recProducts = Array.isArray(data.reply.recommendedProductIds)
          ? data.reply.recommendedProductIds
              .map((id: string) => content.products.find((p) => p.id === id))
              .filter((p: Product | undefined): p is Product => Boolean(p))
          : [];

        const botMsg: ChatMessage = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: data.reply.text,
          youtubeVideos: recVideos.length > 0 ? recVideos : undefined,
          matchedProducts: recProducts.length > 0 ? recProducts : undefined,
          suggestInstagram: Boolean(data.reply.suggestInstagram),
          instagramReason: data.reply.instagramReason || undefined,
          quickFollowUps:
            Array.isArray(data.reply.quickFollowUps) && data.reply.quickFollowUps.length > 0
              ? data.reply.quickFollowUps
              : undefined,
          topic: data.reply.detectedTopic || undefined,
          poweredBy: 'gemini',
          timestamp: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMsg]);
        setIsTyping(false);
        return;
      }

      if (res.status === 400 && data?.error) {
        const botMsg: ChatMessage = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: String(data.error),
          poweredBy: 'local',
          timestamp: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMsg]);
        setIsTyping(false);
        return;
      }

      if (res.status === 429) {
        const botMsg: ChatMessage = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text:
            data?.error ||
            'Stai scrivendo velocissimo! Attendi qualche secondo prima di inviare un altro messaggio, oppure scrivici direttamente su WhatsApp.',
          suggestWhatsapp: true,
          whatsappReason: 'Supporto diretto senza attese',
          poweredBy: 'local',
          timestamp: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMsg]);
        setIsTyping(false);
        return;
      }

      if (data?.reason === 'not_configured') {
        shouldUseLocalFallback = true;
      } else {
        const statusCode = data?.geminiStatus || res.status;
        const exactDetail = data?.geminiError || data?.error || `HTTP ${statusCode}`;
        networkErrorMessage =
          `Ops! Il server AI ha risposto con un errore (**HTTP ${statusCode}**): \`${String(exactDetail).slice(0, 260)}\`\n\nRiprova tra qualche istante oppure contattaci direttamente su **WhatsApp** (${content.brand.whatsappNumber}) o **Instagram** (${igHandle}): Alessandro ti risponderà al volo!`;
      }
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      networkErrorMessage = isTimeout
        ? `Ops! La richiesta AI ha superato il timeout di 45 secondi senza risposta.\n\nRiprova tra qualche istante oppure contattaci direttamente su **WhatsApp** (${content.brand.whatsappNumber}) o **Instagram** (${igHandle}) per ricevere assistenza immediata!`
        : `Ops! Al momento non riesco a raggiungere il server (connessione assente o temporaneamente occupata).\n\nRiprova tra qualche istante oppure contattaci direttamente su **WhatsApp** (${content.brand.whatsappNumber}) o **Instagram** (${igHandle}) per ricevere assistenza immediata!`;
    } finally {
      window.clearTimeout(timeoutId);
    }

    if (networkErrorMessage) {
      const errMsg: ChatMessage = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        text: networkErrorMessage,
        suggestWhatsapp: true,
        whatsappReason: 'Risposta rapida diretta con Alessandro',
        whatsappPrefill: trimmed,
        suggestInstagram: true,
        instagramReason: 'Scrivici in DM su Instagram',
        poweredBy: 'local',
        timestamp: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errMsg]);
      setIsTyping(false);
      return;
    }

    if (shouldUseLocalFallback) {
      // Seamless Local Conversational Zoology Engine fallback when GEMINI_API_KEY is not configured yet
      window.setTimeout(() => {
        const reply = generateChatbotReply(trimmed, content, priorHistory, shownVideoIds);
        const botMsg: ChatMessage = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: reply.text,
          youtubeVideos: reply.youtubeVideos,
          matchedProducts: reply.matchedProducts,
          suggestInstagram: reply.suggestInstagram,
          instagramReason: reply.instagramReason,
          quickFollowUps: reply.quickFollowUps,
          topic: reply.detectedTopic,
          poweredBy: 'local',
          timestamp: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMsg]);
        setIsTyping(false);
      }, 220);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  // Dynamic welcome popup text with bot name synced
  const popupText =
    cfg?.welcomeMessage?.trim().replace(/\{name\}/g, botName) ||
    `Ciao! Sono ${botName}, la mascotte di Castro's Exotics — e la vera mente dietro il sito. Cerchi un esemplare, attrezzatura o un consiglio tecnico?`;

  // Dynamic mascot curiosity mood reacting live to chat activity below
  const mascotMood = isTyping ? 'reading' : input.trim().length > 0 ? 'curious' : 'idle';

  return (
    <>
      {/* STATE 1: Always-Accessible Side Spider Launcher (Minimized) */}
      {(mode === 'minimized' || mode === 'closed') && (
        <div className="v2-spider-edge-wrap" role="complementary" aria-label={`Assistente ${botName}`}>
          <button
            type="button"
            className="v2-spider-edge-tab"
            onClick={handleOpenChat}
            aria-label={`Apri chat con ${botName}`}
            title={`Chiedi a ${botName} — Guida animali & sito`}
          >
            <span className="v2-spider-edge-icon">
              <SpiderMascot size={48} mood="idle" round compact logoUrl={content.brand.logoImage} />
              <span className="v2-spider-online-dot" />
            </span>
            <span className="v2-spider-edge-label">
              <strong>{botName}</strong>
              <small>{geminiActive ? 'Gemini AI' : 'Chiedi aiuto'}</small>
            </span>
          </button>
        </div>
      )}

      {/* STATE 2: Greeting Popup Card on Site Open */}
      {mode === 'popup' && (
        <aside className="v2-spider-popup" role="dialog" aria-label={`Benvenuto da ${botName}`}>
          <div className="v2-spider-popup-head">
            <div className="v2-spider-identity">
              <div className="v2-spider-avatar-ring is-showcase">
                <SpiderMascot size={72} mood="idle" logoUrl={content.brand.logoImage} />
                <span className="v2-spider-online-dot" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="v2-spider-name-row">
                  <strong className="v2-spider-name">{botName}</strong>
                  <span className="v2-spider-badge">{geminiActive ? 'GEMINI AI' : 'ESPERTO'}</span>
                </div>
                <div className="v2-spider-sub">{botSubtitle}</div>
              </div>
            </div>

            <div className="v2-spider-win-controls">
              <button
                type="button"
                className="v2-spider-ctrl-btn"
                onClick={handleMinimize}
                aria-label="Minimizza a lato"
                title="Minimizza a lato"
              >
                <Minus size={14} />
              </button>
              <button
                type="button"
                className="v2-spider-ctrl-btn close"
                onClick={handleCloseCompletely}
                aria-label="Riduci a icona laterale"
                title="Riduci a icona laterale"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <p className="v2-spider-popup-msg">{popupText}</p>

          <div className="v2-spider-popup-chips">
            <button type="button" className="v2-spider-chip" onClick={() => void sendQuestion('Prima migale per iniziare?')}>
              Prima migale?
            </button>
            <button type="button" className="v2-spider-chip" onClick={() => void sendQuestion('Stabulazione geco leopardino')}>
              Geco leopardino
            </button>
            <button type="button" className="v2-spider-chip" onClick={() => void sendQuestion('Come funzionano le spedizioni?')}>
              Spedizioni &amp; LAG
            </button>
          </div>

          <button type="button" className="btn btn-primary btn-sm btn-full v2-btn-rounded" onClick={handleOpenChat}>
            <MessageCircle size={14} />
            Chiedi a {botName}
          </button>
        </aside>
      )}

      {/* STATE 3: Full Interactive Chat Window */}
      {mode === 'open' && (
        <section className="v2-spider-chat" role="dialog" aria-label={`Chat con ${botName}`}>
          <div className="v2-spider-chat-head">
            <div className="v2-spider-identity">
              <div className="v2-spider-avatar-ring is-showcase">
                <SpiderMascot size={72} mood={mascotMood} logoUrl={content.brand.logoImage} />
                <span className="v2-spider-online-dot" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="v2-spider-name-row">
                  <strong className="v2-spider-name">{botName}</strong>
                  <span className="v2-spider-badge">
                    <Sparkles size={9} /> {geminiActive ? 'GEMINI AI' : 'ZOOLOGO'}
                  </span>
                </div>
                <div className="v2-spider-sub">
                  {isTyping
                    ? `${botName} sta scrivendo...`
                    : input.trim().length > 0
                    ? `${botName} legge curioso...`
                    : botSubtitle}
                </div>
              </div>
            </div>

            <div className="v2-spider-win-controls">
              {messages.length > 1 && (
                <button
                  type="button"
                  className="v2-spider-ctrl-btn"
                  onClick={handleResetChat}
                  aria-label="Nuova conversazione"
                  title="Nuova conversazione"
                >
                  <RotateCcw size={13} />
                </button>
              )}
              <button
                type="button"
                className="v2-spider-ctrl-btn"
                onClick={handleMinimize}
                aria-label="Minimizza a lato"
                title="Minimizza a lato"
              >
                <Minus size={15} />
              </button>
              <button
                type="button"
                className="v2-spider-ctrl-btn close"
                onClick={handleCloseCompletely}
                aria-label="Riduci a icona laterale"
                title="Riduci a icona laterale"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="v2-spider-chat-feed" ref={feedRef}>
            {messages.map((msg) => (
              <div key={msg.id} className={`v2-spider-msg-row ${msg.sender}`}>
                {msg.sender === 'bot' && (
                  <div className="v2-spider-msg-avatar">
                    <SpiderMascot size={34} animate={false} round compact logoUrl={content.brand.logoImage} />
                  </div>
                )}

                <div className={`v2-spider-bubble ${msg.sender}`}>
                  <div className="v2-spider-bubble-text">{renderFormattedText(msg.text)}</div>

                  {/* Verified Dedicated YouTube Videos (strictly relevant & never repeated!) */}
                  {msg.youtubeVideos && msg.youtubeVideos.length > 0 && (
                    <div className="v2-spider-attachments">
                      {msg.youtubeVideos.map((vid) => (
                        <a
                          key={vid.id}
                          href={vid.url}
                          target="_blank"
                          rel="noreferrer"
                          className="v2-spider-yt-card"
                        >
                          <span className="v2-spider-yt-icon">
                            <Play size={13} fill="#ffffff" />
                          </span>
                          <span className="v2-spider-yt-body">
                            <span className="v2-spider-yt-eyebrow">
                              <Youtube size={11} /> VIDEO DEDICATO · {vid.duration}
                            </span>
                            <strong className="v2-spider-yt-title">{vid.title}</strong>
                          </span>
                          <ExternalLink size={13} className="v2-spider-yt-ext" />
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Quick-open Catalog Product Cards */}
                  {msg.matchedProducts && msg.matchedProducts.length > 0 && (
                    <div className="v2-spider-attachments">
                      {msg.matchedProducts.map((prod) => (
                        <button
                          key={prod.id}
                          type="button"
                          className="v2-spider-prod-card"
                          onClick={() => {
                            onOpenProduct(prod);
                            handleMinimize();
                          }}
                        >
                          <img
                            src={prod.image}
                            alt={prod.name}
                            width={44}
                            height={44}
                            loading="lazy"
                            decoding="async"
                            className="v2-spider-prod-thumb"
                          />
                          <span className="v2-spider-prod-meta">
                            <strong>{prod.name}</strong>
                            <small>
                              €{prod.price.toFixed(2).replace('.', ',')} · Apri scheda
                            </small>
                          </span>
                          <ArrowUpRight size={14} />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* WhatsApp Escalation Card for network/service errors or direct support */}
                  {msg.suggestWhatsapp && (
                    <a
                      href={`https://wa.me/${content.brand.whatsappDigits}?text=${encodeURIComponent(
                        msg.whatsappPrefill
                          ? `Ciao Alessandro! Avevo questa domanda sul sito: "${msg.whatsappPrefill}"`
                          : "Ciao Alessandro! Ti scrivo dal sito Castro's Exotics per un'informazione.",
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="v2-spider-wa-card"
                    >
                      <span className="v2-spider-wa-icon">
                        <MessageCircle size={15} />
                      </span>
                      <span className="v2-spider-ig-body">
                        <strong>Scrivi ad Alessandro su WhatsApp</strong>
                        <small>{content.brand.whatsappNumber} · {msg.whatsappReason || 'Assistenza diretta'}</small>
                      </span>
                      <ExternalLink size={13} />
                    </a>
                  )}

                  {/* Instagram Escalation Card strictly for direct personal requests */}
                  {msg.suggestInstagram && (
                    <a
                      href={igUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="v2-spider-ig-card"
                    >
                      <span className="v2-spider-ig-icon">
                        <Instagram size={15} />
                      </span>
                      <span className="v2-spider-ig-body">
                        <strong>Scrivi ad Alessandro su Instagram</strong>
                        <small>{igHandle} · {msg.instagramReason || 'Contatto diretto'}</small>
                      </span>
                      <ExternalLink size={13} />
                    </a>
                  )}

                  {/* Quick follow-up chips */}
                  {msg.quickFollowUps && msg.quickFollowUps.length > 0 && (
                    <div className="v2-spider-followups">
                      {msg.quickFollowUps.map((fq) => (
                        <button
                          key={fq}
                          type="button"
                          className="v2-spider-chip"
                          onClick={() => void sendQuestion(fq)}
                        >
                          {fq}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="v2-spider-time">{msg.timestamp}</div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="v2-spider-msg-row bot">
                <div className="v2-spider-msg-avatar">
                  <SpiderMascot size={34} mood="reading" round compact logoUrl={content.brand.logoImage} />
                </div>
                <div className="v2-spider-bubble bot typing">
                  <span className="v2-typing-dot" />
                  <span className="v2-typing-dot" />
                  <span className="v2-typing-dot" />
                </div>
              </div>
            )}
          </div>

          {(inputError || input.length >= MAX_CHAT_MESSAGE_LENGTH - 150) && (
            <div className={`v2-spider-input-meta ${inputError ? 'is-error' : ''}`} role={inputError ? 'alert' : 'status'}>
              <span>{inputError || 'Limite lunghezza messaggio'}</span>
              <span className="font-mono">
                {input.length}/{MAX_CHAT_MESSAGE_LENGTH}
              </span>
            </div>
          )}

          <form className="v2-spider-input-bar" onSubmit={handleFormSubmit} noValidate>
            <input
              ref={inputRef}
              type="text"
              className="v2-spider-input"
              maxLength={MAX_CHAT_MESSAGE_LENGTH + 50}
              placeholder={`Chiedi a ${botName} (es. prima migale, gechi, substrati, spedizioni)...`}
              value={input}
              onChange={(e) => {
                const next = e.target.value;
                setInput(next);
                if (next.trim().length > MAX_CHAT_MESSAGE_LENGTH) {
                  setInputError(`Messaggio troppo lungo (massimo ${MAX_CHAT_MESSAGE_LENGTH} caratteri).`);
                } else if (inputError) {
                  setInputError(null);
                }
              }}
              aria-label={`Scrivi una domanda a ${botName}`}
            />
            <button
              type="submit"
              className="v2-spider-send-btn"
              disabled={!input.trim() || input.trim().length > MAX_CHAT_MESSAGE_LENGTH || isTyping}
              aria-label="Invia messaggio"
            >
              <Send size={15} />
            </button>
          </form>
        </section>
      )}
    </>
  );
};
