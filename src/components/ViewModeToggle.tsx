import { LayoutGrid, Map as MapIcon } from 'lucide-react';

export type ViewMode = 'map' | 'gallery';

interface ViewModeToggleProps {
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
}

export function ViewModeToggle({
  viewMode,
  onChangeViewMode,
}: ViewModeToggleProps) {
  return (
    <div
      className="control-group view-mode-toggle"
      role="group"
      aria-label="Switch between map and gallery view"
    >
      <button
        type="button"
        className={`map-ctrl-btn ${viewMode === 'map' ? 'is-active' : ''}`}
        onClick={() => onChangeViewMode('map')}
        aria-pressed={viewMode === 'map'}
        aria-label="Map view"
        title="Map view"
      >
        <MapIcon size={14} />
        <span>Map</span>
      </button>
      <button
        type="button"
        className={`map-ctrl-btn ${viewMode === 'gallery' ? 'is-active' : ''}`}
        onClick={() => onChangeViewMode('gallery')}
        aria-pressed={viewMode === 'gallery'}
        aria-label="Gallery view"
        title="Gallery view"
      >
        <LayoutGrid size={14} />
        <span>Gallery</span>
      </button>
    </div>
  );
}
