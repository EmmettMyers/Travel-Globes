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
import { useSmoothWheelZoom } from './useSmoothWheelZoom';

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

  useSmoothWheelZoom(map);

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
  // (e.g. sidebar toggle), and defer the initial US fit until the container has
  // real dimensions larger than the fitBounds padding (otherwise Leaflet's
  // getBoundsZoom produces NaN -> Infinity -> maxZoom on mobile cold loads).
  useEffect(() => {
    const container = map.getContainer();

    const fitInitialUsView = () => {
      if (hasInitialized.current) return;
      const isMobile = isMobileViewport();
      const paddingTopLeft: L.PointTuple = isMobile ? [14, 64] : [36, 36];
      const paddingBottomRight: L.PointTuple = isMobile ? [14, 24] : [36, 36];
      const size = map.getSize();
      if (
        size.x <= paddingTopLeft[0] + paddingBottomRight[0] ||
        size.y <= paddingTopLeft[1] + paddingBottomRight[1]
      ) {
        return;
      }

      hasInitialized.current = true;
      map.fitBounds(CONTINENTAL_US_BOUNDS, {
        paddingTopLeft,
        paddingBottomRight,
        animate: false,
      });
      onZoomChange(map.getZoom());
    };

    map.invalidateSize({ pan: false, animate: false });
    fitInitialUsView();

    const observer = new ResizeObserver(() => {
      map.invalidateSize({ pan: true, animate: false, debounceMoveend: true });
      fitInitialUsView();
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, [map, onZoomChange]);

  useEffect(() => {
    if (!viewCommand) return;
    hasInitialized.current = true;

    if (viewCommand.type === 'us') {
      map.closePopup();
      onCollapseSpiderfy();
      const isMobile = isMobileViewport();
      map.flyToBounds(CONTINENTAL_US_BOUNDS, {
        paddingTopLeft: isMobile ? [14, 64] : [36, 36],
        paddingBottomRight: isMobile ? [14, 24] : [36, 36],
        duration: 1.1,
      });
    } else if (viewCommand.type === 'world') {
      map.closePopup();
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
