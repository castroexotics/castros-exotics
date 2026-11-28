import React from 'react';
import { Grid2X2, Home, MessageCircle, Search, ShoppingBag } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';

interface MobileBottomNavProps {
  activeSection: string;
  cartCount: number;
  onOpenSearch: () => void;
  onOpenCart: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeSection,
  cartCount,
  onOpenSearch,
  onOpenCart,
}) => {
  const { content } = useSiteContent();

  return (
    <nav className="v2-mobile-bottom-nav" aria-label="Navigazione rapida mobile">
      <button
        type="button"
        className={`v2-mbn-item ${activeSection === '' ? 'active' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <Home size={19} />
        <span>Home</span>
      </button>

      <button
        type="button"
        className={`v2-mbn-item ${activeSection === 'catalogo' ? 'active' : ''}`}
        onClick={() => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })}
      >
        <Grid2X2 size={19} />
        <span>Catalogo</span>
      </button>

      <button type="button" className="v2-mbn-item" onClick={onOpenSearch}>
        <Search size={19} />
        <span>Cerca</span>
      </button>

      <button type="button" className="v2-mbn-item v2-mbn-cart" onClick={onOpenCart}>
        <span className="v2-mbn-icon-wrap">
          <ShoppingBag size={19} />
          {cartCount > 0 && <span className="v2-mbn-badge">{cartCount}</span>}
        </span>
        <span>Carrello</span>
      </button>

      <a
        href={`https://wa.me/${content.brand.whatsappDigits}`}
        target="_blank"
        rel="noreferrer"
        className="v2-mbn-item whatsapp"
      >
        <MessageCircle size={19} />
        <span>Chat</span>
      </a>
    </nav>
  );
};
