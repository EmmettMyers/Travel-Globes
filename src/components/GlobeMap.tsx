import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  Tooltip,
  ZoomControl,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  Camera,
  Check,
  ChevronDown,
  Globe2,
  Layers,
  Map as MapIcon,
  Maximize2,
  X,
} from 'lucide-react';
import {
  CATEGORY_META,
  GlobeItem,
  RARITIES,
  RARITY_META,
  REGION_META,
  SIZE_META,
} from '../data/globes';
import {
  GlobeCluster,
  computeGlobeClusters,
  computeSpiderfyPositions,
  findUnclusteredZoom,
  shouldSpiderfyCluster,
} from '../utils/mapClustering';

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

function UsSilhouetteIcon() {
  return (
    <svg
      width="20"
      height="13"
      viewBox="0 0 32 19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.2 2.2L4.4 2.2L4.8 1.8L16.5 2.2L17.0 1.7L17.6 2.3L19.4 2.8L20.3 3.9L21.5 3.7L21.9 4.8L23.7 4.4L25.1 3.7L27.0 3.2L28.2 1.3L29.4 1.5L30.3 3.4L28.8 4.5L29.2 5.2L27.8 5.9L27.4 6.8L26.8 7.6L27.2 8.8L25.8 10.6L24.8 12.1L26.2 15.8L25.6 16.8L24.8 16.0L23.8 13.4L22.6 13.0L20.8 13.2L20.2 14.2L18.6 13.8L16.8 14.4L15.8 16.0L15.9 17.5L14.8 17.3L13.4 15.0L12.4 15.0L11.0 13.5L8.4 13.4L5.2 12.2L3.8 10.8L2.6 8.2L1.9 5.6L2.4 3.6Z" />
    </svg>
  );
}

function LegendCategoryGlyph({ category }: { category: GlobeItem['category'] }) {
  return (
    <svg
      className="legend-shape-icon"
      viewBox="9.5 6.5 13 13"
      fill="none"
      aria-hidden="true"
    >
      {category === 'Landmark' && (
        <path
          d="M16 7.5L17.6 11.4L21.5 13L17.6 14.6L16 18.5L14.4 14.6L10.5 13L14.4 11.4Z"
          fill="currentColor"
        />
      )}
      {category === 'State' && (
        <path
          d="M16 8.2L20.8 13L16 17.8L11.2 13Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {category === 'Country' && (
        <>
          <circle
            cx="16"
            cy="13"
            r="4.3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <ellipse
            cx="16"
            cy="13"
            rx="2.1"
            ry="4.3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
          />
          <line
            x1="11.8"
            y1="13"
            x2="20.2"
            y2="13"
            stroke="currentColor"
            strokeWidth="1.3"
          />
        </>
      )}
      {category === 'City' && (
        <circle cx="16" cy="13" r="3.4" fill="currentColor" />
      )}
    </svg>
  );
}

