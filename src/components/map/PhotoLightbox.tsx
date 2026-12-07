import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GlobeItem } from '../../data/globes';

interface PhotoLightboxProps {
  globe: GlobeItem | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  positionLabel?: string;
}

export function PhotoLightbox({
  globe,
  onClose,
  onPrev,
  onNext,
  positionLabel,
}: PhotoLightboxProps) {
  useEffect(() => {
    if (!globe) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [globe, onClose, onPrev, onNext]);

  if (!globe?.image) return null;

  return createPortal(
    <div
      className="photo-lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${globe.name} full-size photo`}
      onClick={onClose}
    >
      <button
        type="button"
        className="photo-lightbox-close"
        onClick={onClose}
        aria-label="Close full-size photo"
      >
        <X size={20} />
      </button>

      {onPrev && (
        <button
          type="button"
          className="photo-lightbox-nav photo-lightbox-prev"
          onClick={(e) => {
            e.stopPropagation();
            onPrev();
          }}
          aria-label="Previous globe photo"
        >
          <ChevronLeft size={24} />
        </button>
      )}

      {onNext && (
        <button
          type="button"
          className="photo-lightbox-nav photo-lightbox-next"
          onClick={(e) => {
            e.stopPropagation();
            onNext();
          }}
          aria-label="Next globe photo"
        >
          <ChevronRight size={24} />
        </button>
      )}

      <figure
        className="photo-lightbox-content"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={globe.image}
          alt={`${globe.name} travel globe`}
          className="photo-lightbox-img"
        />
        <figcaption className="photo-lightbox-caption">
          <span className="photo-lightbox-title">{globe.name}</span>
          <span className="photo-lightbox-subtitle">
            {globe.subtitle}
            {positionLabel ? ` · ${positionLabel}` : ''}
          </span>
        </figcaption>
      </figure>
    </div>,
    document.body
  );
}
