import React from 'react';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  Dna,
  HeartHandshake,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Youtube,
} from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';
import { EditableImageButton, EditableText } from './EditableHelpers';
import { ProgressiveImage } from './ProgressiveImage';

const PILLAR_ICONS = [Dna, Sparkles, ShieldCheck];

const DEFAULT_STATS = [
  { value: '12+', label: 'Anni di Allevamento' },
  { value: '100% CB', label: 'Nati in Cattività' },
  { value: '4.9 ★', label: 'Recensioni Google' },
  { value: 'A Vita', label: 'Supporto Diretto' },
];

export const AboutSection: React.FC = () => {
  const { content } = useSiteContent();
  const { brand, aboutSection } = content;
  const heroImage = aboutSection.image || '/assets/chi-siamo-castro-mantova.jpg';
  const stats = aboutSection.stats && aboutSection.stats.length > 0 ? aboutSection.stats : DEFAULT_STATS;
  const waText = encodeURIComponent(
    "Ciao Alessandro! Ho visitato la sezione Chi Siamo su Castro's Exotics e vorrei chiederti un consiglio.",
  );

  return (
    <section id="chi-siamo" className="section v2-about-section">
      <div className="container">
        {/* Top Editorial Split: Authentic Expo Photo + Founder Story */}
        <div className="v2-about-hero-grid">
          <div className="v2-about-media-col">
            <div className="v2-about-photo-frame">
              <ProgressiveImage
                src={heroImage}
                alt={`${aboutSection.founderName || 'Alessandro Castro'} allo stand Castro's Exotics — Exotics Pet Show Mantova`}
                className="v2-about-photo"
              />
              <div className="v2-about-photo-scrim" aria-hidden="true" />

              <span className="v2-about-live-chip font-mono">
                <span className="v2-about-live-dot" aria-hidden="true" />
                <MapPin size={12} />
                <span>
                  {aboutSection.imageBadge ? (
                    <EditableText path="aboutSection.imageBadge" label="Badge Luogo Foto Chi Siamo" />
                  ) : (
                    'EXOTICS PET SHOW · MANTOVA'
                  )}
                </span>
              </span>

              <EditableImageButton
                path="aboutSection.image"
                label="Foto Sezione Chi Siamo"
                position="top-right"
              />

              <div className="v2-about-founder-badge">
                <div className="v2-about-founder-icon" aria-hidden="true">
                  <Award size={17} color="var(--crimson-bright)" />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="v2-about-founder-name font-display">
                    <EditableText path="aboutSection.founderName" label="Nome Fondatore" />
                  </div>
                  <div className="v2-about-founder-role font-mono">
                    <EditableText path="aboutSection.founderRole" label="Ruolo Fondatore" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="v2-about-story-col">
            <span className="eyebrow">
              <EditableText path="aboutSection.eyebrow" label="Chi Siamo Eyebrow" />
            </span>
            <h2 className="section-title v2-about-title">
              <EditableText path="aboutSection.title" label="Chi Siamo Titolo" />
            </h2>

            <p className="v2-about-intro">
              <EditableText path="aboutSection.intro" label="Chi Siamo Introduzione" multiline />
            </p>

            {aboutSection.quote && (
              <blockquote className="v2-about-quote">
                <p>
                  &ldquo;
                  <EditableText path="aboutSection.quote" label="Citazione Fondatore" multiline />
                  &rdquo;
                </p>
              </blockquote>
            )}

            <div className="v2-about-stats-grid">
              {stats.map((st, idx) => (
                <div key={`${st.label}-${idx}`} className="v2-about-stat-card">
                  <strong className="v2-about-stat-val font-display">
                    <EditableText path={`aboutSection.stats.${idx}.value`} label={`Stat ${idx + 1} Valore`} />
                  </strong>
                  <span className="v2-about-stat-lbl font-mono">
                    <EditableText path={`aboutSection.stats.${idx}.label`} label={`Stat ${idx + 1} Etichetta`} />
                  </span>
                </div>
              ))}
            </div>

            <div className="v2-about-actions">
              <a
                href={`https://wa.me/${brand.whatsappDigits}?text=${waText}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary v2-btn-rounded"
              >
                <MessageCircle size={16} />
                <span>Parla con Alessandro</span>
              </a>
              <a
                href="#fiere"
                className="btn btn-outline v2-btn-rounded"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('fiere')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <CalendarCheck size={16} />
                <span>Incontriamoci in Fiera</span>
                <ArrowRight size={14} />
              </a>
              <a
                href={brand.socials.youtube}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline v2-btn-rounded v2-about-yt-btn"
                title="Scopri i video e le guide sul canale YouTube Castro's Exotics"
              >
                <Youtube size={16} color="var(--crimson-bright)" />
                <span>YouTube</span>
              </a>
            </div>
          </div>
        </div>

        {/* 3 Signature Pillars */}
        <div className="pillars-row v2-about-pillars">
          {aboutSection.pillars.map((pillar, idx) => {
            const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
            return (
              <div key={`${pillar.num}-${idx}`} className="pillar-card v2-pillar-card v2-about-pillar-card">
                <div className="v2-about-pillar-top">
                  <span className="v2-about-pillar-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <div className="pillar-num">
                    <EditableText path={`aboutSection.pillars.${idx}.num`} label={`Pilastro ${idx + 1} Numero`} />
                  </div>
                </div>
                <h3 className="pillar-title">
                  <EditableText path={`aboutSection.pillars.${idx}.title`} label={`Pilastro ${idx + 1} Titolo`} />
                </h3>
                <p className="info-panel-text">
                  <EditableText path={`aboutSection.pillars.${idx}.text`} label={`Pilastro ${idx + 1} Testo`} multiline />
                </p>
              </div>
            );
          })}
        </div>

        {/* Bloodlines & Direct Support Bar */}
        <div className="bloodlines-bar v2-bloodlines-bar v2-about-bloodlines">
          <span className="v2-about-bloodlines-label font-mono">
            <HeartHandshake size={14} color="var(--crimson-bright)" />
            <EditableText path="aboutSection.bloodlinesLabel" label="Etichetta Linee Genetiche" />
          </span>
          <div className="v2-about-bloodlines-pills">
            {aboutSection.bloodlines.map((line, idx) => (
              <span key={`${line}-${idx}`} className="bloodline-pill v2-bloodline-pill">
                <EditableText path={`aboutSection.bloodlines.${idx}`} label={`Linea Genetica ${idx + 1}`} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