function createSnowGlobeIcon(
  globe: GlobeItem,
  color: string,
  isSelected: boolean,
  isSpiderfied: boolean = false
): L.DivIcon {
  const scale = isSelected ? 1.28 : 1;
  const width = Math.round(32 * scale);
  const height = Math.round(36 * scale);

  const svg = `
    <div class="globe-pin-wrapper ${isSelected ? 'is-selected' : ''} ${isSpiderfied ? 'is-spiderfied' : ''}" style="--pin-color: ${color}">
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

function getClusterColor(cluster: GlobeCluster): string {
  let highestIndex = 0;
  for (const item of cluster.items) {
    const idx = RARITIES.indexOf(item.rarity);
    if (idx > highestIndex) highestIndex = idx;
  }
  return RARITY_META[RARITIES[highestIndex]].color;
}

function createClusterIcon(cluster: GlobeCluster): L.DivIcon {
  const count = cluster.items.length;
  const color = getClusterColor(cluster);
  const isLarge = count >= 10;
  const width = isLarge ? 44 : 40;
  const height = isLarge ? 48 : 44;
  const fontSize = isLarge ? 12.5 : 13.5;

  const svg = `
    <div class="globe-cluster-wrapper" style="--cluster-color: ${color}">
      <svg width="${width}" height="${height}" viewBox="0 0 40 44" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Soft Halo Ring -->
        <circle cx="20" cy="17.5" r="16.2" fill="${color}" fill-opacity="0.2" />
        <!-- Pedestal Base -->
        <path d="M12.5 32.8C12.5 31.6 13.5 30.6 14.7 30.6H25.3C26.5 30.6 27.5 31.6 27.5 32.8L29.2 38.2C29.5 39.2 28.7 40.2 27.7 40.2H12.3C11.3 40.2 10.5 39.2 10.8 38.2L12.5 32.8Z" fill="#1e293b" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round" />
        <!-- Stacked Snow Globe Dome -->
        <circle cx="20" cy="17.5" r="13.5" fill="${color}" stroke="#ffffff" stroke-width="2.4" />
        <!-- Subtle Glass Sheen -->
        <path d="M12.6 11.8C14.1 9.8 16.5 8.7 19.1 8.5" stroke="rgba(255,255,255,0.5)" stroke-width="1.9" stroke-linecap="round" />
        <!-- Cluster Count -->
        <text x="20" y="18.2" text-anchor="middle" dominant-baseline="central" fill="#ffffff" font-family="Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif" font-size="${fontSize}" font-weight="800">${count}</text>
      </svg>
    </div>
  `;

  return L.divIcon({
    html: svg,
    className: 'custom-globe-div-icon',
    iconSize: [width, height],
    iconAnchor: [width / 2, height - 3],
  });
}

function createSpiderHubIcon(color: string): L.DivIcon {
  const html = `
    <div class="spider-hub-dot" style="--hub-color: ${color}" title="Collapse nearby globes">
      <span></span>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-globe-div-icon',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

const CONTINENTAL_US_BOUNDS: L.LatLngBoundsExpression = [
  [24.3, -125.5],
  [49.5, -66.5],
];

// Half of total vertical span: selected pin (~46px) + tip (~12px) + square-photo popup (~355px)
const MODAL_AND_PIN_HALF_HEIGHT = 206;

function getCenteredLatLng(
  map: L.Map,
  lat: number,
  lng: number,
  zoom: number
): L.LatLng {
  const pinPoint = map.project([lat, lng], zoom);
  const maxOffset = Math.max(80, map.getSize().y * 0.36);
  const offsetY = Math.min(MODAL_AND_PIN_HALF_HEIGHT, maxOffset);
  return map.unproject(L.point(pinPoint.x, pinPoint.y - offsetY), zoom);
}

function MapController({
  globes,
  viewCommand,
  mapRef,
  onMapReady,
  onZoomChange,
  onCollapseSpiderfy,
  onFocusGlobeReady,
}: {
  globes: GlobeItem[];
  viewCommand: ViewCommand | null;
  mapRef: React.MutableRefObject<L.Map | null>;
  onMapReady: (map: L.Map) => void;
  onZoomChange: (zoom: number) => void;
  onCollapseSpiderfy: () => void;
  onFocusGlobeReady: (globeId: string, spiderfyClusterKey: string | null) => void;
}) {
  const map = useMap();
  const hasInitialized = useRef(false);

  useEffect(() => {
    mapRef.current = map;
    onMapReady(map);
    onZoomChange(map.getZoom());
    return () => {
      mapRef.current = null;
    };
  }, [map, mapRef, onMapReady, onZoomChange]);

  useMapEvents({
    zoomstart: () => {
      onCollapseSpiderfy();
    },
    zoomend: () => {
      onZoomChange(map.getZoom());
    },
    click: () => {
      onCollapseSpiderfy();
    },
  });

  // Keep Leaflet viewport centered in sync with every frame of container resize
  // (e.g. sidebar toggle) so the map glides smoothly with the animation.
  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ pan: true, animate: false, debounceMoveend: true });
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, [map]);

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
      onZoomChange(map.getZoom());
    }
  }, [map, onZoomChange]);

  useEffect(() => {
    if (!viewCommand) return;

    if (viewCommand.type === 'us') {
      onCollapseSpiderfy();
      const isMobile = window.innerWidth <= 840;
      map.flyToBounds(CONTINENTAL_US_BOUNDS, {
        paddingTopLeft: isMobile ? [14, 64] : [36, 36],
        paddingBottomRight: isMobile ? [14, 24] : [36, 36],
        duration: 1.1,
      });
    } else if (viewCommand.type === 'world') {
      onCollapseSpiderfy();
      map.flyTo([32, -30], 2, { duration: 1.2 });
    } else if (viewCommand.type === 'fit' && viewCommand.items && viewCommand.items.length > 0) {
      onCollapseSpiderfy();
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
      const baseZoom = Math.min(
        Math.max(map.getZoom(), CATEGORY_META[target.category].zoom),
        14
      );
      const { zoom: finalZoom, stillClusteredKey } = findUnclusteredZoom(
        globes,
        target,
        map,
        baseZoom,
        14
      );

      let targetLat = target.lat;
      let targetLng = target.lng;

      if (stillClusteredKey) {
        const clustersAtZoom = computeGlobeClusters(globes, map, finalZoom);
        const cluster = clustersAtZoom.find((c) => c.key === stillClusteredKey);
        if (cluster) {
          const members = computeSpiderfyPositions(cluster, map, finalZoom);
          const match = members.find((m) => m.globe.id === target.id);
          if (match) {
            [targetLat, targetLng] = match.position;
          }
        }
      }

      const centered = getCenteredLatLng(map, targetLat, targetLng, finalZoom);
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        onZoomChange(map.getZoom());
        onFocusGlobeReady(target.id, stillClusteredKey);
      };

      const alreadyThere =
        Math.abs(map.getZoom() - finalZoom) < 0.05 &&
        map.getCenter().distanceTo(centered) < 20;

      if (alreadyThere) {
        finish();
        return;
      }

      map.flyTo(centered, finalZoom, {
        duration: 0.95,
      });

      map.once('moveend', finish);
      const fallbackTimer = window.setTimeout(finish, 1150);

      return () => {
        map.off('moveend', finish);
        window.clearTimeout(fallbackTimer);
      };
    }
  }, [viewCommand, globes, map, onCollapseSpiderfy, onZoomChange, onFocusGlobeReady]);

  return null;
}

