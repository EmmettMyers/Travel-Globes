import { useState } from 'react';
import { ChevronDown, Map as MapIcon } from 'lucide-react';
import { RARITIES, RARITY_META } from '../../data/globes';
import { LegendCategoryGlyph } from './mapIcons';

interface MapLegendProps {
  isDark: boolean;
}

export function MapLegend({ isDark }: MapLegendProps) {
  const [minimized, setMinimized] = useState(false);

  return (
    <div
      className={`map-legend ${isDark ? 'is-dark' : ''} ${
        minimized ? 'is-minimized' : ''
      }`}
    >
      <button
        type="button"
        className="legend-header"
        onClick={() => setMinimized((prev) => !prev)}
        aria-expanded={!minimized}
        aria-controls="map-legend-body"
        title={minimized ? 'Expand legend' : 'Minimize legend'}
      >
        <span className="legend-title">
          <MapIcon size={13} />
          Legend
        </span>
        <ChevronDown size={14} className="legend-toggle-chevron" />
      </button>

      {!minimized && (
        <div id="map-legend-body">
          <div className="legend-items">
            <div className="legend-row">
              {RARITIES.slice(0, 2).map((rarity) => (
                <div key={rarity} className="legend-item">
                  <span
                    className="legend-dot"
                    style={{ backgroundColor: RARITY_META[rarity].color }}
                  />
                  <span>{RARITY_META[rarity].label}</span>
                </div>
              ))}
            </div>
            <div className="legend-row">
              {RARITIES.slice(2).map((rarity) => (
                <div key={rarity} className="legend-item">
                  <span
                    className="legend-dot"
                    style={{ backgroundColor: RARITY_META[rarity].color }}
                  />
                  <span>{RARITY_META[rarity].label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="legend-shapes">
            <div className="legend-shapes-row">
              {(['City', 'State', 'Country'] as const).map((category) => (
                <span key={category} className="shape-hint">
                  <LegendCategoryGlyph category={category} />
                  <span>{category}</span>
                </span>
              ))}
            </div>
            <div className="legend-shapes-row">
              <span className="shape-hint">
                <LegendCategoryGlyph category="Landmark" />
                <span>Landmark</span>
              </span>
              <span className="shape-hint">
                <span className="legend-num-badge">#</span>
                <span>Multiple</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
