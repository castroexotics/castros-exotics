import React from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import type { Product } from '../data/catalog';
import { useSiteContent } from '../context/SiteContentContext';
import { EditableImageButton, EditableText } from './EditableHelpers';
import { PriceDisplay } from './PriceDisplay';
import { ProgressiveImage } from './ProgressiveImage';
import { getPrestigeTier } from '../utils/prestigeTier';

interface SubstratesBannerProps {
  substrates: Product[];
  onQuickAdd: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onViewAllSubstrates: () => void;
}

export const SubstratesBanner: React.FC<SubstratesBannerProps> = ({
  substrates,
  onQuickAdd,
  onOpenProduct,
  onViewAllSubstrates,
}) => {
  const { content } = useSiteContent();
  const { substratesBanner } = content;

  return (
    <section id="substrati" className="section section-crimson-ambient">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="eyebrow">
              <EditableText path="substratesBanner.eyebrow" label="Substrati Eyebrow" />
            </span>
            <h2 className="section-title">
              <EditableText path="substratesBanner.title" label="Substrati Titolo" />
            </h2>
          </div>
          <button type="button" className="btn btn-outline btn-sm v2-btn-rounded" onClick={onViewAllSubstrates}>
            <EditableText path="substratesBanner.ctaLabel" label="CTA Substrati" /> <ArrowRight size={15} />
          </button>
        </div>

        <div className="substrates-grid">
          <div className="substrates-visual">
            <ProgressiveImage src={substratesBanner.visualImage} alt={substratesBanner.visualAlt} />
            <div className="substrates-visual-scrim" />
            <EditableImageButton
              path="substratesBanner.visualImage"
              label="Immagine Banner Substrati"
              position="top-right"
            />
            <div className="substrates-visual-inner">
              <span className="bento-tag v2-bento-tag">
                <EditableText path="substratesBanner.visualTag" label="Tag Visual Substrati" />
              </span>
              <h3 className="font-display" style={{ margin: '0 0 10px', fontSize: '2.05rem', lineHeight: 1.06 }}>
                <EditableText path="substratesBanner.visualTitle" label="Titolo Visual Substrati" />
              </h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem', maxWidth: '460px' }}>
                <EditableText path="substratesBanner.visualDesc" label="Descrizione Visual Substrati" multiline />
              </p>
            </div>
          </div>

          <div className="substrates-cards">
            {substrates.slice(0, 4).map((item) => (
              <div key={item.id} className={`mini-sub-card v2-mini-sub-card v2-tier-${getPrestigeTier(item.price)}`}>
                <div className="mini-sub-top">
                  <img
                    src={item.image}
                    alt={item.name}
                    width={64}
                    height={64}
                    className="mini-sub-thumb v2-mini-sub-thumb"
                    loading="lazy"
                    decoding="async"
                    style={{ cursor: 'pointer' }}
                    onClick={() => onOpenProduct(item)}
                  />
                  <div>
                    <div className="product-cat-label">{item.badges[0] || 'FORMULA CASTRO’S'}</div>
                    <h4
                      className="font-display"
                      style={{ margin: '4px 0 0', fontSize: '1.02rem', lineHeight: 1.2, cursor: 'pointer' }}
                      onClick={() => onOpenProduct(item)}
                    >
                      {item.name}
                    </h4>
                  </div>
                </div>
                <p className="v2-mini-sub-desc">
                  {item.shortDescription}
                </p>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  <PriceDisplay amount={item.price} size="md" />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm v2-btn-rounded"
                    onClick={() => onQuickAdd(item)}
                  >
                    <Plus size={14} /> Aggiungi
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