export function GlobeMap({
  globes,
  selectedGlobe,
  onSelectGlobe,
  viewCommand,
  onTriggerView,
}: GlobeMapProps) {
  const [mapTheme, setMapTheme] = useState<MapTheme>('atlas');
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [legendMinimized, setLegendMinimized] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(4);
  const [expandedClusterKey, setExpandedClusterKey] = useState<string | null>(null);
  const [pendingPopupId, setPendingPopupId] = useState<string | null>(null);
  const [lightboxGlobe, setLightboxGlobe] = useState<GlobeItem | null>(null);

  const styleDropdownRef = useRef<HTMLDivElement>(null);
  const markerRefs = useRef<Map<string, L.Marker>>(new Map());
  const mapRef = useRef<L.Map | null>(null);
  const selectedGlobeRef = useRef<GlobeItem | null>(selectedGlobe);
  selectedGlobeRef.current = selectedGlobe;

  // Collapse any active spiderfy when the filtered list changes
  useEffect(() => {
    setExpandedClusterKey(null);
  }, [globes]);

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

  useEffect(() => {
    if (!lightboxGlobe) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxGlobe(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxGlobe]);

  const handleMapReady = useCallback((map: L.Map) => {
    setMapInstance(map);
  }, []);

  const handleCollapseSpiderfy = useCallback(() => {
    setExpandedClusterKey(null);
  }, []);

  const handleFocusGlobeReady = useCallback(
    (globeId: string, spiderfyClusterKey: string | null) => {
      if (spiderfyClusterKey) {
        setExpandedClusterKey(spiderfyClusterKey);
      }
      setPendingPopupId(globeId);
    },
    []
  );

  // Compute screen-space clusters for the current zoom level
  const clusters = useMemo(() => {
    if (!mapInstance) return [];
    return computeGlobeClusters(globes, mapInstance, currentZoom);
  }, [globes, mapInstance, currentZoom]);

  // Compute spiderfied member positions for the currently expanded cluster (if any)
  const spiderfiedCluster = useMemo(() => {
    if (!expandedClusterKey || !mapInstance) return null;
    const cluster = clusters.find(
      (c) => c.key === expandedClusterKey && c.items.length > 1
    );
    if (!cluster) return null;
    return {
      cluster,
      members: computeSpiderfyPositions(cluster, mapInstance, currentZoom),
    };
  }, [expandedClusterKey, clusters, mapInstance, currentZoom]);

  // Open pending popup once the target marker and its Popup have finished mounting
  useEffect(() => {
    if (!pendingPopupId) return;
    const marker = markerRefs.current.get(pendingPopupId);
    if (!marker) return;

    const timer = window.setTimeout(() => {
      const currentMarker = markerRefs.current.get(pendingPopupId);
      if (currentMarker && currentMarker.getPopup()) {
        currentMarker.openPopup();
      }
      setPendingPopupId(null);
    }, 50);

    return () => window.clearTimeout(timer);
  }, [pendingPopupId, clusters, spiderfiedCluster]);

  const spiderfiedIds = useMemo(() => {
    const ids = new Set<string>();
    if (spiderfiedCluster) {
      for (const m of spiderfiedCluster.members) {
        ids.add(m.globe.id);
      }
    }
    return ids;
  }, [spiderfiedCluster]);

  const icons = useMemo(() => {
    const map = new Map<string, L.DivIcon>();
    for (const globe of globes) {
      const color = RARITY_META[globe.rarity].color;
      const isSelected = selectedGlobe?.id === globe.id;
      const isSpiderfied = spiderfiedIds.has(globe.id);
      map.set(globe.id, createSnowGlobeIcon(globe, color, isSelected, isSpiderfied));
    }
    return map;
  }, [globes, selectedGlobe, spiderfiedIds]);

  const clusterIcons = useMemo(() => {
    const map = new Map<string, L.DivIcon>();
    for (const cluster of clusters) {
      if (cluster.items.length > 1) {
        map.set(cluster.key, createClusterIcon(cluster));
      }
    }
    return map;
  }, [clusters]);

  const tile = TILE_LAYERS[mapTheme];

  const handleClusterClick = useCallback(
    (cluster: GlobeCluster) => {
      const map = mapRef.current;
      if (!map) return;

      if (shouldSpiderfyCluster(cluster, currentZoom, map)) {
        map.closePopup();
        setExpandedClusterKey(cluster.key);

        // Gently nudge map inward if the cluster is right against the viewport edge
        const pt = map.latLngToContainerPoint(cluster.center);
        const size = map.getSize();
        const margin = 84;
        if (
          pt.x < margin ||
          pt.x > size.x - margin ||
          pt.y < margin ||
          pt.y > size.y - margin
        ) {
          map.panTo(cluster.center, { animate: true, duration: 0.4 });
        }
      } else {
        setExpandedClusterKey(null);
        const bounds = L.latLngBounds(
          cluster.items.map((item) => [item.lat, item.lng] as [number, number])
        );
        const isMobile = window.innerWidth <= 840;
        map.flyToBounds(bounds, {
          paddingTopLeft: isMobile ? [56, 84] : [110, 110],
          paddingBottomRight: isMobile ? [56, 112] : [110, 130],
          maxZoom: 13,
          duration: 0.9,
        });
      }
    },
    [currentZoom]
  );

  const renderGlobeMarker = (
    globe: GlobeItem,
    position: [number, number],
    isSpiderfied: boolean
  ) => {
    const isSelected = selectedGlobe?.id === globe.id;
    const regionMeta = REGION_META[globe.region];
    const categoryMeta = CATEGORY_META[globe.category];
    const sizeMeta = SIZE_META[globe.size];
    const rarityMeta = RARITY_META[globe.rarity];
    const baseZ = isSpiderfied ? 600 : globe.category === 'Landmark' ? 200 : 0;

    return (
      <Marker
        key={isSpiderfied ? `spider-${globe.id}` : globe.id}
        position={position}
        icon={icons.get(globe.id)}
        zIndexOffset={isSelected ? 1200 : baseZ}
        ref={(ref) => {
          if (ref) {
            markerRefs.current.set(globe.id, ref);
          } else {
            markerRefs.current.delete(globe.id);
          }
        }}
        eventHandlers={{
          click: (e) => {
            L.DomEvent.stopPropagation(e);
            selectedGlobeRef.current = globe;
            onSelectGlobe(globe);
            const map = mapRef.current;
            if (map) {
              const centered = getCenteredLatLng(
                map,
                position[0],
                position[1],
                map.getZoom()
              );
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
        {!isSelected && (
          <Tooltip
            direction="top"
            offset={[0, -34]}
            opacity={1}
            className="cluster-tooltip"
          >
            <div className="cluster-tooltip-card">
              <div className="cluster-tooltip-row">
                <span className="cluster-tooltip-name">{globe.name}</span>
              </div>
            </div>
          </Tooltip>
        )}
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
                <button
                  type="button"
                  className="popup-photo-btn"
                  style={{ color: regionMeta.color }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxGlobe(globe);
                  }}
                  aria-label={`View full-size photo of ${globe.name}`}
                >
                  {!loadedImages[globe.id] && (
                    <span
                      className="photo-spinner"
                      role="status"
                      aria-label="Loading photo"
                    />
                  )}
                  <img
                    ref={(img) => {
                      if (
                        img &&
                        img.complete &&
                        img.naturalWidth > 0 &&
                        !loadedImages[globe.id]
                      ) {
                        setLoadedImages((prev) =>
                          prev[globe.id] ? prev : { ...prev, [globe.id]: true }
                        );
                      }
                    }}
                    src={globe.image}
                    alt={`${globe.name} travel globe`}
                    className={`popup-photo-img ${loadedImages[globe.id] ? 'is-loaded' : ''}`}
                    loading="lazy"
                    decoding="async"
                    onLoad={() =>
                      setLoadedImages((prev) =>
                        prev[globe.id] ? prev : { ...prev, [globe.id]: true }
                      )
                    }
                    onError={() =>
                      setFailedImages((prev) =>
                        prev[globe.id] ? prev : { ...prev, [globe.id]: true }
                      )
                    }
                  />
                  {loadedImages[globe.id] && (
                    <span className="popup-photo-zoom-hint" aria-hidden="true">
                      <Maximize2 size={13} />
                    </span>
                  )}
                </button>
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
              <div className="popup-fields">
                <div className="popup-field">
                  <span className="popup-field-label">Rarity</span>
                  <span
                    className="popup-field-value"
                    style={{ color: rarityMeta.color }}
                  >
                    {rarityMeta.label}
                  </span>
                </div>
                <div className="popup-field">
                  <span className="popup-field-label">Size</span>
                  <span className="popup-field-value">{sizeMeta.label}</span>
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
        </Popup>
      </Marker>
    );
  };

  return (
    <div className="map-stage">
      <MapContainer
        center={[39.5, -98.35]}
        zoom={4}
        minZoom={2}
        maxZoom={18}
        zoomSnap={0.25}
        zoomDelta={1}
        wheelPxPerZoomLevel={14}
        wheelDebounceTime={15}
        zoomControl={false}
        worldCopyJump={true}
        className="leaflet-canvas"
      >
        <TileLayer key={mapTheme} url={tile.url} attribution={tile.attribution} />
        <ZoomControl position="bottomright" />
        <MapController
          globes={globes}
          viewCommand={viewCommand}
          mapRef={mapRef}
          onMapReady={handleMapReady}
          onZoomChange={setCurrentZoom}
          onCollapseSpiderfy={handleCollapseSpiderfy}
          onFocusGlobeReady={handleFocusGlobeReady}
        />

        {clusters.map((cluster) => {
          if (cluster.items.length === 1) {
            const globe = cluster.items[0];
            return renderGlobeMarker(globe, [globe.lat, globe.lng], false);
          }

          // If this cluster is currently spiderfied, render leader lines + fanned pins
          if (spiderfiedCluster && spiderfiedCluster.cluster.key === cluster.key) {
            const hubColor = getClusterColor(cluster);
            const lineColor = tile.isDark ? '#ffffff' : '#334155';

            return (
              <Fragment key={`expanded-${cluster.key}`}>
                {spiderfiedCluster.members.map((member) => (
                  <Fragment key={`leg-${member.globe.id}`}>
                    <Polyline
                      positions={[member.origin, member.position]}
                      pathOptions={{
                        color: lineColor,
                        weight: 1.75,
                        opacity: tile.isDark ? 0.85 : 0.65,
                        dashArray: '4 4',
                      }}
                      interactive={false}
                    />
                    <CircleMarker
                      center={member.origin}
                      radius={3}
                      pathOptions={{
                        color: '#ffffff',
                        weight: 1.5,
                        fillColor: RARITY_META[member.globe.rarity].color,
                        fillOpacity: 1,
                      }}
                      interactive={false}
                    />
                  </Fragment>
                ))}

                <Marker
                  position={cluster.center}
                  icon={createSpiderHubIcon(hubColor)}
                  zIndexOffset={450}
                  eventHandlers={{
                    click: (e) => {
                      L.DomEvent.stopPropagation(e);
                      setExpandedClusterKey(null);
                    },
                  }}
                />

                {spiderfiedCluster.members.map((member) =>
                  renderGlobeMarker(member.globe, member.position, true)
                )}
              </Fragment>
            );
          }

          // Collapsed multi-globe cluster badge
          const previewItems = cluster.items.slice(0, 4);
          const remaining = cluster.items.length - previewItems.length;

          return (
            <Marker
              key={`cluster-${cluster.key}`}
              position={cluster.center}
              icon={clusterIcons.get(cluster.key)}
              zIndexOffset={300}
              eventHandlers={{
                click: (e) => {
                  L.DomEvent.stopPropagation(e);
                  handleClusterClick(cluster);
                },
              }}
            >
              <Tooltip
                direction="top"
                offset={[0, -40]}
                opacity={1}
                className="cluster-tooltip"
              >
                <div className="cluster-tooltip-card">
                  <div className="cluster-tooltip-list">
                    {previewItems.map((item) => (
                      <div key={item.id} className="cluster-tooltip-row">
                        <span className="cluster-tooltip-name">{item.name}</span>
                      </div>
                    ))}
                    {remaining > 0 && (
                      <div className="cluster-tooltip-more">+{remaining} more</div>
                    )}
                  </div>
                </div>
              </Tooltip>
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
      <div
        className={`map-legend ${tile.isDark ? 'is-dark' : ''} ${
          legendMinimized ? 'is-minimized' : ''
        }`}
      >
        <button
          type="button"
          className="legend-header"
          onClick={() => setLegendMinimized((prev) => !prev)}
          aria-expanded={!legendMinimized}
          aria-controls="map-legend-body"
          title={legendMinimized ? 'Expand legend' : 'Minimize legend'}
        >
          <span className="legend-title">
            <MapIcon size={13} />
            Legend
          </span>
          <ChevronDown size={14} className="legend-toggle-chevron" />
        </button>

        {!legendMinimized && (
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

      {lightboxGlobe?.image &&
        createPortal(
          <div
            className="photo-lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={`${lightboxGlobe.name} full-size photo`}
            onClick={() => setLightboxGlobe(null)}
          >
            <button
              type="button"
              className="photo-lightbox-close"
              onClick={() => setLightboxGlobe(null)}
              aria-label="Close full-size photo"
            >
              <X size={20} />
            </button>
            <figure
              className="photo-lightbox-content"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={lightboxGlobe.image}
                alt={`${lightboxGlobe.name} travel globe`}
                className="photo-lightbox-img"
              />
              <figcaption className="photo-lightbox-caption">
                <span className="photo-lightbox-title">{lightboxGlobe.name}</span>
                <span className="photo-lightbox-subtitle">{lightboxGlobe.subtitle}</span>
              </figcaption>
            </figure>
          </div>,
          document.body
        )}
    </div>
  );
}
