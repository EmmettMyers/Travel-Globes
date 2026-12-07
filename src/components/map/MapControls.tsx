import { Globe2 } from 'lucide-react';
import { ViewMode, ViewModeToggle } from '../ViewModeToggle';
import { UsSilhouetteIcon } from './mapIcons';

interface MapControlsProps {
  onTriggerView: (type: 'us' | 'world') => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
}

export function MapControls({
  onTriggerView,
  viewMode,
  onChangeViewMode,
}: MapControlsProps) {
  return (
    <div className="map-floating-controls">
      <div className="control-group" role="group" aria-label="Quick map views">
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={() => onTriggerView('us')}
          aria-label="Center on United States"
          title="Center on United States"
        >
          <UsSilhouetteIcon />
          <span>US</span>
        </button>
        <span className="control-group-divider" aria-hidden="true" />
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={() => onTriggerView('world')}
          aria-label="Show World View"
          title="Show World View (includes London, Germany, Hong Kong & Maui)"
        >
          <Globe2 size={14} />
          <span>World</span>
        </button>
      </div>

      <ViewModeToggle
        viewMode={viewMode}
        onChangeViewMode={onChangeViewMode}
      />
    </div>
  );
}
