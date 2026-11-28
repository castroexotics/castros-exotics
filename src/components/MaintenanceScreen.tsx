import React, { useRef } from 'react';
import { ArrowLeft, Clock, Instagram, Mail, MessageCircle, ShieldCheck, Wrench } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';
import { SpiderMascot } from './SpiderMascot';

export const MaintenanceScreen: React.FC = () => {
  const {
    content,
    isDev,
    maintenancePreview,
    setMaintenancePreview,
    openAuthModal,
    setEditorOpen,
  } = useSiteContent();

  const secretTapRef = useRef<{ count: number; timer: number | null }>({ count: 0, timer: null });

  const cfg = content.maintenanceMode ?? {
    enabled: false,
    badge: 'MANUTENZIONE IN CORSO',
    title: 'Stiamo preparando qualcosa di straordinario.',
    subtitle:
      "Il sito di Castro's Exotics è momentaneamente in aggiornamento per nuovi esemplari, foto e migliorie. Torneremo online a brevissimo.",
    etaLabel: 'Torneremo online a breve',
    showContacts: true,
  };

  const { brand } = content;

  const handleSecretOwnerTrigger = () => {
    const st = secretTapRef.current;
    st.count += 1;
    if (st.timer) window.clearTimeout(st.timer);
    if (st.count >= 5) {
      st.count = 0;
      if (isDev) {
        setMaintenancePreview(false);
        setEditorOpen(true);
      } else {
        openAuthModal();
      }
      return;
    }
    st.timer = window.setTimeout(() => {
      st.count = 0;
    }, 2200);
  };

  return (
    <div className="v2-maint-page" role="main" aria-label="Sito in manutenzione">
      {/* Subtle branded ambient background */}
      <img
        src={content.hero.backgroundImage}
        alt=""
        aria-hidden="true"
        className="v2-maint-bg-img"
      />
      <div className="v2-maint-bg-scrim" aria-hidden="true" />
      <div className="v2-maint-ambient-glow" aria-hidden="true" />

      {/* Owner Preview Exit Bar (ONLY visible when the Owner clicked "Anteprima Schermata") */}
      {isDev && maintenancePreview && (
        <div className="v2-maint-preview-bar" role="status">
          <span>
            <strong>Anteprima Schermata Manutenzione</strong> — Questo è ciò che vedono i visitatori quando il sito è Privato.
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm v2-btn-rounded"
            onClick={() => setMaintenancePreview(false)}
          >
            <ArrowLeft size={14} /> Torna a lavorare sul sito
          </button>
        </div>
      )}

      <div className="v2-maint-card">
        {/* Brand Lockup (5 rapid taps unlock Owner Login even from smartphone!) */}
        <div
          className="v2-maint-brand"
          onClick={handleSecretOwnerTrigger}
          style={{ userSelect: 'none' }}
        >
          <img src={brand.logoImage} alt={brand.name} className="v2-maint-logo" />
          <div className="v2-maint-brand-text">
            <span className="v2-maint-brand-name">{brand.name}</span>
            <span className="v2-maint-brand-sub">{brand.tagline}</span>
          </div>
        </div>

        {/* Status Pill + Araki Mini Mascot */}
        <div className="v2-maint-status-row">
          <div className="v2-maint-badge font-mono">
            <span className="v2-maint-pulse-dot" aria-hidden="true" />
            <Wrench size={12} aria-hidden="true" />
            <span>{cfg.badge || 'MANUTENZIONE IN CORSO'}</span>
          </div>
          {cfg.etaLabel?.trim() && (
            <div className="v2-maint-eta font-mono">
              <Clock size={12} aria-hidden="true" />
              <span>{cfg.etaLabel}</span>
            </div>
          )}
        </div>

        <div className="v2-maint-mascot-wrap" aria-hidden="true">
          <SpiderMascot size={82} mood="curious" />
        </div>

        <h1 className="font-display v2-maint-title">{cfg.title}</h1>
        <p className="v2-maint-subtitle">{cfg.subtitle}</p>

        {/* Optional direct contacts so customers can still reach Alessandro */}
        {cfg.showContacts && (
          <div className="v2-maint-contacts">
            <div className="v2-maint-contacts-label font-mono">
              HAI BISOGNO DI INFO O DI UN ORDINE IN CORSO?
            </div>
            <div className="v2-maint-contact-links">
              <a
                href={`https://wa.me/${brand.whatsappDigits}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary btn-sm v2-btn-rounded"
              >
                <MessageCircle size={15} /> WhatsApp
              </a>
              <a
                href={brand.socials.instagram}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm v2-btn-rounded"
              >
                <Instagram size={15} /> Instagram
              </a>
              <a
                href={`mailto:${brand.emailOrders}`}
                className="btn btn-outline btn-sm v2-btn-rounded"
              >
                <Mail size={15} /> Email
              </a>
            </div>
          </div>
        )}

        <div className="v2-maint-footer" onClick={handleSecretOwnerTrigger} style={{ userSelect: 'none' }}>
          <ShieldCheck size={13} color="var(--crimson-bright)" />
          <span>
            © {new Date().getFullYear()} {brand.name} · Allevamento Selettivo &amp; Terraristica
          </span>
        </div>
      </div>
    </div>
  );
};
