import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, FolderOpen, Image as ImageIcon, Link2, RefreshCw, Search, Upload, X } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';

export interface ProjectAsset {
  url: string;
  name: string;
  folder: string;
  size: number;
  mtimeMs: number;
}

export const MediaPickerModal: React.FC = () => {
  const { imagePicker, closeImagePicker, fetchMediaAssets, uploadMediaFile } = useSiteContent();
  const [assets, setAssets] = useState<ProjectAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [folderFilter, setFolderFilter] = useState<'all' | 'uploads' | 'products' | 'categories' | 'root'>('all');
  const [search, setSearch] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchMediaAssets();
      setAssets(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore caricamento media');
    } finally {
      setLoading(false);
    }
  }, [fetchMediaAssets]);

  useEffect(() => {
    if (imagePicker) {
      setManualUrl(imagePicker.currentUrl);
      setSearch('');
      setError(null);
      void loadAssets();
    }
  }, [imagePicker, loadAssets]);

  useEffect(() => {
    if (!imagePicker) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeImagePicker();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [imagePicker, closeImagePicker]);

  const handleUploadFile = async (file: File) => {
    if (!imagePicker) return;
    setUploading(true);
    setError(null);
    try {
      const res = await uploadMediaFile(file);
      if (!res.ok || !res.url) {
        throw new Error(res.error || 'Errore durante il caricamento');
      }
      imagePicker.onSelect(res.url);
      closeImagePicker();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore upload');
    } finally {
      setUploading(false);
    }
  };

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (folderFilter !== 'all' && a.folder !== folderFilter) return false;
      if (q && !a.name.toLowerCase().includes(q) && !a.url.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [assets, folderFilter, search]);

  if (!imagePicker) return null;

  return (
    <div className="dev-modal-backdrop" onClick={closeImagePicker} role="dialog" aria-modal="true" aria-label="Media Picker">
      <div className="dev-modal-panel dev-media-modal" onClick={(e) => e.stopPropagation()}>
        <div className="dev-modal-header">
          <div>
            <span className="dev-pill-badge">DEV MEDIA MANAGER</span>
            <h3 className="font-display" style={{ margin: '6px 0 0', fontSize: '1.25rem' }}>
              {imagePicker.label}
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={closeImagePicker} aria-label="Chiudi">
            <X size={18} />
          </button>
        </div>

        <div className="dev-modal-body">
          {/* Upload Dropzone */}
          <div
            className={`dev-dropzone ${dragOver ? 'drag-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleUploadFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUploadFile(file);
                e.target.value = '';
              }}
            />
            <Upload size={22} color="var(--crimson-bright)" />
            <div>
              <strong>{uploading ? 'Caricamento in corso...' : 'Carica una nuova immagine dal PC'}</strong>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Trascina qui un file (JPG, PNG, WEBP, AVIF) oppure clicca per sfogliare — verrà salvato in{' '}
                <code className="font-mono">public/assets/uploads/</code>
              </div>
            </div>
          </div>

          {error && <div className="dev-alert-error">{error}</div>}

          {/* Manual URL / Path */}
          <form
            className="dev-url-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualUrl.trim()) return;
              imagePicker.onSelect(manualUrl.trim());
              closeImagePicker();
            }}
          >
            <Link2 size={16} color="var(--text-muted)" />
            <input
              type="text"
              className="field-input"
              style={{ flex: 1 }}
              placeholder="Oppure incolla URL immagine (https://... o /assets/...)"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Check size={14} /> Usa Percorso
            </button>
          </form>

          {/* Existing Project Assets Library */}
          <div className="dev-media-toolbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <FolderOpen size={15} color="var(--crimson-bright)" />
              <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                LIBRERIA PROGETTO ({filteredAssets.length})
              </span>
              {(['all', 'uploads', 'products', 'root'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`chip ${folderFilter === f ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                  onClick={() => setFolderFilter(f)}
                >
                  {f === 'all' ? 'Tutte' : f === 'uploads' ? 'Caricate' : f === 'products' ? 'Prodotti' : 'Generali'}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div className="search-input-wrap" style={{ width: '210px' }}>
                <Search size={14} />
                <input
                  type="search"
                  className="field-input"
                  style={{ height: '34px', fontSize: '0.8rem' }}
                  placeholder="Filtra nome file..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <button type="button" className="icon-btn" style={{ height: '34px', width: '34px' }} onClick={() => void loadAssets()} title="Aggiorna libreria">
                <RefreshCw size={14} className={loading ? 'dev-spin' : undefined} />
              </button>
            </div>
          </div>

          <div className="dev-media-grid">
            {filteredAssets.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '28px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <ImageIcon size={28} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                <div>Nessuna immagine trovata in questa cartella.</div>
              </div>
            ) : (
              filteredAssets.map((asset) => {
                const isSelected = asset.url === imagePicker.currentUrl;
                return (
                  <button
                    key={asset.url}
                    type="button"
                    className={`dev-media-tile ${isSelected ? 'selected' : ''}`}
                    onClick={() => {
                      imagePicker.onSelect(asset.url);
                      closeImagePicker();
                    }}
                    title={asset.url}
                  >
                    <div className="dev-media-thumb-wrap">
                      <img src={asset.url} alt={asset.name} loading="lazy" />
                      {isSelected && (
                        <span className="dev-media-selected-tag">
                          <Check size={12} /> Attiva
                        </span>
                      )}
                    </div>
                    <div className="dev-media-meta">
                      <span className="dev-media-name">{asset.name}</span>
                      <span className="dev-media-size">{Math.max(1, Math.round(asset.size / 1024))} KB</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
