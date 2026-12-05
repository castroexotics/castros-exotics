import React from 'react';
import { ArrowRight, Award, CalendarCheck, HeartHandshake, PenLine, ShieldCheck, Star, Truck } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';
import { EditableImageButton, EditableText } from './EditableHelpers';

interface HeroProps {
  lang: 'it' | 'en';
  onExploreCatalog: () => void;
}

const TRUST_ICONS = [Award, Truck, HeartHandshake, Star];

const GoogleGIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.94H1.3v3.11A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.3 14.29A7.2 7.2 0 0 1 4.92 12c0-.79.14-1.56.38-2.29V6.6H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.4l4-3.11z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.6l4 3.11c.94-2.83 3.58-4.94 6.7-4.94z"
    />
  </svg>
);

export const Hero: React.FC<HeroProps> = ({ lang, onExploreCatalog }) => {
  const { content } = useSiteContent();
  const { hero, brand } = content;
  const googleReviewsUrl =
    brand.googleReviewsUrl ||
    "https://www.google.com/maps/place/Castro's+Exotics/@41.29085,12.71216,6z/data=!4m8!3m7!1s0x132cef5dfafccaf7:0x6a9e45389996e776!8m2!3d41.29085!4d12.71216!9m1!1b1!16s%2Fg%2F11x0l41dnl";

  return (
    <section id="top" className="hero v2-hero v2-hero-minimal">
      <div className="hero-bg">
        <img
          src={hero.backgroundImage}
          alt={hero.backgroundAlt}
          width={1600}
          height={900}
          loading="eager"
          decoding="async"
          fetchPriority="high"
        />
        <div className="hero-overlay v2-hero-minimal-overlay" />
      </div>

      <EditableImageButton path="hero.backgroundImage" label="Immagine Sfondo Hero" position="top-right" />

      <div className="container v2-hero-minimal-content">
        <div className="v2-hero-minimal-inner">
          <span className="eyebrow v2-minimal-eyebrow">
            {lang === 'it' ? (
              <EditableText path="hero.eyebrowIt" label="Hero Eyebrow (IT)" />
            ) : (
              <EditableText path="hero.eyebrowEn" label="Hero Eyebrow (EN)" />
            )}
          </span>

          <h1 className="v2-hero-motto">
            <EditableText path="brand.tagline" label="Motto Hero (Breeding your Dreams)" />
          </h1>

          <p className="v2-hero-minimal-desc">
            {lang === 'it' ? (
              <EditableText path="hero.descIt" label="Hero Sottotitolo (IT)" multiline />
            ) : (
              <EditableText path="hero.descEn" label="Hero Sottotitolo (EN)" multiline />
            )}
          </p>

          <div className="hero-ctas v2-hero-ctas">
            <button type="button" className="btn btn-primary v2-btn-rounded" onClick={onExploreCatalog}>
              {lang === 'it' ? (
                <EditableText path="hero.ctaPrimaryIt" label="Hero CTA Primaria (IT)" />
              ) : (
                <EditableText path="hero.ctaPrimaryEn" label="Hero CTA Primaria (EN)" />
              )}
              <ArrowRight size={17} />
            </button>
            <a href="#fiere" className="btn btn-outline v2-btn-rounded">
              <CalendarCheck size={16} />
              {lang === 'it' ? (
                <EditableText path="hero.ctaSecondaryIt" label="Hero CTA Secondaria (IT)" />
              ) : (
                <EditableText path="hero.ctaSecondaryEn" label="Hero CTA Secondaria (EN)" />
              )}
            </a>

            {/* Compact Google Reviews Widget beside "Fiere 2026" */}
            <div className="v2-hero-google-widget" role="region" aria-label="Recensioni Google Castro's Exotics">
              <a
                href="#recensioni"
                className="v2-hgw-score-link"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('recensioni')?.scrollIntoView({ behavior: 'smooth' });
                }}
                title="Leggi le recensioni Google verificate"
              >
                <GoogleGIcon size={17} />
                <div className="v2-hgw-meta">
                  <div className="v2-hgw-top">
                    <span className="v2-hgw-rating font-mono">{Number(brand.rating).toFixed(1)}</span>
                    <span className="v2-hgw-stars" aria-label={`${brand.rating} su 5 stelle`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} size={11} fill="var(--gold)" color="var(--gold)" />
                      ))}
                    </span>
                  </div>
                  <span className="v2-hgw-count">
                    {brand.reviewsCount} {lang === 'it' ? 'recensioni Google' : 'Google reviews'}
                  </span>
                </div>
              </a>

              <span className="v2-hgw-divider" aria-hidden="true" />

              <a
                href={googleReviewsUrl}
                target="_blank"
                rel="noreferrer"
                className="v2-hgw-write-link"
                title={lang === 'it' ? 'Scrivi una recensione su Google' : 'Write a Google review'}
              >
                <PenLine size={13} />
                <span>{lang === 'it' ? 'Scrivi' : 'Review'}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Slim, calm Trust Strip */}
      <div className="trust-strip v2-trust-strip v2-trust-slim">
        <div className="container trust-grid v2-trust-grid">
          {hero.trustItems.map((item, idx) => {
            const Icon = TRUST_ICONS[idx % TRUST_ICONS.length];
            return (
              <div key={item.id} className="trust-item v2-trust-item-slim">
                <Icon size={16} color="var(--crimson-bright)" style={{ flexShrink: 0 }} />
                <span className="v2-trust-slim-label">
                  <EditableText path={`hero.trustItems.${idx}.label`} label={`Trust Badge ${idx + 1}`} />
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export { ShieldCheck };
