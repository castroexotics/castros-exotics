import React, { useEffect } from 'react';
import { ArrowRight, Eye, Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import type { Product } from '../data/catalog';
import { PriceDisplay } from './PriceDisplay';
import { getPrestigeTier } from '../utils/prestigeTier';

interface WishlistDrawerProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onRemove: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onShowInCatalog: () => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  open,
  products,
  onClose,
  onRemove,
  onAddToCart,
  onOpenProduct,
  onShowInCatalog,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const totalValue = products.reduce((sum, p) => sum + p.price, 0);

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Preferiti">
      <div className="drawer-panel v2-drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Heart size={19} color="var(--crimson-bright)" fill="var(--crimson-bright)" />
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.22rem' }}>
              I Tuoi Preferiti ({products.length})
            </h2>
          </div>
          <button type="button" className="icon-btn v2-modal-icon-btn" onClick={onClose} aria-label="Chiudi preferiti">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {products.length === 0 ? (
            <div className="v2-empty-panel">
              <div className="v2-empty-icon-ring">
                <Heart size={28} color="var(--crimson-bright)" />
              </div>
              <h3 className="font-display" style={{ margin: '0 0 8px', fontSize: '1.24rem' }}>
                Nessun preferito salvato
              </h3>
              <p style={{ margin: '0 0 20px', fontSize: '0.86rem', color: 'var(--text-secondary)', maxWidth: '300px' }}>
                Tocca il cuore sulle schede di gechi, migali o substrati per tenerli salvati e confrontarli quando vuoi.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm v2-btn-rounded"
                onClick={() => {
                  onClose();
                  document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Esplora il Catalogo <ArrowRight size={14} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {products.map((product) => {
                const tier = getPrestigeTier(product.price);
                return (
                  <div key={product.id} className={`v2-wish-item v2-tier-${tier}`}>
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      className="v2-wish-thumb"
                      onClick={() => {
                        onClose();
                        onOpenProduct(product);
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <div style={{ minWidth: 0 }}>
                          <div className="v2-wish-cat font-mono">{product.categoryLabel}</div>
                          <h4
                            className="v2-wish-title"
                            onClick={() => {
                              onClose();
                              onOpenProduct(product);
                            }}
                          >
                            {product.name}
                          </h4>
                          <div className="v2-wish-sci">{product.scientificName}</div>
                        </div>
                        <button
                          type="button"
                          className="v2-wish-remove-btn"
                          onClick={() => onRemove(product)}
                          aria-label={`Rimuovi ${product.name} dai preferiti`}
                          title="Rimuovi dai preferiti"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <div className="v2-wish-actions">
                        <PriceDisplay amount={product.price} size="sm" fromPrefix={Boolean(product.variants?.length)} />
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm v2-btn-rounded"
                            style={{ padding: '5px 9px', fontSize: '0.72rem' }}
                            onClick={() => {
                              onClose();
                              onOpenProduct(product);
                            }}
                          >
                            <Eye size={12} /> Scheda
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm v2-btn-rounded"
                            style={{ padding: '5px 10px', fontSize: '0.72rem' }}
                            onClick={() => onAddToCart(product)}
                          >
                            <ShoppingBag size={12} /> Aggiungi
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {products.length > 0 && (
          <div className="drawer-footer">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginBottom: '12px',
                fontSize: '0.86rem',
                color: 'var(--text-secondary)',
              }}
            >
              <span>Valore lista preferiti</span>
              <PriceDisplay amount={totalValue} size="md" />
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm v2-btn-rounded"
                style={{ flex: 1 }}
                onClick={() => {
                  onClose();
                  onShowInCatalog();
                }}
              >
                Vedi nel Catalogo
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm v2-btn-rounded"
                style={{ flex: 1 }}
                onClick={() => {
                  products.forEach((p) => onAddToCart(p));
                  onClose();
                }}
              >
                <ShoppingBag size={14} /> Tutti al Carrello
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
