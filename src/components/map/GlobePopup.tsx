import { Camera, Maximize2 } from 'lucide-react';
import {
  CATEGORY_META,
  GlobeItem,
  RARITY_META,
  REGION_META,
} from '../../data/globes';
import { GlobePhoto } from '../GlobePhoto';

interface GlobePopupProps {
  globe: GlobeItem;
  onOpenLightbox: (globe: GlobeItem) => void;
}

export function GlobePopup({ globe, onOpenLightbox }: GlobePopupProps) {
  const regionMeta = REGION_META[globe.region];
  const categoryMeta = CATEGORY_META[globe.category];
  const rarityMeta = RARITY_META[globe.rarity];

  const fallback = (
    <div className="popup-photo-placeholder" style={{ color: regionMeta.color }}>
      <Camera size={22} strokeWidth={1.75} />
      <span className="placeholder-label">Globe photo placeholder</span>
    </div>
  );

  return (
    <div className="popup-card">
      <div
        className="popup-photo-slot"
        style={{
          backgroundColor: regionMeta.bg,
          borderColor: regionMeta.border,
        }}
      >
        {globe.image ? (
          <button
            type="button"
            className="popup-photo-btn"
            style={{ color: regionMeta.color }}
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
        <div className="popup-badges">
          <span
            className="popup-pill"
            style={{
              color: regionMeta.color,
              backgroundColor: regionMeta.bg,
              borderColor: regionMeta.border,
            }}
          >
            {globe.region}
          </span>
          <span
            className="popup-pill"
            style={{
              color: categoryMeta.color,
              backgroundColor: categoryMeta.bg,
              borderColor: categoryMeta.border,
            }}
          >
            {globe.category}
          </span>
        </div>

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
