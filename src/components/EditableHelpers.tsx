import React from 'react';
import { ImagePlus, Pencil } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';

export function renderWithCrimsonX(text: string): React.ReactNode {
  const idx = text.search(/e[xX]otic/i);
  if (idx === -1) return text;
  const xPos = idx + 1;
  return (
    <>
      {text.slice(0, xPos)}
      <span className="crimson-x">{text[xPos]}</span>
      {text.slice(xPos + 1)}
    </>
  );
}

interface EditableTextProps {
  path: string;
  label: string;
  multiline?: boolean;
  crimsonX?: boolean;
  fallback?: string;
}

export const EditableText: React.FC<EditableTextProps> = ({
  path,
  label,
  multiline = false,
  crimsonX = false,
  fallback = '',
}) => {
  const { isDev, visualMode, getByPath, openQuickTextEdit } = useSiteContent();
  const raw = getByPath(path);
  const text = typeof raw === 'string' ? raw : fallback;
  const rendered = crimsonX ? renderWithCrimsonX(text) : text;

  if (!isDev || !visualMode) {
    return <>{rendered}</>;
  }

  return (
    <span
      className="dev-editable-text"
      title={`Clicca per modificare: ${label}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openQuickTextEdit({ path, label, multiline });
      }}
    >
      {rendered}
      <span className="dev-editable-chip" aria-hidden="true">
        <Pencil size={10} />
      </span>
    </span>
  );
};

interface EditableImageButtonProps {
  path: string;
  label: string;
  position?: 'top-right' | 'bottom-right' | 'center' | 'top-left';
  compact?: boolean;
}

export const EditableImageButton: React.FC<EditableImageButtonProps> = ({
  path,
  label,
  position = 'top-right',
  compact = false,
}) => {
  const { isDev, visualMode, getByPath, setByPath, openImagePicker } = useSiteContent();

  if (!isDev || !visualMode) return null;

  const currentUrl = String(getByPath(path) ?? '');

  return (
    <button
      type="button"
      className={`dev-img-edit-btn dev-img-pos-${position} ${compact ? 'compact' : ''}`}
      title={`Cambia immagine: ${label}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openImagePicker({
          label,
          currentUrl,
          onSelect: (newUrl) => setByPath(path, newUrl),
        });
      }}
    >
      <ImagePlus size={compact ? 12 : 14} />
      {!compact && <span>Cambia Foto</span>}
    </button>
  );
};
