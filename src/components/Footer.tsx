import React, { useState } from 'react';
import { Check, Info, Instagram, Mail, MapPin, MessageCircle, ShieldCheck, Truck, Youtube } from 'lucide-react';
import type { MacroCategoryId } from '../data/catalog';
import { useSiteContent } from '../context/SiteContentContext';
import { EditableImageButton, EditableText } from './EditableHelpers';

interface FooterProps {
  onSelectMacro: (macroId: MacroCategoryId) => void;
  onJumpHomeSection: (sectionId: string) => void;
  onOpenLegal?: (tab: 'privacy' | 'cookies') => void;
  onOpenCookieSettings?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onSelectMacro,
  onJumpHomeSection,
  onOpenLegal,
  onOpenCookieSettings,
}) => {
  const { content, isDev, openAuthModal, setEditorOpen } = useSiteContent();
  const { brand } = content;
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [isSubscribing, setIsSubscribing] = useState(false);
  const copyrightClicksRef = React.useRef<{ count: number; timer: number | null }>({ count: 0, timer: null });

  const handleSecretCopyrightClick = () => {
    const state = copyrightClicksRef.current;
    state.count += 1;
    if (state.timer) window.clearTimeout(state.timer);
    if (state.count >= 5) {
      state.count = 0;
      if (isDev) {
        setEditorOpen(true);
      } else {
        openAuthModal();
      }
      return;
    }
    state.timer = window.setTimeout(() => {
      state.count = 0;
    }, 2200);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubscribing || !email.trim()) return;
    setIsSubscribing(true);
    setSubscribed(true);
    setEmail('');
    window.setTimeout(() => setIsSubscribing(false), 400);
  };

  const goMacro = (macroId: MacroCategoryId) => {
    onSelectMacro(macroId);
  };

  return (
    <footer className="footer v2-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand-lockup" style={{ marginBottom: '16px' }}>
              <div style={{ position: 'relative' }}>
                <img
                  src={brand.logoImage}
                  alt={brand.name}
                  width={56}
                  height={56}
                  loading="lazy"
                  decoding="async"
                  style={{ width: '56px', height: '56px', objectFit: 'contain' }}
                />
                <EditableImageButton path="brand.logoImage" label="Logo Footer" position="top-right" compact />
              </div>
              <div className="brand-wordmark">
                <span className="brand-wordmark-top">
                  <EditableText path="brand.name" label="Nome Brand Footer" crimsonX />
                </span>
                <span className="brand-wordmark-sub">
                  <EditableText path="brand.footerWordmarkSubtitle" label="Sottotitolo Footer" />
                </span>
              </div>
            </div>
            <p style={{ margin: '0 0 18px', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
              <EditableText path="footerSection.description" label="Descrizione Footer" multiline />
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <a href={brand.socials.instagram} target="_blank" rel="noreferrer" className="icon-btn v2-modal-icon-btn" aria-label="Instagram">
                <Instagram size={17} />
              </a>
              <a href={brand.socials.youtube} target="_blank" rel="noreferrer" className="icon-btn v2-modal-icon-btn" aria-label="YouTube">
                <Youtube size={17} />
              </a>
              <a
                href={brand.socials.tiktok}
                target="_blank"
                rel="noreferrer"
                className="icon-btn v2-modal-icon-btn font-mono"
                style={{ fontSize: '0.72rem', width: 'auto', padding: '0 11px' }}
              >
                TikTok
              </a>
              <a
                href={brand.socials.facebook}
                target="_blank"
                rel="noreferrer"
                className="icon-btn v2-modal-icon-btn font-mono"
                style={{ fontSize: '0.72rem', width: 'auto', padding: '0 11px' }}
              >
                FB
              </a>
            </div>
          </div>

          <div>
            <h3 className="footer-heading">Macro-categorie</h3>
            <ul className="footer-links">
              {content.macroCategories.map((macro) => (
                <li key={macro.id}>
                  <a
                    href={`#/categoria/${macro.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      goMacro(macro.id);
                    }}
                  >
                    {macro.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#riproduttori"
                  onClick={(e) => {
                    e.preventDefault();
                    onJumpHomeSection('riproduttori');
                  }}
                >
                  Riproduttori &amp; Coppie {content.breedersShowcase.currentYear}
                </a>
              </li>
              <li>
                <a
                  href="#galleria"
                  onClick={(e) => {
                    e.preventDefault();
                    onJumpHomeSection('galleria');
                  }}
                >
                  Galleria Allevamento &amp; Fiere
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="footer-heading">Contatti Diretti</h3>
            <ul className="footer-links">
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                <MessageCircle size={16} color="var(--crimson-bright)" style={{ flexShrink: 0, marginTop: '3px' }} />
                <a href={`https://wa.me/${brand.whatsappDigits}`} target="_blank" rel="noreferrer">
                  WhatsApp: <EditableText path="brand.whatsappNumber" label="Numero WhatsApp" />
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Solo messaggi (no chiamate)</div>
                </a>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Mail size={16} color="var(--crimson-bright)" style={{ flexShrink: 0 }} />
                <a href={`mailto:${brand.emailOrders}`}>
                  <EditableText path="brand.emailOrders" label="Email Ordini" />
                </a>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                <MapPin size={16} color="var(--crimson-bright)" style={{ flexShrink: 0, marginTop: '3px' }} />
                <span>
                  <EditableText path="brand.address" label="Indirizzo Sede" />
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    <EditableText path="brand.pickupNote" label="Nota Ritiro a Mano" />
                  </div>
                </span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="footer-heading">
              <EditableText path="footerSection.newsletterTitle" label="Titolo Newsletter" />
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              <EditableText path="footerSection.newsletterDesc" label="Descrizione Newsletter" multiline />
            </p>
            {subscribed ? (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid rgba(16, 185, 129, 0.5)',
                  background: 'rgba(16, 185, 129, 0.1)',
                  fontSize: '0.82rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Check size={16} color="#10b981" /> Iscrizione registrata! Ti avviseremo sulle prossime schiuse.
              </div>
            ) : (
              <form onSubmit={handleSubscribe} style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="email"
                  required
                  className="field-input v2-input"
                  style={{ flex: 1, minWidth: 0 }}
                  placeholder="La tua email..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm v2-btn-rounded"
                  disabled={isSubscribing || !email.trim()}
                >
                  {isSubscribing ? 'Invio...' : 'Iscriviti'}
                </button>
              </form>
            )}
            <div className="v2-footer-badges">
              <span><ShieldCheck size={12} color="#10b981" /> 100% Captive Bred</span>
              <span><Truck size={12} color="var(--crimson-bright)" /> Box Termico 24/48h</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div onClick={handleSecretCopyrightClick} style={{ userSelect: 'none' }}>
            © {new Date().getFullYear()} <EditableText path="footerSection.copyrightSuffix" label="Testo Copyright" />
          </div>
          <nav className="v2-footer-legal-links" aria-label="Documenti legali">
            <button type="button" className="v2-footer-legal-btn" onClick={() => onOpenLegal?.('privacy')}>
              Privacy Policy
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" className="v2-footer-legal-btn" onClick={() => onOpenLegal?.('cookies')}>
              Cookie Policy
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" className="v2-footer-legal-btn" onClick={() => onOpenCookieSettings?.()}>
              Preferenze Cookie
            </button>
          </nav>
          <div className="font-mono" style={{ fontSize: '0.72rem' }}>
            <EditableText path="footerSection.bottomWarning" label="Avviso Footer" />
          </div>
        </div>

        <div className="v2-footer-disclaimer" role="note" aria-label="Disclaimer catalogo vetrina">
          <Info size={15} className="v2-footer-disclaimer-icon" aria-hidden="true" />
          <p>
            {content.footerSection.catalogDisclaimer ? (
              <EditableText path="footerSection.catalogDisclaimer" label="Disclaimer Catalogo Footer" multiline />
            ) : (
              "Nota informativa — Catalogo vetrina: questo sito ha esclusivamente scopo di catalogo per dare un'idea indicativa delle disponibilità dell'allevamento e non è uno shop online. La funzione carrello è adattata unicamente per comporre e inviare una richiesta d'ordine o prenotazione su WhatsApp, e non costituisce una procedura di checkout né di pagamento online."
            )}
          </p>
        </div>
      </div>
    </footer>
  );
};
