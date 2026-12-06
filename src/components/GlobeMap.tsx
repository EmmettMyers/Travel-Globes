import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import { Camera, Check, ChevronDown, Compass, Globe2, Layers, Palette } from 'lucide-react';
import {
  CATEGORY_META,
  GlobeItem,
  REGIONS,
  REGION_META,
} from '../data/globes';

export type MapTheme = 'atlas' | 'clean' | 'streets' | 'satellite';

export interface ViewCommand {
  id: number;
  type: 'us' | 'world' | 'fit' | 'globe';
  globe?: GlobeItem;
  items?: GlobeItem[];
}

interface GlobeMapProps {
  globes: GlobeItem[];
  selectedGlobe: GlobeItem | null;
  onSelectGlobe: (globe: GlobeItem | null) => void;
  viewCommand: ViewCommand | null;
  onTriggerView: (type: 'us' | 'world') => void;
  sidebarOpen: boolean;
}

const TILE_LAYERS: Record<
  MapTheme,
  { label: string; url: string; attribution: string; isDark?: boolean }
> = {
  atlas: {
    label: 'Atlas',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, USGS, NOAA',
  },
  clean: {
    label: 'Clean',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
  },
  streets: {
    label: 'Streets',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    isDark: true,
  },
};

function getInnerGlyph(category: GlobeItem['category']): string {
  switch (category) {
    case 'Landmark':
      // 4-point star
      return `<path d="M16 7.5L17.6 11.4L21.5 13L17.6 14.6L16 18.5L14.4 14.6L10.5 13L14.4 11.4Z" fill="#ffffff" />`;
    case 'State':
      // Diamond
      return `<path d="M16 8.2L20.8 13L16 17.8L11.2 13Z" fill="none" stroke="#ffffff" stroke-width="2" stroke-linejoin="round" />`;
    case 'Country':
      // Mini globe ring
      return `<circle cx="16" cy="13" r="4.3" fill="none" stroke="#ffffff" stroke-width="1.6" /><ellipse cx="16" cy="13" rx="2.1" ry="4.3" fill="none" stroke="#ffffff" stroke-width="1.3" /><line x1="11.8" y1="13" x2="20.2" y2="13" stroke="#ffffff" stroke-width="1.3" />`;
    case 'City':
    default:
      // Crisp dot
      return `<circle cx="16" cy="13" r="3.4" fill="#ffffff" />`;
  }
}

function createSnowGlobeIcon(
  globe: GlobeItem,
  color: string,
  isSelected: boolean
): L.DivIcon {
  const scale = isSelected ? 1.28 : 1;
  const width = Math.round(32 * scale);
  const height = Math.round(36 * scale);

  const svg = `
    <div class="globe-pin-wrapper ${isSelected ? 'is-selected' : ''}" style="--pin-color: ${color}">
      ${isSelected ? '<span class="globe-pin-pulse"></span>' : ''}
      <svg width="${width}" height="${height}" viewBox="0 0 32 36" fill="none" xmlns="http://www.w3.org/2000/svg" class="globe-pin-svg">
        <!-- Pedestal Base -->
        <path d="M9.5 26.5C9.5 25.4 10.4 24.5 11.5 24.5H20.5C21.6 24.5 22.5 25.4 22.5 26.5L24 31.2C24.3 32.1 23.6 33 22.7 33H9.3C8.4 33 7.7 32.1 8 31.2L9.5 26.5Z" fill="#1e293b" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round" />
        <!-- Glass Dome -->
        <circle cx="16" cy="13.5" r="11.5" fill="${color}" stroke="#ffffff" stroke-width="2" />
        <!-- Subtle Top-Left Glass Sheen -->
        <path d="M9.8 8.8C11.1 7.1 13.1 6.1 15.3 6" stroke="rgba(255,255,255,0.55)" stroke-width="1.8" stroke-linecap="round" />
        <!-- Category Glyph -->
        ${getInnerGlyph(globe.category)}
      </svg>
    </div>
  `;

  return L.divIcon({
    html: svg,
    className: 'custom-globe-div-icon',
    iconSize: [width, height],
    iconAnchor: [width / 2, height - 2],
    popupAnchor: [0, -(height - 4)],
  });
}

const CONTINENTAL_US_BOUNDS: L.LatLngBoundsExpression = [
  [24.3, -125.5],
  [49.5, -66.5],
];

