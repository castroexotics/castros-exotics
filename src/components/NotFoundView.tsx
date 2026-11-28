import React from 'react';
import { ArrowLeft, Compass, Home, MessageCircle } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';
import { SpiderMascot } from './SpiderMascot';

interface NotFoundViewProps {
  missingPath?: string;
  onGoHome: () => void;
  onExploreCatalog: () => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({
  missingPath,
  onGoHome,
  onExploreCatalog,
}) => {
  const { content } = useSiteContent();

  return (
    <section className="section v2-notfound-section" aria-labelledby="v2-notfound-title">
      <div className="container">
        <div className="v2-notfound-card">
          <div className="v2-notfound-mascot" aria-hidden="true">
            <SpiderMascot size={82} mood="curious" round logoUrl={content.brand.logoImage} />
          </div>

          <span className="v2-notfound-code font-mono">ERRORE 404</span>

          <h1 id="v2-notfound-title" className="font-display v2-notfound-title">
            Pagina non trovata nel terrario
          </h1>

          <p className="v2-notfound-desc">
            Il percorso richiesto non esiste più oppure è stato spostato.
            {missingPath ? (
              <>
                {' '}
                (<code className="font-mono v2-notfound-path">{missingPath}</code>)
              </>
            ) : null}{' '}
            Puoi tornare alla Home o esplorare subito le nostre categorie disponibili.
          </p>

          <div className="v2-notfound-actions">
            <button type="button" className="btn btn-primary v2-btn-rounded" onClick={onGoHome}>
              <Home size={16} />
              <span>Torna alla Home</span>
            </button>
            <button type="button" className="btn btn-outline v2-btn-rounded" onClick={onExploreCatalog}>
              <Compass size={16} />
              <span>Esplora le Categorie</span>
            </button>
            <a
              href={`https://wa.me/${content.brand.whatsappDigits}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline v2-btn-rounded"
            >
              <MessageCircle size={16} color="#10b981" />
              <span>Chiedi su WhatsApp</span>
            </a>
          </div>

          <button
            type="button"
            className="v2-notfound-back-link"
            onClick={() => {
              if (window.history.length > 1) {
                window.history.back();
              } else {
                onGoHome();
              }
            }}
          >
            <ArrowLeft size={14} />
            <span>Torna alla pagina precedente</span>
          </button>
        </div>
      </div>
    </section>
  );
};
