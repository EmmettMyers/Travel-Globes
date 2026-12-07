import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { GlobeItem } from '../../data/globes';

interface PhotoLightboxProps {
  globe: GlobeItem | null;
  onClose: () => void;
}

export function PhotoLightbox({ globe, onClose }: PhotoLightboxProps) {
  useEffect(() => {
    if (!globe) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [globe, onClose]);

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
          <span className="photo-lightbox-subtitle">{globe.subtitle}</span>
        </figcaption>
      </figure>
    </div>,
    document.body
  );
}