// Half of total vertical span: selected pin (~46px) + tip (~12px) + square-photo popup (~355px)
const MODAL_AND_PIN_HALF_HEIGHT = 206;

function getCenteredLatLng(map: L.Map, globe: GlobeItem, zoom: number): L.LatLng {
  const pinPoint = map.project([globe.lat, globe.lng], zoom);
  const maxOffset = Math.max(80, map.getSize().y * 0.36);
  const offsetY = Math.min(MODAL_AND_PIN_HALF_HEIGHT, maxOffset);
  return map.unproject(L.point(pinPoint.x, pinPoint.y - offsetY), zoom);
}

function MapController({
  viewCommand,
  markerRefs,
  mapRef,
  sidebarOpen,
}: {
  viewCommand: ViewCommand | null;
  markerRefs: React.MutableRefObject<Map<string, L.Marker>>;
  mapRef: React.MutableRefObject<L.Map | null>;
  sidebarOpen: boolean;
}) {
  const map = useMap();
  const hasInitialized = useRef(false);

  useEffect(() => {
    mapRef.current = map;
    return () => {
      mapRef.current = null;
    };
  }, [map, mapRef]);

  // Recalculate Leaflet viewport when sidebar collapses/expands on desktop
  useEffect(() => {
    const t1 = window.setTimeout(() => map.invalidateSize(), 50);
    const t2 = window.setTimeout(() => map.invalidateSize(), 280);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [sidebarOpen, map]);

  // On mobile viewports, fit the entire continental US on initial load
  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;
    if (window.innerWidth <= 840) {
      map.fitBounds(CONTINENTAL_US_BOUNDS, {
        paddingTopLeft: [14, 64],
        paddingBottomRight: [14, 24],
        animate: false,
      });
    }
  }, [map]);

  useEffect(() => {
    if (!viewCommand) return;

    if (viewCommand.type === 'us') {
      const isMobile = window.innerWidth <= 840;
      map.flyToBounds(CONTINENTAL_US_BOUNDS, {
        paddingTopLeft: isMobile ? [14, 64] : [36, 36],
        paddingBottomRight: isMobile ? [14, 24] : [36, 36],
        duration: 1.1,
      });
    } else if (viewCommand.type === 'world') {
      map.flyTo([32, -30], 2, { duration: 1.2 });
    } else if (viewCommand.type === 'fit' && viewCommand.items && viewCommand.items.length > 0) {
      if (viewCommand.items.length === 1) {
        const item = viewCommand.items[0];
        map.flyTo([item.lat, item.lng], CATEGORY_META[item.category].zoom, {
          duration: 1.0,
        });
      } else {
        const bounds = L.latLngBounds(
          viewCommand.items.map((item) => [item.lat, item.lng] as [number, number])
        );
        map.flyToBounds(bounds, {
          padding: [56, 56],
          maxZoom: 11,
          duration: 1.05,
        });
      }
    } else if (viewCommand.type === 'globe' && viewCommand.globe) {
      const target = viewCommand.globe;
      const finalZoom = Math.min(
        Math.max(map.getZoom(), CATEGORY_META[target.category].zoom),
        14
      );
      const centered = getCenteredLatLng(map, target, finalZoom);
      map.flyTo(centered, finalZoom, {
        duration: 0.95,
      });
      const marker = markerRefs.current.get(target.id);
      if (marker) {
        window.setTimeout(() => {
          marker.openPopup();
        }, 350);
      }
    }
  }, [viewCommand, map, markerRefs]);

  return null;
}

