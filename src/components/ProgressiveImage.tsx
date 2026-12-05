import React, { useEffect, useRef, useState } from 'react';

interface ProgressiveImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'loading' | 'decoding'> {
  src: string;
  alt: string;
  /** Set true ONLY for the primary above-the-fold LCP image */
  priority?: boolean;
  /** Optional class applied to the shimmer skeleton overlay */
  skeletonClassName?: string;
}

/**
 * Core Web Vitals-friendly image component:
 * - Defaults to `loading="lazy"` + `decoding="async"` for below-the-fold media
 * - Uses `loading="eager"` + `fetchPriority="high"` when `priority` is true (Hero LCP)
 * - Displays an obsidian shimmer skeleton until decoded, fading in smoothly with 0 CLS
 */
export const ProgressiveImage: React.FC<ProgressiveImageProps> = ({
  src,
  alt,
  className = '',
  priority = false,
  skeletonClassName = '',
  onLoad,
  onError,
  ...rest
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  return (
    <>
      {!loaded && (
        <span
          className={`v2-img-skeleton ${skeletonClassName}`}
          aria-hidden="true"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        className={`${className} v2-progressive-img ${loaded ? 'is-loaded' : ''}`.trim()}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          setLoaded(true);
          onError?.(e);
        }}
        {...rest}
      />
    </>
  );
};

interface ProductGridSkeletonProps {
  count?: number;
  label?: string;
}

/**
 * Elegant obsidian shimmer skeleton cards matching exact ProductCard proportions (zero CLS).
 */
export const ProductGridSkeleton: React.FC<ProductGridSkeletonProps> = ({
  count = 6,
  label = 'Caricamento catalogo prodotti...',
}) => {
  return (
    <div className="container" style={{ paddingTop: '24px', paddingBottom: '48px' }}>
      <div className="product-grid v2-product-grid" role="status" aria-busy="true" aria-label={label}>
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="product-card v2-product-card v2-skeleton-card" aria-hidden="true">
            <div className="v2-skeleton-media v2-img-skeleton" />
            <div className="v2-skeleton-body">
              <div className="v2-skeleton-row">
                <span className="v2-skeleton-pill v2-img-skeleton" style={{ width: '78px' }} />
                <span className="v2-skeleton-pill v2-img-skeleton" style={{ width: '88px' }} />
              </div>
              <div className="v2-skeleton-line v2-img-skeleton" style={{ width: '82%', height: '18px' }} />
              <div className="v2-skeleton-line v2-img-skeleton" style={{ width: '56%', height: '13px' }} />
              <div className="v2-skeleton-care v2-img-skeleton" />
              <div className="v2-skeleton-footer">
                <span className="v2-skeleton-line v2-img-skeleton" style={{ width: '68px', height: '22px' }} />
                <span className="v2-skeleton-pill v2-img-skeleton" style={{ width: '98px', height: '34px' }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Compact dark shimmer placeholder for lazy-loaded below-the-fold homepage sections.
 */
export const SectionSkeleton: React.FC<{ height?: number; label?: string }> = ({
  height = 320,
  label = 'Caricamento sezione...',
}) => (
  <div className="section" role="status" aria-busy="true" aria-label={label}>
    <div className="container">
      <div className="v2-section-skeleton-box v2-img-skeleton" style={{ minHeight: `${height}px` }} />
    </div>
  </div>
);
