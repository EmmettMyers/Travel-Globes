import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
} from 'react-leaflet';
import { GlobeItem, RARITY_META } from '../data/globes';
import {
  GlobeCluster,
  computeGlobeClusters,
  computeSpiderfyPositions,
  shouldSpiderfyCluster,
} from '../utils/mapClustering';
import { isMobileViewport } from '../utils/viewport';
import { ViewMode } from './ViewModeToggle';
import { GlobePopup } from './map/GlobePopup';
import { MapController, ViewCommand } from './map/MapController';
import { MapControls } from './map/MapControls';
import { MapLegend } from './map/MapLegend';
import { PhotoLightbox } from './map/PhotoLightbox';
import {
  MapTheme,
  TILE_LAYERS,
  createClusterIcon,
  createSnowGlobeIcon,
  createSpiderHubIcon,
  getCenteredLatLng,
} from './map/mapConfig';

export type { MapTheme, ViewCommand };

interface GlobeMapProps {
  globes: GlobeItem[];
  selectedGlobe: GlobeItem | null;
  onSelectGlobe: (globe: GlobeItem | null) => void;
  viewCommand: ViewCommand | null;
  onTriggerView: (type: 'us' | 'world') => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
}

export function GlobeMap({
  globes,
  selectedGlobe,
  onSelectGlobe,
  viewCommand,
  onTriggerView,
  viewMode,
  onChangeViewMode,
}: GlobeMapProps) {
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(4);
  const [expandedCluster, setExpandedCluster] = useState<{
    key: string;
    globes: GlobeItem[];
  } | null>(null);
  const [pendingPopupId, setPendingPopupId] = useState<string | null>(null);
  const [lightboxGlobe, setLightboxGlobe] = useState<GlobeItem | null>(null);

  const markerRefs = useRef<Map<string, L.Marker>>(new Map());
  const mapRef = useRef<L.Map | null>(null);
  const selectedGlobeRef = useRef<GlobeItem | null>(selectedGlobe);

  useEffect(() => {
    selectedGlobeRef.current = selectedGlobe;
    if (!selectedGlobe) {
      mapRef.current?.closePopup();
    }
  }, [selectedGlobe]);

  const expandedClusterKey =
    expandedCluster && expandedCluster.globes === globes
      ? expandedCluster.key
      : null;

  const setExpandedClusterKey = useCallback(
    (key: string | null) => {
      setExpandedCluster(key ? { key, globes } : null);
    },
    [globes]
  );

  const handleMapReady = useCallback((map: L.Map) => {
    setMapInstance(map);
  }, []);

  const handleCollapseSpiderfy = useCallback(() => {
    setExpandedClusterKey(null);
  }, [setExpandedClusterKey]);

  const handleFocusGlobeReady = useCallback(
    (globeId: string, spiderfyClusterKey: string | null) => {
      if (spiderfyClusterKey) {
        setExpandedClusterKey(spiderfyClusterKey);
      }
      setPendingPopupId(globeId);
    },
    [setExpandedClusterKey]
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
    if (selectedGlobe?.id !== pendingPopupId) {
      setPendingPopupId(null);
      return;
    }
    const marker = markerRefs.current.get(pendingPopupId);
    if (!marker) return;

    const timer = window.setTimeout(() => {
      const currentMarker = markerRefs.current.get(pendingPopupId);
      if (
        selectedGlobeRef.current?.id === pendingPopupId &&
        currentMarker &&
        currentMarker.getPopup()
      ) {
        currentMarker.openPopup();
      }
      setPendingPopupId(null);
    }, 50);

    return () => window.clearTimeout(timer);
  }, [pendingPopupId, selectedGlobe, clusters, spiderfiedCluster]);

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

  const tile = TILE_LAYERS.atlas;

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
        const isMobile = isMobileViewport();
        map.flyToBounds(bounds, {
          paddingTopLeft: isMobile ? [56, 84] : [110, 110],
          paddingBottomRight: isMobile ? [56, 112] : [110, 130],
          maxZoom: 13,
          duration: 0.9,
        });
      }
    },
    [currentZoom, setExpandedClusterKey]
  );

  const renderGlobeMarker = (
    globe: GlobeItem,
    position: [number, number],
    isSpiderfied: boolean
  ) => {
    const isSelected = selectedGlobe?.id === globe.id;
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
            if (selectedGlobeRef.current?.id === globe.id) {
              selectedGlobeRef.current = null;
              onSelectGlobe(null);
              mapRef.current?.closePopup();
              return;
            }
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
          <GlobePopup globe={globe} onOpenLightbox={setLightboxGlobe} />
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
        scrollWheelZoom={false}
        zoomControl={false}
        worldCopyJump={true}
        className="leaflet-canvas"
      >
        <TileLayer url={tile.url} attribution={tile.attribution} />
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

          if (spiderfiedCluster && spiderfiedCluster.cluster.key === cluster.key) {
            const lineColor = tile.isDark ? '#fbf3e4' : '#5c3419';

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
                  icon={createSpiderHubIcon()}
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

      <MapControls
        onTriggerView={onTriggerView}
        viewMode={viewMode}
        onChangeViewMode={onChangeViewMode}
      />

      <MapLegend />

      <PhotoLightbox
        globe={lightboxGlobe}
        onClose={() => setLightboxGlobe(null)}
      />
    </div>
  );
}
