import React from 'react';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface BreadcrumbBarProps {
  items: BreadcrumbItem[];
  variant?: 'page' | 'modal';
}

export const BreadcrumbBar: React.FC<BreadcrumbBarProps> = ({ items, variant = 'page' }) => {
  if (items.length === 0) return null;

  return (
    <nav
      className={`v2-breadcrumb ${variant === 'modal' ? 'v2-breadcrumb--modal' : ''}`}
      aria-label="Percorso di navigazione"
    >
      <ol className="v2-breadcrumb-list">
        {items.map((item, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === items.length - 1;
          const isClickable = Boolean(item.onClick) && !isLast;

          return (
            <li key={`${item.label}-${idx}`} className="v2-breadcrumb-item">
              {idx > 0 && <ChevronRight size={13} className="v2-breadcrumb-sep" aria-hidden="true" />}
              {isClickable ? (
                <button type="button" className="v2-breadcrumb-link" onClick={item.onClick}>
                  {isFirst && <Home size={13} aria-hidden="true" />}
                  <span>{item.label}</span>
                </button>
              ) : (
                <span className="v2-breadcrumb-current" aria-current={isLast ? 'page' : undefined}>
                  {isFirst && <Home size={13} aria-hidden="true" />}
                  <span>{item.label}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
