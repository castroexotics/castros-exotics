import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  ExternalLink,
  LogOut,
  Mail,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Users,
  WifiOff,
} from 'lucide-react';

interface BotGroupInfo {
  jid: string;
  subject: string;
  size: number;
}

interface BotConfigView {
  ownerPhone: string;
  groupName: string;
  groupJid: string;
  groupSubject: string;
  fallbackToSelfChat: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPassConfigured: boolean;
  orderToEmail: string;
  sendCustomerCopy: boolean;
}

interface BotStatusResponse {
  ok: boolean;
  port: number;
  status: string;
  qrDataUrl: string | null;
  connectedNumber: string | null;
  connectedName: string | null;
  lastError: string | null;
  groups: BotGroupInfo[];
  groupNotice: string | null;
  config: BotConfigView;
}

interface BotOrderLogEntry {
  orderCode: string;
  receivedAt: string;
  customerName: string;
  deliveryLabel: string;
  total: number;
  whatsapp?: { sent?: boolean; target?: string; detail?: string };
  email?: { sent?: boolean; target?: string; detail?: string };
}

export const OrderBotTab: React.FC<{ onToast: (msg: string) => void }> = ({ onToast }) => {
  const [statusData, setStatusData] = useState<BotStatusResponse | null>(null);
  const [serverOnline, setServerOnline] = useState(true);
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [ordersLog, setOrdersLog] = useState<BotOrderLogEntry[]>([]);

  // Group controls
  const [selectedGroupJid, setSelectedGroupJid] = useState('');
  const [tempParticipant, setTempParticipant] = useState('');

  // SMTP & Bot config form
  const [groupName, setGroupName] = useState('ORDINI');
  const [ownerPhone, setOwnerPhone] = useState('393889986430');
  const [fallbackSelf, setFallbackSelf] = useState(true);
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState('465');
  const [smtpUser, setSmtpUser] = useState('castrosexotics@gmail.com');
  const [smtpPass, setSmtpPass] = useState('');
  const [orderToEmail, setOrderToEmail] = useState('castrosexotics@gmail.com');
  const [sendCustomerCopy, setSendCustomerCopy] = useState(false);
  const [configHydrated, setConfigHydrated] = useState(false);

  const [actionBanner, setActionBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    try {
      const [statusRes, ordersRes] = await Promise.all([
        fetch('/api/order-bot/status'),
        fetch('/api/order-bot/orders'),
      ]);
      if (!statusRes.ok) throw new Error('Bot server offline');
      const sJson = (await statusRes.json()) as BotStatusResponse;
      setStatusData(sJson);
      setServerOnline(true);

      if (!configHydrated && sJson.config) {
        setGroupName(sJson.config.groupName || 'ORDINI');
        setOwnerPhone(sJson.config.ownerPhone || '393889986430');
        setFallbackSelf(sJson.config.fallbackToSelfChat);
        setSelectedGroupJid(sJson.config.groupJid || '');
        setSmtpHost(sJson.config.smtpHost || 'smtp.gmail.com');
        setSmtpPort(String(sJson.config.smtpPort || 465));
        setSmtpUser(sJson.config.smtpUser || 'castrosexotics@gmail.com');
        setOrderToEmail(sJson.config.orderToEmail || 'castrosexotics@gmail.com');
        setSendCustomerCopy(Boolean(sJson.config.sendCustomerCopy));
        setConfigHydrated(true);
      } else if (sJson.config?.groupJid) {
        setSelectedGroupJid((prev) => prev || sJson.config.groupJid);
      }

      if (ordersRes.ok) {
        const oJson = (await ordersRes.json()) as { orders?: BotOrderLogEntry[] };
        if (Array.isArray(oJson.orders)) setOrdersLog(oJson.orders);
      }
    } catch {
      setServerOnline(false);
    } finally {
      setLoading(false);
    }
  }, [configHydrated]);

  useEffect(() => {
    void fetchStatus();
    const timer = window.setInterval(() => {
      void fetchStatus();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [fetchStatus]);

  const postAction = async (key: string, endpoint: string, body: Record<string, unknown> = {}) => {
    setBusyAction(key);
    setActionBanner(null);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        whatsapp?: { sent?: boolean; detail?: string };
        email?: { sent?: boolean; detail?: string };
      };
      if (!res.ok || json.ok === false) {
        setActionBanner({ type: 'err', text: json.error || 'Operazione non riuscita.' });
      } else {
        const msg =
          json.whatsapp || json.email
            ? `WA: ${json.whatsapp?.detail || 'ok'} | Email: ${json.email?.detail || 'ok'}`
            : json.message || 'Completato!';
        setActionBanner({ type: 'ok', text: msg });
        onToast(json.message || 'Aggiornato!');
      }
      await fetchStatus();
    } catch (err) {
      setActionBanner({ type: 'err', text: err instanceof Error ? err.message : 'Server Bot non raggiungibile.' });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="dev-form-stack">
      {/* Connection Status & QR Card */}
      <div className="dev-section-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bot size={17} color={statusData?.status === 'connected' ? '#10b981' : 'var(--crimson-bright)'} />
            <div className="dev-card-title" style={{ margin: 0 }}>
              Bot WhatsApp (Gruppo ORDINI)
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <a
              href="http://localhost:3001/"
              target="_blank"
              rel="noreferrer"
              className="dev-mini-icon"
              title="Apri Dashboard Bot standalone (porta 3001)"
            >
              <ExternalLink size={13} />
            </a>
            <button
              type="button"
              className="dev-mini-icon"
              onClick={() => void fetchStatus()}
              title="Aggiorna stato"
            >
              <RefreshCw size={13} className={loading ? 'dev-spin' : undefined} />
            </button>
          </div>
        </div>

        {!serverOnline ? (
          <div className="dev-alert-error" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
              <WifiOff size={14} /> Server Bot non in esecuzione (porta 3001)
            </div>
            <div style={{ fontSize: '0.76rem' }}>
              Avvialo dal terminale nella cartella del progetto con:{' '}
              <code className="font-mono">npm run bot</code>
            </div>
          </div>
        ) : (
          <>
            <div
              className={statusData?.status === 'connected' ? 'dev-alert-success' : 'dev-sub-card'}
              style={{ fontSize: '0.78rem' }}
            >
              {statusData?.status === 'connected' ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={14} color="#10b981" />
                  Connesso a WhatsApp come <strong>+{statusData.connectedNumber}</strong> (
                  {statusData.connectedName})
                </span>
              ) : statusData?.status === 'qr_ready' ? (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', lineHeight: 1.45 }}>
                  <QrCode size={16} color="var(--gold)" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>
                    Apri WhatsApp sul telefono → <strong>Dispositivi collegati</strong> →{' '}
                    <strong>Collega dispositivo</strong> e inquadra il QR:
                  </span>
                </div>
              ) : (
                <span>Stato: {statusData?.status || 'connessione...'} {statusData?.lastError ? `— ${statusData.lastError}` : ''}</span>
              )}
            </div>

            {statusData?.qrDataUrl && (
              <div style={{ textAlign: 'center', padding: '8px 0' }}>
                <img
                  src={statusData.qrDataUrl}
                  alt="QR Code WhatsApp Bot"
                  style={{
                    width: '216px',
                    height: '216px',
                    borderRadius: '10px',
                    background: '#ffffff',
                    padding: '8px',
                    border: '2px solid rgba(255,255,255,0.2)',
                  }}
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                disabled={busyAction !== null}
                onClick={() => void postAction('test', '/api/order-bot/test', { sendWhatsApp: true, sendEmail: true })}
              >
                <Send size={13} /> {busyAction === 'test' ? 'Invio...' : 'Invia Ordine di Prova'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={busyAction !== null}
                onClick={() => void postAction('reconnect', '/api/order-bot/reconnect')}
              >
                <RefreshCw size={13} /> Rigenera QR
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busyAction !== null}
                onClick={() => {
                  if (window.confirm('Scollegare questa sessione WhatsApp?')) {
                    void postAction('logout', '/api/order-bot/logout');
                  }
                }}
              >
                <LogOut size={13} />
              </button>
            </div>
          </>
        )}

        {actionBanner && (
          <div className={actionBanner.type === 'ok' ? 'dev-alert-success' : 'dev-alert-error'}>
            {actionBanner.text}
          </div>
        )}
      </div>

      {/* Group ORDINI Management */}
      <div className="dev-section-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Users size={15} color="#10b981" />
          <div className="dev-card-title" style={{ margin: 0 }}>
            Gruppo Privato &ldquo;{groupName}&rdquo;
          </div>
        </div>
        <div className="dev-hint">
          {statusData?.groupNotice ||
            'Collega WhatsApp via QR: il bot cerca automaticamente il gruppo ORDINI o ti permette di crearlo/selezionarlo in 1 clic.'}
        </div>

        {statusData?.status === 'connected' && (
          <>
            <div className="dev-field">
              <label className="dev-label">Seleziona un gruppo WhatsApp esistente ({statusData.groups.length})</label>
              <div style={{ display: 'flex', gap: '6px' }}>
                <select
                  className="field-select dev-input-sm"
                  style={{ flex: 1 }}
                  value={selectedGroupJid}
                  onChange={(e) => setSelectedGroupJid(e.target.value)}
                >
                  <option value="">-- Nessun gruppo (fallback chat personale) --</option>
                  {statusData.groups.map((g) => (
                    <option key={g.jid} value={g.jid}>
                      {g.subject} ({g.size} membri)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={busyAction !== null}
                  onClick={() => void postAction('select', '/api/order-bot/group/select', { groupJid: selectedGroupJid })}
                >
                  Collega
                </button>
              </div>
            </div>

            <div className="dev-field">
              <label className="dev-label">Crea o Rileva automaticamente &ldquo;{groupName}&rdquo;</label>
              <input
                className="field-input dev-input-sm"
                placeholder="Opzionale: numero contatto temporaneo (+39 333...)"
                value={tempParticipant}
                onChange={(e) => setTempParticipant(e.target.value)}
              />
              <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  disabled={busyAction !== null}
                  onClick={() =>
                    void postAction('ensure', '/api/order-bot/group/ensure', { participantPhone: tempParticipant })
                  }
                >
                  <Users size={13} /> Rileva / Crea Gruppo {groupName}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={busyAction !== null}
                  onClick={() => void postAction('refreshGroups', '/api/order-bot/groups/refresh')}
                >
                  <RefreshCw size={13} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Email SMTP & Bot Settings */}
      <div className="dev-section-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Mail size={15} color="var(--crimson-bright)" />
          <div className="dev-card-title" style={{ margin: 0 }}>
            Email Automatica (SMTP / Gmail) &amp; Impostazioni
          </div>
        </div>
        <div className="dev-hint">
          Per inviare email automatiche da Gmail senza client esterno, genera una <strong>Password per le app</strong>{' '}
          nel tuo Account Google (Sicurezza → Verifica in 2 passaggi) e incollala qui sotto.
        </div>

        <div className="dev-grid-2">
          <div className="dev-field">
            <label className="dev-label">Nome Gruppo WA</label>
            <input className="field-input dev-input-sm" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
          </div>
          <div className="dev-field">
            <label className="dev-label">Tuo Numero WA Admin</label>
            <input className="field-input dev-input-sm" value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} />
          </div>
        </div>

        <div className="dev-grid-2">
          <div className="dev-field">
            <label className="dev-label">SMTP Host</label>
            <input className="field-input dev-input-sm" value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} />
          </div>
          <div className="dev-field">
            <label className="dev-label">SMTP Porta</label>
            <input className="field-input dev-input-sm" value={smtpPort} onChange={(e) => setSmtpPort(e.target.value)} />
          </div>
        </div>

        <div className="dev-grid-2">
          <div className="dev-field">
            <label className="dev-label">Email Mittente (SMTP User)</label>
            <input className="field-input dev-input-sm" value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} />
          </div>
          <div className="dev-field">
            <label className="dev-label">
              Password App Gmail {statusData?.config.smtpPassConfigured ? '(Salvata ✓)' : ''}
            </label>
            <input
              type="password"
              className="field-input dev-input-sm"
              placeholder={statusData?.config.smtpPassConfigured ? '•••••••••••• (lascia vuoto per mantenere)' : 'xxxx xxxx xxxx xxxx'}
              value={smtpPass}
              onChange={(e) => setSmtpPass(e.target.value)}
            />
          </div>
        </div>

        <div className="dev-field">
          <label className="dev-label">Email Destinatario Ordini</label>
          <input className="field-input dev-input-sm" value={orderToEmail} onChange={(e) => setOrderToEmail(e.target.value)} />
        </div>

        <label className="dev-check">
          <input type="checkbox" checked={fallbackSelf} onChange={(e) => setFallbackSelf(e.target.checked)} />
          <span>Invia nella chat personale se il gruppo ORDINI non è ancora collegato</span>
        </label>

        <label className="dev-check">
          <input type="checkbox" checked={sendCustomerCopy} onChange={(e) => setSendCustomerCopy(e.target.checked)} />
          <span>Invia automaticamente copia email di conferma anche al cliente</span>
        </label>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={busyAction !== null || !serverOnline}
          onClick={() =>
            void postAction('saveCfg', '/api/order-bot/config', {
              groupName,
              ownerPhone,
              fallbackToSelfChat: fallbackSelf,
              smtpHost,
              smtpPort: Number(smtpPort) || 465,
              smtpSecure: Number(smtpPort) === 465,
              smtpUser,
              ...(smtpPass.trim() ? { smtpPass: smtpPass.trim() } : {}),
              orderToEmail,
              sendCustomerCopy,
            })
          }
        >
          <ShieldCheck size={14} /> Salva Configurazione Bot &amp; Email
        </button>
      </div>

      {/* Server Orders Log */}
      <div className="dev-section-card">
        <div className="dev-card-title">Ultimi Ordini Ricevuti dal Bot ({ordersLog.length})</div>
        {ordersLog.length === 0 ? (
          <div className="dev-hint">Nessun ordine ancora passato dal server Bot. Prova a inviare un ordine dal carrello!</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {ordersLog.slice(0, 6).map((o) => (
              <div key={o.orderCode} className="dev-sub-card" style={{ gap: '4px', padding: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700 }}>
                  <span>
                    {o.orderCode} • {o.customerName}
                  </span>
                  <span style={{ color: '#fca5a5' }}>€{Number(o.total || 0).toFixed(2).replace('.', ',')}</span>
                </div>
                <div className="dev-hint" style={{ fontSize: '0.72rem' }}>
                  {o.deliveryLabel} — {new Date(o.receivedAt).toLocaleString('it-IT')}
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '2px' }}>
                  <span className="dev-preset-pill" style={{ color: o.whatsapp?.sent ? '#6ee7b7' : '#fcd34d' }}>
                    WA: {o.whatsapp?.sent ? `Inviato (${o.whatsapp.target || 'OK'})` : 'In coda / Manuale'}
                  </span>
                  <span className="dev-preset-pill" style={{ color: o.email?.sent ? '#6ee7b7' : '#fcd34d' }}>
                    Email: {o.email?.sent ? 'Inviata SMTP' : 'Fallback mailto'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
