import React from 'react';
import { Cookie, ShieldCheck } from 'lucide-react';
import type { LegalTab } from './LegalModal';

interface CookieBannerProps {
  visible: boolean;
  onAccept: (choice: 'accepted' | 'essential') => void;
  onOpenLegal: (tab: LegalTab) => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({ visible, onAccept, onOpenLegal }) => {
  if (!visible) return null;

  return (
    <aside className="v2-cookie-banner" role="dialog" aria-live="polite" aria-label="Informativa Cookie">
      <div className="v2-cookie-body">
        <span className="v2-cookie-icon" aria-hidden="true">
          <Cookie size={18} color="var(--gold)" />
        </span>
        <div className="v2-cookie-text">
          <strong>Solo cookie e dati tecnici essenziali</strong>
          <span>
            Usiamo esclusivamente memoria tecnica locale (preferiti, sessione e meteo spedizioni LAG) e{' '}
            <strong>zero cookie di profilazione</strong>.{' '}
            <button type="button" className="v2-cookie-link" onClick={() => onOpenLegal('cookies')}>
              Cookie Policy
            </button>{' '}
            ·{' '}
            <button type="button" className="v2-cookie-link" onClick={() => onOpenLegal('privacy')}>
              Privacy Policy
            </button>
          </span>
        </div>
      </div>

      <div className="v2-cookie-actions">
        <button
          type="button"
          className="btn btn-outline btn-sm v2-btn-rounded"
          onClick={() => onAccept('essential')}
        >
          Solo tecnici
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm v2-btn-rounded"
          onClick={() => onAccept('accepted')}
        >
          <ShieldCheck size={14} />
          <span>Ho capito</span>
        </button>
      </div>
    </aside>
  );
};
