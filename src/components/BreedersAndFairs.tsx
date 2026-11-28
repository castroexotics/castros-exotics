import React from 'react';
import { CalendarCheck, CheckCircle2, ExternalLink, MapPin, PenLine, Play, Star } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';
import { EditableText } from './EditableHelpers';

interface BreedersAndFairsProps {
  onBookFair: (fairName: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export const BreedersAndFairs: React.FC<BreedersAndFairsProps> = ({ onBookFair }) => {
  const { content } = useSiteContent();
  const { brand, fairs, reviews } = content;

  return (
    <>
      <section id="fiere" className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">
                <EditableText path="fairsSection.eyebrow" label="Fiere Eyebrow" />
              </span>
              <h2 className="section-title">
                <EditableText path="fairsSection.title" label="Fiere Titolo" />
              </h2>
            </div>
            <p className="section-subtitle">
              <EditableText path="fairsSection.subtitle" label="Fiere Sottotitolo" multiline />
            </p>
          </div>

          <div className="fairs-grid">
            {fairs.map((fair, idx) => (
              <div key={fair.id} className={`fair-card v2-fair-card ${fair.highlight ? 'highlight' : ''}`}>
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '12px',
                    }}
                  >
                    <span className={`badge v2-fair-badge ${fair.highlight ? 'badge-crimson' : ''}`}>
                      {fair.status === 'open'
                        ? 'PRENOTAZIONI APERTE'
                        : fair.status === 'international'
                        ? 'EU EXPO'
                        : 'IN PROGRAMMA'}
                    </span>
                    <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                      <EditableText path={`fairs.${idx}.date`} label={`Data Fiera ${fair.name}`} />
                    </span>
                  </div>

                  <h3 className="font-display" style={{ margin: '0 0 6px', fontSize: '1.48rem' }}>
                    <EditableText path={`fairs.${idx}.name`} label={`Nome Fiera ${idx + 1}`} />
                  </h3>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.8rem',
                      color: 'var(--crimson-bright)',
                      marginBottom: '12px',
                    }}
                  >
                    <MapPin size={14} />
                    <span>
                      <EditableText path={`fairs.${idx}.location`} label={`Luogo Fiera ${fair.name}`} />
                    </span>
                  </div>
                  <p style={{ margin: '0 0 20px', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    <EditableText path={`fairs.${idx}.description`} label={`Descrizione Fiera ${fair.name}`} multiline />
                  </p>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm btn-full v2-btn-rounded ${fair.highlight ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => onBookFair(`${fair.name} (${fair.date})`)}
                >
                  <CalendarCheck size={15} />
                  Prenota per {fair.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="recensioni" className="section section-dark-alt">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">
                <EditableText path="reviewsSection.eyebrow" label="Recensioni Eyebrow" />
              </span>
              <h2 className="section-title">
                Eccellente {Number(brand.rating).toFixed(1)} / 5 su Google
              </h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div className="v2-google-score-pill">
                <div style={{ display: 'flex', gap: '3px' }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={15} fill="var(--gold)" color="var(--gold)" />
                  ))}
                </div>
                <span className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                  <EditableText path="reviewsSection.subtitleBadge" label="Badge Recensioni" />
                </span>
              </div>
              <a
                href={
                  brand.googleReviewsUrl ||
                  "https://www.google.com/maps/place/Castro's+Exotics/@41.29085,12.71216,6z/data=!4m8!3m7!1s0x132cef5dfafccaf7:0x6a9e45389996e776!8m2!3d41.29085!4d12.71216!9m1!1b1!16s%2Fg%2F11x0l41dnl"
                }
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm v2-btn-rounded"
              >
                <PenLine size={14} /> Scrivi una recensione su Google <ExternalLink size={12} />
              </a>
            </div>
          </div>

          <div className="reviews-grid v2-reviews-real-grid">
            {reviews.map((rev, idx) => {
              const starCount = Math.max(1, Math.min(5, Math.round(rev.rating)));
              return (
                <article key={rev.id} className="review-card v2-review-card">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                      <div style={{ display: 'flex', gap: '3px' }} aria-label={`${starCount} su 5 stelle`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            size={14}
                            fill={n <= starCount ? 'var(--gold)' : 'none'}
                            color={n <= starCount ? 'var(--gold)' : 'rgba(255,255,255,0.22)'}
                          />
                        ))}
                      </div>
                      <span className="v2-verified-tag">
                        <CheckCircle2 size={11} /> Google · {rev.date}
                      </span>
                    </div>
                    <p style={{ margin: '0 0 18px', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                      &ldquo;
                      <EditableText path={`reviews.${idx}.text`} label={`Testo Recensione ${rev.author}`} multiline />
                      &rdquo;
                    </p>
                  </div>
                  <div className="v2-review-author-row">
                    <div className="v2-review-avatar">{getInitials(rev.author)}</div>
                    <div style={{ minWidth: 0 }}>
                      <div className="font-display" style={{ fontSize: '0.98rem' }}>
                        <EditableText path={`reviews.${idx}.author`} label={`Autore Recensione ${idx + 1}`} />
                      </div>
                      <div className="font-mono" style={{ fontSize: '0.67rem', color: 'var(--crimson-bright)' }}>
                        <EditableText path={`reviews.${idx}.verifiedItem`} label={`Dettaglio Recensione ${rev.author}`} />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="youtube-strip v2-youtube-strip">
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <div className="v2-yt-icon">
                <Play size={22} fill="#ffffff" color="#ffffff" />
              </div>
              <div>
                <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--crimson-bright)' }}>
                  <EditableText path="youtubeStrip.eyebrow" label="YouTube Eyebrow" />
                </span>
                <h3 className="font-display" style={{ margin: '4px 0 4px', fontSize: '1.42rem' }}>
                  <EditableText path="youtubeStrip.title" label="YouTube Titolo" />
                </h3>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  <EditableText path="youtubeStrip.desc" label="YouTube Descrizione" multiline />
                </p>
              </div>
            </div>

            <a
              href={brand.socials.youtube}
              target="_blank"
              rel="noreferrer"
              className="btn btn-white btn-sm v2-btn-rounded"
            >
              <EditableText path="youtubeStrip.ctaLabel" label="YouTube CTA" /> <ExternalLink size={15} />
            </a>
          </div>
        </div>
      </section>
    </>
  );
};
