import React from 'react';
import { AlertTriangle, Home, MessageCircle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Errore imprevisto nel caricamento della pagina.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[CastroErrorBoundary]', error, errorInfo?.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    try {
      window.history.replaceState(null, '', '/');
    } catch {
      /* ignore */
    }
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="v2-error-boundary-screen" role="alert">
        <div className="v2-error-boundary-card">
          <div className="v2-error-boundary-icon" aria-hidden="true">
            <AlertTriangle size={28} color="#ff4b4b" />
          </div>
          <span className="eyebrow" style={{ marginBottom: '6px' }}>
            CASTRO&apos;S EXOTICS · RIPRISTINO PAGINA
          </span>
          <h1 className="font-display" style={{ margin: '0 0 10px', fontSize: '1.7rem', color: '#ffffff' }}>
            Qualcosa è andato storto
          </h1>
          <p style={{ margin: '0 0 22px', color: '#a1a1aa', fontSize: '0.94rem', lineHeight: 1.6 }}>
            Si è verificato un errore temporaneo durante la visualizzazione di questa sezione. Nessun dato è andato
            perso: ricarica la pagina per continuare la navigazione.
          </p>

          <div className="v2-error-boundary-actions">
            <button type="button" className="btn btn-primary v2-btn-rounded" onClick={this.handleReload}>
              <RefreshCw size={16} />
              <span>Ricarica pagina</span>
            </button>
            <button type="button" className="btn btn-outline v2-btn-rounded" onClick={this.handleGoHome}>
              <Home size={16} />
              <span>Torna alla Home</span>
            </button>
            <a
              href="https://wa.me/393889986430"
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline v2-btn-rounded"
            >
              <MessageCircle size={16} color="#10b981" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    );
  }
}
