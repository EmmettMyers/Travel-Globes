import { Camera, Maximize2 } from 'lucide-react';
import { GlobeItem, RARITY_META } from '../../data/globes';
import { GlobePhoto } from '../GlobePhoto';

interface GlobePopupProps {
  globe: GlobeItem;
  onOpenLightbox: (globe: GlobeItem) => void;
}

export function GlobePopup({ globe, onOpenLightbox }: GlobePopupProps) {
  const rarityMeta = RARITY_META[globe.rarity];

  const fallback = (
    <div className="popup-photo-placeholder">
      <Camera size={22} strokeWidth={1.75} />
      <span className="placeholder-label">Globe photo placeholder</span>
    </div>
  );

  return (
    <div className="popup-card">
      <div className="popup-photo-slot">
        {globe.image ? (
          <button
            type="button"
            className="popup-photo-btn"
            onClick={(e) => {
              e.stopPropagation();
              onOpenLightbox(globe);
            }}
            aria-label={`View full-size photo of ${globe.name}`}
          >
            <GlobePhoto
              src={globe.image}
              alt={`${globe.name} travel globe`}
              imgClassName="popup-photo-img"
              fallback={fallback}
            >
              {(loaded) =>
                loaded && (
                  <span className="popup-photo-zoom-hint" aria-hidden="true">
                    <Maximize2 size={13} />
                  </span>
                )
              }
            </GlobePhoto>
          </button>
        ) : (
          fallback
        )}
      </div>

      <div className="popup-body">
        <h3 className="popup-title">{globe.name}</h3>
        <p className="popup-subtitle">{globe.subtitle}</p>

        <div className="popup-fields">
          <div className="popup-field">
            <span className="popup-field-label">Rarity</span>
            <span className="popup-field-value" style={{ color: rarityMeta.color }}>
              {rarityMeta.label}
            </span>
          </div>
          <div className="popup-field">
            <span className="popup-field-label">Region</span>
            <span className="popup-field-value">{globe.region}</span>
          </div>
          <div className="popup-field">
            <span className="popup-field-label">Type</span>
            <span className="popup-field-value">{globe.category}</span>
          </div>
          <div className="popup-field">
            <span className="popup-field-label">Size</span>
            <span className="popup-field-value">{globe.size}</span>
          </div>
          <div className="popup-field">
            <span className="popup-field-label">Coordinates</span>
            <span className="popup-field-value popup-field-coords">
              {Math.abs(globe.lat).toFixed(2)}°{globe.lat >= 0 ? 'N' : 'S'},{' '}
              {Math.abs(globe.lng).toFixed(2)}°{globe.lng >= 0 ? 'E' : 'W'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
