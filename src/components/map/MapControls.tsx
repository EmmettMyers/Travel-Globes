import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe2, Layers } from 'lucide-react';
import { MapTheme, TILE_LAYERS } from './mapConfig';
import { UsSilhouetteIcon } from './mapIcons';

interface MapControlsProps {
  mapTheme: MapTheme;
  onSelectTheme: (theme: MapTheme) => void;
  onTriggerView: (type: 'us' | 'world') => void;
}

const THEME_KEYS: MapTheme[] = ['atlas', 'clean', 'streets', 'satellite'];

export function MapControls({
  mapTheme,
  onSelectTheme,
  onTriggerView,
}: MapControlsProps) {
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const styleDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!styleMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        styleDropdownRef.current &&
        !styleDropdownRef.current.contains(e.target as Node)
      ) {
        setStyleMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStyleMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [styleMenuOpen]);

  return (
    <div className="map-floating-controls">
      <div className="control-group" role="group" aria-label="Quick map views">
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={() => onTriggerView('us')}
          title="Center on United States"
        >
          <UsSilhouetteIcon />
          <span>US</span>
        </button>
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={() => onTriggerView('world')}
          title="Show World View (includes London, Germany, Hong Kong & Maui)"
        >
          <Globe2 size={14} />
          <span>World</span>
        </button>
      </div>

      <div className="style-dropdown" ref={styleDropdownRef}>
        <button
          type="button"
          className={`style-dropdown-trigger ${styleMenuOpen ? 'is-open' : ''}`}
          onClick={() => setStyleMenuOpen((open) => !open)}
          aria-haspopup="menu"
          aria-expanded={styleMenuOpen}
          title="Change map style"
        >
          <Layers size={14} />
          <span>{TILE_LAYERS[mapTheme].label}</span>
          <ChevronDown size={14} className="dropdown-chevron" />
        </button>

        {styleMenuOpen && (
          <div className="style-dropdown-menu" role="menu" aria-label="Map style">
            {THEME_KEYS.map((themeKey) => {
              const isActive = mapTheme === themeKey;
              return (
                <button
                  key={themeKey}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  className={`style-dropdown-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => {
                    onSelectTheme(themeKey);
                    setStyleMenuOpen(false);
                  }}
                >
                  <span>{TILE_LAYERS[themeKey].label}</span>
                  {isActive && <Check size={14} />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
