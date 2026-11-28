import React, { useEffect, useState } from 'react';
import { ArrowUp, Grid2X2, MessageCircle } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';

export const QuickFloatingBar: React.FC = () => {
  const { content } = useSiteContent();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 460);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <div className="v2-floating-nav" aria-label="Azioni rapide navigazione">
      <button
        type="button"
        className="v2-float-btn"
        title="Torna in cima"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <ArrowUp size={15} />
        <span>Su</span>
      </button>
      <button
        type="button"
        className="v2-float-btn"
        title="Vai al catalogo"
        onClick={() => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })}
      >
        <Grid2X2 size={15} />
        <span>Catalogo</span>
      </button>
      <a
        href={`https://wa.me/${content.brand.whatsappDigits}`}
        target="_blank"
        rel="noreferrer"
        className="v2-float-btn whatsapp"
        title="Scrivi su WhatsApp"
      >
        <MessageCircle size={15} />
        <span>WhatsApp</span>
      </a>
    </div>
  );
};
