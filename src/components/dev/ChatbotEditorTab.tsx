import React, { useEffect, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  ExternalLink,
  Eye,
  Instagram,
  KeyRound,
  Plus,
  Sparkles,
  Trash2,
  Youtube,
  Zap,
} from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import type { ChatbotConfig, ChatbotYoutubeVideo } from '../../data/siteContent';
import { SpiderMascot } from '../SpiderMascot';

interface GeminiModelOption {
  id: string;
  label: string;
}

interface ArakiAiStatus {
  configured: boolean;
  keySource: string;
  maskedKey: string;
  model: string;
  models: GeminiModelOption[];
  lastError: string | null;
}

const DEFAULT_MODELS: GeminiModelOption[] = [
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Consigliato · Personalità & Intelligenza)' },
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Veloce & Bilanciato)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Ultra-rapido · temp 0.6)' },
  { id: 'gemini-4-argon', label: 'Gemini 4 Argon (Ragionamento scientifico avanzato)' },
];

export const ChatbotEditorTab: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const { content, updateContent } = useSiteContent();
  const cfg: ChatbotConfig = content.chatbot;

  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newDuration, setNewDuration] = useState('');
  const [newKeywords, setNewKeywords] = useState('');

  // Gemini AI Brain state (stored safely server-side on localhost:3001)
  const [aiStatus, setAiStatus] = useState<ArakiAiStatus | null>(null);
  const [serverOnline, setServerOnline] = useState<boolean>(true);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [selectedModel, setSelectedModel] = useState('gemini-4-neon');
  const [savingAi, setSavingAi] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [testSample, setTestSample] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const loadAiStatus = async () => {
    try {
      const res = await fetch('/api/araki/status');
      if (!res.ok) throw new Error('Server offline');
      const data = await res.json();
      setServerOnline(true);
      setAiStatus(data);
      if (data.model) setSelectedModel(data.model);
    } catch {
      setServerOnline(false);
    }
  };

  useEffect(() => {
    void loadAiStatus();
  }, []);

  const updateChatbot = (patch: Partial<ChatbotConfig>) => {
    updateContent((prev) => ({
      ...prev,
      chatbot: {
        ...prev.chatbot,
        ...patch,
      },
    }));
  };

  const handleSaveGeminiConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAi(true);
    setAiError(null);
    setTestSample(null);
    try {
      const res = await fetch('/api/araki/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          geminiApiKey: apiKeyInput.trim() || undefined,
          geminiModel: selectedModel,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Errore salvataggio');
      setAiStatus(data);
      setApiKeyInput('');
      window.dispatchEvent(new CustomEvent('castros:araki-ai-updated'));
      onToast(data.message || 'Cervello Gemini AI salvato!');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Server bot non raggiungibile (avvia npm run bot)');
    } finally {
      setSavingAi(false);
    }
  };

  const handleClearGeminiKey = async () => {
    setSavingAi(true);
    setAiError(null);
    setTestSample(null);
    try {
      const res = await fetch('/api/araki/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clearKey: true }),
      });
      const data = await res.json();
      if (data.ok) {
        setAiStatus(data);
        window.dispatchEvent(new CustomEvent('castros:araki-ai-updated'));
        onToast('Chiave Gemini rimossa.');
      }
    } catch {
      setAiError('Impossibile contattare il server locale.');
    } finally {
      setSavingAi(false);
    }
  };

  const handleTestGemini = async () => {
    setTestingAi(true);
    setAiError(null);
    setTestSample(null);
    try {
      const res = await fetch('/api/araki/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          geminiApiKey: apiKeyInput.trim() || undefined,
          geminiModel: selectedModel,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Test fallito');
      setTestSample(`✓ ${data.model}: "${data.sample}"`);
      onToast('Connessione a Gemini AI verificata!');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Test fallito');
    } finally {
      setTestingAi(false);
    }
  };

  const handleAddVideo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) return;
    const video: ChatbotYoutubeVideo = {
      id: `yt-${Date.now().toString(36)}`,
      title: newTitle.trim(),
      url: newUrl.trim(),
      duration: newDuration.trim() || 'Video',
      isShort: newUrl.includes('/shorts/'),
      keywords: newKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
    };
    updateChatbot({ youtubeVideos: [video, ...cfg.youtubeVideos] });
    setNewTitle('');
    setNewUrl('');
    setNewDuration('');
    setNewKeywords('');
    onToast('Video YouTube aggiunto alla memoria del chatbot!');
  };

  const handleRemoveVideo = (id: string) => {
    updateChatbot({
      youtubeVideos: cfg.youtubeVideos.filter((v) => v.id !== id),
    });
  };

  const handleUpdateVideoKeywords = (id: string, raw: string) => {
    updateChatbot({
      youtubeVideos: cfg.youtubeVideos.map((v) =>
        v.id === id
          ? {
              ...v,
              keywords: raw
                .split(',')
                .map((k) => k.trim())
                .filter(Boolean),
            }
          : v,
      ),
    });
  };

  const reopenWidget = (mode: 'popup' | 'open') => {
    window.dispatchEvent(new CustomEvent('castros:reopen-chatbot', { detail: { mode } }));
    onToast(mode === 'popup' ? 'Pop-up di benvenuto riaperto!' : 'Finestra chat aperta!');
  };

  const modelList = aiStatus?.models?.length ? aiStatus.models : DEFAULT_MODELS;

  return (
    <div className="dev-form-stack">
      {/* Identity & Name Card */}
      <div className="dev-section-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <SpiderMascot size={42} animate={false} logoUrl={content.brand.logoImage} />
            <div>
              <div className="dev-card-title" style={{ margin: 0 }}>
                Chatbot Ragnetto &ldquo;{cfg.name}&rdquo;
              </div>
              <div className="dev-hint" style={{ fontSize: '0.73rem' }}>
                Cambia nome, cervello AI Gemini, saluto e video consigliati in tempo reale.
              </div>
            </div>
          </div>
        </div>

        <label className="dev-check" style={{ marginTop: '4px' }}>
          <input
            type="checkbox"
            checked={cfg.enabled}
            onChange={(e) => updateChatbot({ enabled: e.target.checked })}
          />
          <span>Mostra il chatbot assistente sul sito</span>
        </label>

        <div className="dev-grid-2">
          <div className="dev-field">
            <label className="dev-label">Nome del Bot</label>
            <input
              type="text"
              className="field-input dev-input-sm"
              placeholder="es. Araki, Spillo, Filo..."
              value={cfg.name}
              onChange={(e) => updateChatbot({ name: e.target.value })}
            />
          </div>
          <div className="dev-field">
            <label className="dev-label">Sottotitolo / Ruolo</label>
            <input
              type="text"
              className="field-input dev-input-sm"
              value={cfg.subtitle}
              onChange={(e) => updateChatbot({ subtitle: e.target.value })}
            />
          </div>
        </div>

        <div className="dev-field">
          <label className="dev-label">Messaggio Pop-up di Benvenuto</label>
          <textarea
            rows={3}
            className="dev-textarea"
            value={cfg.welcomeMessage}
            onChange={(e) => updateChatbot({ welcomeMessage: e.target.value })}
          />
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ flex: 1 }}
            onClick={() => reopenWidget('popup')}
          >
            <Eye size={13} /> Mostra Pop-up
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ flex: 1 }}
            onClick={() => reopenWidget('open')}
          >
            <Sparkles size={13} /> Apri Chat Live
          </button>
        </div>
      </div>

      {/* Gemini Conversational AI Brain Configuration */}
      <div className="dev-section-card" style={{ borderColor: aiStatus?.configured ? 'rgba(16, 185, 129, 0.45)' : 'rgba(250, 204, 21, 0.32)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <Brain size={16} color={aiStatus?.configured ? '#34d399' : '#facc15'} />
            <div className="dev-card-title" style={{ margin: 0 }}>
              Cervello AI Gemini (Conversazione Libera)
            </div>
          </div>
          <span
            className="font-mono"
            style={{
              fontSize: '0.64rem',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              background: aiStatus?.configured ? 'rgba(16, 185, 129, 0.16)' : 'rgba(250, 204, 21, 0.14)',
              color: aiStatus?.configured ? '#6ee7b7' : '#fde047',
              border: `1px solid ${aiStatus?.configured ? 'rgba(16, 185, 129, 0.42)' : 'rgba(250, 204, 21, 0.38)'}`,
            }}
          >
            {aiStatus?.configured ? 'GEMINI ATTIVO ✓' : serverOnline ? 'MODALITÀ LOCALE' : 'SERVER BOT OFFLINE'}
          </span>
        </div>

        <div className="dev-hint" style={{ fontSize: '0.74rem', lineHeight: 1.45 }}>
          Inserendo una <strong>Gemini API Key</strong> gratuita da Google AI Studio, {cfg.name} conversa liberamente come
          <strong> Gemini</strong> su <strong>qualsiasi animale del regno animale</strong> (anche fuori dallo shop),
          senza mai ripetere risposte identiche e consigliando video YouTube solo quando davvero pertinenti. La chiave resta
          salvata in sicurezza sul server locale (<code>server/bot-config.json</code>), mai esposta nel browser.
        </div>

        <form onSubmit={handleSaveGeminiConfig} className="dev-sub-card" style={{ gap: '8px' }}>
          <div className="dev-field">
            <label className="dev-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>
                <KeyRound size={11} style={{ marginRight: '4px', verticalAlign: '-1px' }} />
                Gemini API Key {aiStatus?.maskedKey ? `(attuale: ${aiStatus.maskedKey})` : ''}
              </span>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                style={{ color: '#93c5fd', fontSize: '0.68rem', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
              >
                Ottieni gratis <ExternalLink size={10} />
              </a>
            </label>
            <input
              type="password"
              className="field-input dev-input-sm"
              placeholder={aiStatus?.configured ? 'Lascia vuoto per mantenere la chiave salvata, o incolla una nuova...' : 'Incolla qui la tua AIza... Gemini API Key'}
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div className="dev-field">
            <label className="dev-label">Modello Gemini</label>
            <select
              className="field-input dev-input-sm"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
            >
              {modelList.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary btn-sm" style={{ flex: 1 }} disabled={savingAi || !serverOnline}>
              <CheckCircle2 size={13} /> {savingAi ? 'Salvataggio...' : 'Salva & Attiva Gemini'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleTestGemini}
              disabled={testingAi || !serverOnline || (!aiStatus?.configured && !apiKeyInput.trim())}
            >
              <Zap size={13} /> {testingAi ? 'Test...' : 'Testa'}
            </button>
            {aiStatus?.configured && aiStatus.keySource === 'dev-studio' && (
              <button
                type="button"
                className="dev-mini-icon dev-btn-danger"
                onClick={handleClearGeminiKey}
                title="Rimuovi chiave salvata"
                disabled={savingAi}
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>

          {testSample && (
            <div style={{ fontSize: '0.73rem', color: '#6ee7b7', background: 'rgba(16, 185, 129, 0.1)', padding: '7px 9px', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.28)' }}>
              {testSample}
            </div>
          )}
          {(aiError || aiStatus?.lastError) && (
            <div style={{ fontSize: '0.72rem', color: '#fca5a5', background: 'rgba(239, 68, 68, 0.12)', padding: '7px 9px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
              {aiError || aiStatus?.lastError}
            </div>
          )}
        </form>
      </div>

      {/* Instagram Escalation Settings */}
      <div className="dev-section-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Instagram size={15} color="#f472b6" />
          <div className="dev-card-title" style={{ margin: 0 }}>
            Rimando Instagram (Solo Contatto Diretto)
          </div>
        </div>
        <div className="dev-hint">
          {cfg.name} conversa liberamente su tutti gli animali e risponde in autonomia a qualsiasi domanda approfondita,
          mostrando questo link solo se l&apos;utente chiede di contattare Alessandro di persona. Per domande mediche
          consiglia sempre e solo il veterinario (SIVAE per esotici).
        </div>
        <div className="dev-grid-2">
          <div className="dev-field">
            <label className="dev-label">Handle Instagram</label>
            <input
              type="text"
              className="field-input dev-input-sm"
              value={cfg.instagramHandle}
              onChange={(e) => updateChatbot({ instagramHandle: e.target.value })}
            />
          </div>
          <div className="dev-field">
            <label className="dev-label">Link Profilo Instagram</label>
            <input
              type="url"
              className="field-input dev-input-sm"
              value={cfg.instagramUrl}
              onChange={(e) => updateChatbot({ instagramUrl: e.target.value })}
            />
          </div>
        </div>
      </div>

      {/* Verified YouTube Video Recommendations */}
      <div className="dev-section-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Youtube size={16} color="#ff3b3b" />
          <div className="dev-card-title" style={{ margin: 0 }}>
            Video YouTube Consigliati ({cfg.youtubeVideos.length})
          </div>
        </div>
        <div className="dev-hint">
          {cfg.name} consiglia un video solo quando corrisponde in modo diretto e specifico alla domanda (mai ripetendo lo stesso video nella stessa chat).
        </div>

        <form onSubmit={handleAddVideo} className="dev-sub-card" style={{ gap: '8px' }}>
          <div className="dev-label">Aggiungi Nuovo Video YouTube</div>
          <input
            type="text"
            className="field-input dev-input-sm"
            placeholder="Titolo del video..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            required
          />
          <div className="dev-grid-2">
            <input
              type="url"
              className="field-input dev-input-sm"
              placeholder="https://www.youtube.com/watch?v=..."
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              required
            />
            <input
              type="text"
              className="field-input dev-input-sm"
              placeholder="Durata (es. 14:20 o Short)"
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
            />
          </div>
          <input
            type="text"
            className="field-input dev-input-sm"
            placeholder="Parole chiave separate da virgola (es. isopodi, substrato, muffa)"
            value={newKeywords}
            onChange={(e) => setNewKeywords(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={13} /> Aggiungi Video alla Memoria
          </button>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
          {cfg.youtubeVideos.map((vid) => (
            <div key={vid.id} className="dev-sub-card" style={{ padding: '10px', gap: '6px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#ffffff', lineHeight: 1.3 }}>
                    {vid.title}
                  </div>
                  <div className="font-mono" style={{ fontSize: '0.66rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {vid.duration} · {vid.url}
                  </div>
                </div>
                <button
                  type="button"
                  className="dev-mini-icon dev-btn-danger"
                  onClick={() => handleRemoveVideo(vid.id)}
                  title="Rimuovi video"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              <input
                type="text"
                className="field-input dev-input-sm"
                style={{ height: '30px', fontSize: '0.72rem' }}
                defaultValue={vid.keywords.join(', ')}
                onBlur={(e) => handleUpdateVideoKeywords(vid.id, e.target.value)}
                placeholder="Parole chiave separate da virgola"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