export function GlobeMap({
  globes,
  selectedGlobe,
  onSelectGlobe,
  viewCommand,
  onTriggerView,
  sidebarOpen,
}: GlobeMapProps) {
  const [mapTheme, setMapTheme] = useState<MapTheme>('atlas');
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const styleDropdownRef = useRef<HTMLDivElement>(null);
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());
  const mapRef = useRef<L.Map | null>(null);
  const selectedGlobeRef = useRef<GlobeItem | null>(selectedGlobe);
  selectedGlobeRef.current = selectedGlobe;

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

  const icons = useMemo(() => {
    const map = new Map<string, L.DivIcon>();
    for (const globe of globes) {
      const color = REGION_META[globe.region].color;
      const isSelected = selectedGlobe?.id === globe.id;
      map.set(globe.id, createSnowGlobeIcon(globe, color, isSelected));
    }
    return map;
  }, [globes, selectedGlobe]);

  const tile = TILE_LAYERS[mapTheme];

  return (
    <div className="map-stage">
      <MapContainer
        center={[39.5, -98.35]}
        zoom={4}
        minZoom={2}
        maxZoom={18}
        zoomSnap={0.25}
        zoomDelta={0.5}
        zoomControl={false}
        worldCopyJump={true}
        className="leaflet-canvas"
      >
        <TileLayer key={mapTheme} url={tile.url} attribution={tile.attribution} />
        <ZoomControl position="bottomright" />
        <MapController
          viewCommand={viewCommand}
          markerRefs={markerRefs}
          mapRef={mapRef}
          sidebarOpen={sidebarOpen}
        />

        {globes.map((globe) => {
          const isSelected = selectedGlobe?.id === globe.id;
          const regionMeta = REGION_META[globe.region];
          const categoryMeta = CATEGORY_META[globe.category];

          return (
            <Marker
              key={globe.id}
              position={[globe.lat, globe.lng]}
              icon={icons.get(globe.id)}
              zIndexOffset={isSelected ? 1000 : globe.category === 'Landmark' ? 200 : 0}
              ref={(ref) => {
                if (ref) {
                  markerRefs.current.set(globe.id, ref);
                } else {
                  markerRefs.current.delete(globe.id);
                }
              }}
              eventHandlers={{
                click: () => {
                  selectedGlobeRef.current = globe;
                  onSelectGlobe(globe);
                  const map = mapRef.current;
                  if (map) {
                    const centered = getCenteredLatLng(map, globe, map.getZoom());
                    map.panTo(centered, { animate: true, duration: 0.5 });
                  }
                },
                popupclose: () => {
                  if (selectedGlobeRef.current?.id === globe.id) {
                    selectedGlobeRef.current = null;
                    onSelectGlobe(null);
                  }
                },
              }}
            >
              <Popup
                className="globe-popup"
                maxWidth={240}
                minWidth={240}
                autoPan={false}
              >
                <div className="popup-card">
                  <div
                    className="popup-photo-slot"
                    style={{
                      backgroundColor: regionMeta.bg,
                      borderColor: regionMeta.border,
                    }}
                  >
                    {globe.image && !failedImages[globe.id] ? (
                      <img
                        src={globe.image}
                        alt={`${globe.name} travel globe`}
                        className="popup-photo-img"
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setFailedImages((prev) =>
                            prev[globe.id] ? prev : { ...prev, [globe.id]: true }
                          )
                        }
                      />
                    ) : (
                      <div className="popup-photo-placeholder" style={{ color: regionMeta.color }}>
                        <Camera size={22} strokeWidth={1.75} />
                        <span className="placeholder-label">Globe photo placeholder</span>
                      </div>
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
                    <div className="popup-coords">
                      {Math.abs(globe.lat).toFixed(2)}°{globe.lat >= 0 ? 'N' : 'S'},{' '}
                      {Math.abs(globe.lng).toFixed(2)}°{globe.lng >= 0 ? 'E' : 'W'}
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Top-right floating view & style controls */}
      <div className="map-floating-controls">
        <div className="control-group" role="group" aria-label="Quick map views">
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={() => onTriggerView('us')}
            title="Center on United States"
          >
            <Compass size={14} />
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
              {(['atlas', 'clean', 'streets', 'satellite'] as MapTheme[]).map((themeKey) => {
                const isActive = mapTheme === themeKey;
                return (
                  <button
                    key={themeKey}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isActive}
                    className={`style-dropdown-item ${isActive ? 'is-active' : ''}`}
                    onClick={() => {
                      setMapTheme(themeKey);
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

      {/* Bottom-left floating legend */}
      <div className={`map-legend ${tile.isDark ? 'is-dark' : ''}`}>
        <div className="legend-header">
          <span className="legend-title">
            <Palette size={13} />
            Regions
          </span>
        </div>

        <div className="legend-items">
          {REGIONS.map((region) => (
            <div key={region} className="legend-item">
              <span
                className="legend-dot"
                style={{ backgroundColor: REGION_META[region].color }}
              />
              <span>{region}</span>
            </div>
          ))}
        </div>

        <div className="legend-shapes">
          <span className="shape-hint">● City</span>
          <span className="shape-hint">◇ State</span>
          <span className="shape-hint">⊕ Country</span>
          <span className="shape-hint">✦ Landmark</span>
        </div>
      </div>
    </div>
  );
}
