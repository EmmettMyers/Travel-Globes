import { Camera } from 'lucide-react';
import { GlobeItem, RARITY_META, REGION_META } from '../../data/globes';
import { isMobileViewport } from '../../utils/viewport';
import { GlobePhoto } from '../GlobePhoto';

interface GlobeListItemProps {
  globe: GlobeItem;
  isSelected: boolean;
  onSelect: (globe: GlobeItem) => void;
  onCloseSidebar: () => void;
}

export function GlobeListItem({
  globe,
  isSelected,
  onSelect,
  onCloseSidebar,
}: GlobeListItemProps) {
  const regionMeta = REGION_META[globe.region];
  const rarityMeta = RARITY_META[globe.rarity];

  return (
    <li>
      <button
        type="button"
        className={`globe-row ${isSelected ? 'is-selected' : ''}`}
        onClick={() => {
          onSelect(globe);
          if (isMobileViewport()) {
            onCloseSidebar();
          }
        }}
      >
        <span
          className="globe-row-thumb"
          style={{
            backgroundColor: regionMeta.bg,
            borderColor: regionMeta.border,
            color: regionMeta.color,
          }}
        >
          <GlobePhoto
            src={globe.thumbnail ?? globe.image}
            alt={`${globe.name} travel globe`}
            imgClassName="globe-row-thumb-img"
            spinnerClassName="photo-spinner is-small"
            fallback={<Camera size={14} strokeWidth={1.85} />}
          />
        </span>
        <span className="globe-row-main">
          <span className="globe-row-name">{globe.name}</span>
          <span className="globe-row-sub">{globe.subtitle}</span>
        </span>
        <span
          className="globe-row-rarity"
          style={{
            color: rarityMeta.color,
            backgroundColor: rarityMeta.bg,
            borderColor: rarityMeta.border,
          }}
        >
          {rarityMeta.label}
        </span>
      </button>
    </li>
  );
}
