import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useMap, useMapEvents } from 'react-leaflet';
import { CATEGORY_META, GlobeItem } from '../../data/globes';
import {
  computeGlobeClusters,
  computeSpiderfyPositions,
  findUnclusteredZoom,
} from '../../utils/mapClustering';
import { isMobileViewport } from '../../utils/viewport';
import { CONTINENTAL_US_BOUNDS, getCenteredLatLng } from './mapConfig';

export interface ViewCommand {
  id: number;
  type: 'us' | 'world' | 'fit' | 'globe';
  globe?: GlobeItem;
  items?: GlobeItem[];
}

interface MapControllerProps {
  globes: GlobeItem[];
  viewCommand: ViewCommand | null;
  mapRef: React.MutableRefObject<L.Map | null>;
  onMapReady: (map: L.Map) => void;
  onZoomChange: (zoom: number) => void;
  onCollapseSpiderfy: () => void;
  onFocusGlobeReady: (globeId: string, spiderfyClusterKey: string | null) => void;
}

export function MapController({
  globes,
  viewCommand,
  mapRef,
  onMapReady,
  onZoomChange,
  onCollapseSpiderfy,
  onFocusGlobeReady,
}: MapControllerProps) {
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

  // Fit the continental US on initial load (matching the US view button)
  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;
    const isMobile = isMobileViewport();
    map.fitBounds(CONTINENTAL_US_BOUNDS, {
      paddingTopLeft: isMobile ? [14, 64] : [36, 36],
      paddingBottomRight: isMobile ? [14, 24] : [36, 36],
      animate: false,
    });
    onZoomChange(map.getZoom());
  }, [map, onZoomChange]);

  useEffect(() => {
    if (!viewCommand) return;

    if (viewCommand.type === 'us') {
      onCollapseSpiderfy();
      const isMobile = isMobileViewport();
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
