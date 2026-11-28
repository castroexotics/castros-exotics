import React, { useEffect } from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';

export type LegalTab = 'privacy' | 'cookies';

interface LegalModalProps {
  open: boolean;
  tab: LegalTab;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ open, tab, onChangeTab, onClose }) => {
  const { content } = useSiteContent();
  const { brand } = content;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="backdrop v2-legal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Informativa Privacy e Cookie">
      <div className="modal-panel v2-legal-modal" onClick={(e) => e.stopPropagation()}>
        <div className="v2-legal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {tab === 'privacy' ? (
              <ShieldCheck size={20} color="var(--crimson-bright)" />
            ) : (
              <Cookie size={20} color="var(--gold)" />
            )}
            <div>
              <h2 className="font-display" style={{ margin: 0, fontSize: '1.35rem' }}>
                {tab === 'privacy' ? 'Privacy Policy (GDPR)' : 'Cookie Policy'}
              </h2>
              <div className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                {brand.name} · Rimini, Italia
              </div>
            </div>
          </div>

          <button type="button" className="icon-btn v2-modal-icon-btn" onClick={onClose} aria-label="Chiudi informativa">
            <X size={18} />
          </button>
        </div>

        <div className="v2-legal-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'privacy'}
            className={`v2-legal-tab ${tab === 'privacy' ? 'active' : ''}`}
            onClick={() => onChangeTab('privacy')}
          >
            <ShieldCheck size={14} /> Privacy Policy
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'cookies'}
            className={`v2-legal-tab ${tab === 'cookies' ? 'active' : ''}`}
            onClick={() => onChangeTab('cookies')}
          >
            <Cookie size={14} /> Cookie Policy
          </button>
        </div>

        <div className="v2-legal-body">
          {tab === 'privacy' ? (
            <>
              <h3>1. Titolare del Trattamento</h3>
              <p>
                <strong>{brand.name}</strong> — Rimini, Italia.
                <br />
                Email di contatto: <a href={`mailto:${brand.emailOrders}`}>{brand.emailOrders}</a> · WhatsApp:{' '}
                {brand.whatsappNumber}.
              </p>

              <h3>2. Tipologie di Dati Raccolti e Finalità</h3>
              <ul>
                <li>
                  <strong>Richieste d&apos;ordine e prenotazioni fiera:</strong> nome, email, telefono e indirizzo di
                  spedizione forniti volontariamente dal cliente per evadere spedizioni termiche 24/48h o prenotazioni
                  in fiera (art. 6, par. 1, lett. b GDPR).
                </li>
                <li>
                  <strong>Assistente virtuale Araki:</strong> i messaggi inviati nella chat vengono elaborati tramite
                  API sicure lato server (Google Gemini) al solo scopo di rispondere alle domande del cliente. Si invita
                  a non inserire dati sensibili nella chat.
                </li>
                <li>
                  <strong>Newsletter avvisi schiuse &amp; fiere:</strong> l&apos;indirizzo email viene utilizzato
                  esclusivamente previo consenso esplicito dell&apos;utente (art. 6, par. 1, lett. a GDPR).
                </li>
              </ul>

              <h3>3. Servizi di Terze Parti</h3>
              <p>
                Il sito utilizza font ospitati localmente (nessun tracciamento Google Fonts) e non installa pixel
                pubblicitari o cookie di profilazione. Nella sezione <em>Spedizioni &amp; Meteo Live</em> vengono
                effettuate chiamate tecniche ai servizi meteo/geolocalizzazione (<strong>Open-Meteo</strong>,{' '}
                <strong>GeoJS / IPWhois</strong> e, solo su clic esplicito GPS, <strong>BigDataCloud</strong>) per
                calcolare la fascia termica di sicurezza LAG. I collegamenti a WhatsApp, Instagram, YouTube e Google
                Maps rimandano a piattaforme esterne soggette alle rispettive informative.
              </p>

              <h3>4. Diritti dell&apos;Interessato (Artt. 15–22 GDPR)</h3>
              <p>
                Puoi chiedere in qualsiasi momento l&apos;accesso, la rettifica, la cancellazione o la limitazione dei
                tuoi dati scrivendo a <a href={`mailto:${brand.emailOrders}`}>{brand.emailOrders}</a>.
              </p>
            </>
          ) : (
            <>
              <h3>1. Cosa usa questo sito</h3>
              <p>
                <strong>{brand.name}</strong> utilizza esclusivamente <strong>strumenti tecnici locali</strong> (
                <code>localStorage</code> e <code>sessionStorage</code> del browser) strettamente necessari al
                funzionamento dell&apos;e-commerce, esenti da consenso preventivo secondo le Linee Guida del Garante
                Privacy italiano (10 giugno 2021).
              </p>

              <h3>2. Elenco degli strumenti tecnici attivi</h3>
              <ul>
                <li>
                  <code>castros_exotics_v2_wishlist</code> — memorizza i prodotti salvati nei Preferiti sul dispositivo.
                </li>
                <li>
                  <code>castros_exotics_spider_bot_mode</code> — ricorda se l&apos;assistente Araki è minimizzato nella
                  sessione corrente.
                </li>
                <li>
                  <code>castros_cookie_consent_v1</code> — salva la presa visione del banner informativo cookie.
                </li>
                <li>
                  <code>castros_exotics_account_*</code> — salva in locale le preferenze dell&apos;area personale del
                  cliente, se utilizzata.
                </li>
              </ul>

              <h3>3. Cookie di profilazione o marketing</h3>
              <p>
                <strong>Nessuno.</strong> Questo sito non utilizza cookie di profilazione, remarketing, analytics
                invasivi né iframe di terze parti caricati automaticamente.
              </p>

              <h3>4. Gestione dal browser</h3>
              <p>
                Puoi disabilitare o cancellare in qualsiasi momento cookie e dati locali dalle impostazioni del tuo
                browser (Chrome, Safari, Firefox, Edge).
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
