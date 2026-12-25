import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  CircleMarker,
  MapContainer,
  Marker,
  Pane,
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
  getClusterZoomPadding,
  shouldSpiderfyCluster,
} from '../utils/mapClustering';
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

function panToAtCurrentZoom(map: L.Map, center: L.LatLngExpression) {
  // Leaflet's panTo goes through setView and can snap fractional wheel zoom.
  const offset = map.latLngToContainerPoint(center).subtract(map.getSize().divideBy(2));
  map.panBy(offset, { animate: true, duration: 0.5 });
}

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
    cluster: GlobeCluster;
    globes: GlobeItem[];
    closing: boolean;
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

  const activeSpider = expandedCluster?.globes === globes ? expandedCluster : null;

  useEffect(() => {
    if (!activeSpider?.closing) return;
    // Let Leaflet finish fading the popup before unmounting its marker.
    const timer = window.setTimeout(() => {
      setExpandedCluster((current) => current === activeSpider ? null : current);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [activeSpider]);

  const handleMapReady = useCallback((map: L.Map) => {
    setMapInstance(map);
  }, []);

  const handleCollapseSpiderfy = useCallback(() => {
    setExpandedCluster(null);
  }, []);

  const handleFocusGlobeReady = useCallback(
    (globeId: string, spiderfyClusterKey: string | null) => {
      const map = mapRef.current;
      if (map && spiderfyClusterKey) {
        const cluster = computeGlobeClusters(globes, map, map.getZoom()).find(
          ({ key }) => key === spiderfyClusterKey
        );
        if (cluster) setExpandedCluster({ cluster, globes, closing: false });
      }
      setPendingPopupId(globeId);
    },
    [globes]
  );

  const spiderCluster = activeSpider?.cluster;
  const spiderIds = useMemo(
    () => new Set(spiderCluster?.items.map(({ id }) => id)),
    [spiderCluster]
  );

  const clusters = useMemo(() => {
    if (!mapInstance) return [];
    const availableGlobes = spiderIds.size ? globes.filter(({ id }) => !spiderIds.has(id)) : globes;
    return computeGlobeClusters(availableGlobes, mapInstance, currentZoom);
  }, [globes, mapInstance, currentZoom, spiderIds]);

  // Preserve the expanded members even when ordinary clusters change at a new zoom.
  const spiderMembers = useMemo(() => {
    if (!spiderCluster || !mapInstance) return [];
    return computeSpiderfyPositions({
      ...spiderCluster,
      centerPoint: mapInstance.project(spiderCluster.center, currentZoom),
    }, mapInstance, currentZoom);
  }, [spiderCluster, mapInstance, currentZoom]);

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
  }, [pendingPopupId, selectedGlobe, clusters, spiderMembers]);

  const icons = useMemo(() => {
    const map = new Map<string, L.DivIcon>();
    for (const globe of globes) {
      map.set(globe.id, createSnowGlobeIcon(globe, RARITY_META[globe.rarity].color, false));
    }
    return map;
  }, [globes]);

  const selectedIcon = useMemo(
    () => selectedGlobe
      ? createSnowGlobeIcon(selectedGlobe, RARITY_META[selectedGlobe.rarity].color, true)
      : undefined,
    [selectedGlobe]
  );
  const spiderHubIcon = useMemo(() => createSpiderHubIcon(), []);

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
        setExpandedCluster({ cluster, globes, closing: false });

        panToAtCurrentZoom(map, cluster.center);
      } else {
        handleCollapseSpiderfy();
        const bounds = L.latLngBounds(
          cluster.items.map((item) => [item.lat, item.lng] as [number, number])
        );
        map.flyToBounds(bounds, {
          ...getClusterZoomPadding(map),
          maxZoom: 13,
          duration: 0.9,
        });
      }
    },
    [currentZoom, globes, handleCollapseSpiderfy]
  );

  const closeSpider = () => {
    if (!activeSpider || activeSpider.closing) return;

    const selected = selectedGlobeRef.current;
    if (selected && spiderIds.has(selected.id)) {
      selectedGlobeRef.current = null;
      onSelectGlobe(null);
      markerRefs.current.get(selected.id)?.closePopup();
    }
    setExpandedCluster({ ...activeSpider, closing: true });
  };

  const handleMapClick = () => {
    const selected = selectedGlobeRef.current;
    if (selected && spiderIds.has(selected.id)) {
      const marker = markerRefs.current.get(selected.id);
      if (marker?.isPopupOpen()) {
        marker.closePopup();
        return;
      }
    }

    closeSpider();
  };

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
        icon={isSelected ? selectedIcon : icons.get(globe.id)}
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
              panToAtCurrentZoom(map, centered);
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
            pane="tooltipPane"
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
          pane="popupPane"
          className="globe-popup"
          maxWidth={240}
          minWidth={240}
          closeOnClick={isSpiderfied ? false : undefined}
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
          onMapClick={handleMapClick}
          onCollapseSpiderfy={handleCollapseSpiderfy}
          onFocusGlobeReady={handleFocusGlobeReady}
        />

        <Pane name="globe-spider" className="globe-spider-pane">
          {spiderCluster && (
            <Fragment key={spiderCluster.key}>
              <span hidden className={activeSpider?.closing ? 'globe-spider-closing' : 'globe-spider-open'} />
              {spiderMembers.map((member) => (
                <Fragment key={`leg-${member.globe.id}`}>
                  <Polyline
                    positions={[member.origin, member.position]}
                    pathOptions={{
                      color: tile.isDark ? '#fbf3e4' : '#5c3419',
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
                position={spiderCluster.center}
                icon={spiderHubIcon}
                zIndexOffset={450}
                eventHandlers={{
                  click: (e) => {
                    L.DomEvent.stopPropagation(e);
                    closeSpider();
                  },
                }}
              />

              {spiderMembers.map((member) =>
                renderGlobeMarker(member.globe, member.position, true)
              )}
            </Fragment>
          )}
        </Pane>

        {clusters.map((cluster) => {
          if (cluster.items.length === 1) {
            const globe = cluster.items[0];
            return renderGlobeMarker(globe, [globe.lat, globe.lng], false);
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
