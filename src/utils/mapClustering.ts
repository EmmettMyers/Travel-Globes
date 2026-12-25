import L from 'leaflet';
import { GlobeItem } from '../data/globes';
import { isMobileViewport } from './viewport';

export const CLUSTER_RADIUS_PX = 34;

export interface GlobeCluster {
  /** Deterministic key built from sorted member globe IDs */
  key: string;
  items: GlobeItem[];
  /** Geographic centroid of the cluster */
  center: [number, number];
  /** Screen-space centroid pixel at the zoom level used to compute the cluster */
  centerPoint: L.Point;
  /** Geographic diagonal span in degrees */
  spanDegrees: number;
}

export interface SpiderfiedMember {
  globe: GlobeItem;
  /** Fanned-out lat/lng for rendering the marker */
  position: [number, number];
  /** True geographic lat/lng for the leader line anchor */
  origin: [number, number];
}

interface InternalCluster {
  items: GlobeItem[];
  points: L.Point[];
  sumX: number;
  sumY: number;
  centerPoint: L.Point;
}

/**
 * Groups globes whose screen-space pins would overlap at the given zoom level.
 * Because Web Mercator projection depends only on zoom (not pan), clusters stay
 * completely stable while panning.
 */
export function computeGlobeClusters(
  globes: GlobeItem[],
  map: L.Map,
  zoom: number,
  radiusPx: number = CLUSTER_RADIUS_PX
): GlobeCluster[] {
  const clusters: InternalCluster[] = [];

  for (const globe of globes) {
    const pt = map.project([globe.lat, globe.lng], zoom);

    let closest: InternalCluster | null = null;
    let closestDist = radiusPx;

    for (const cluster of clusters) {
      const dist = cluster.centerPoint.distanceTo(pt);
      if (dist <= closestDist) {
        closest = cluster;
        closestDist = dist;
      }
    }

    if (closest) {
      closest.items.push(globe);
      closest.points.push(pt);
      closest.sumX += pt.x;
      closest.sumY += pt.y;
      const count = closest.items.length;
      closest.centerPoint = L.point(closest.sumX / count, closest.sumY / count);
    } else {
      clusters.push({
        items: [globe],
        points: [pt],
        sumX: pt.x,
        sumY: pt.y,
        centerPoint: pt,
      });
    }
  }

  return clusters.map((c) => {
    const sortedItems = [...c.items].sort((a, b) => a.name.localeCompare(b.name));
    const key = sortedItems.map((g) => g.id).join('|');

    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;

    for (const item of sortedItems) {
      if (item.lat < minLat) minLat = item.lat;
      if (item.lat > maxLat) maxLat = item.lat;
      if (item.lng < minLng) minLng = item.lng;
      if (item.lng > maxLng) maxLng = item.lng;
    }

    const spanDegrees = Math.hypot(maxLat - minLat, maxLng - minLng);
    const centerLatLng = map.unproject(c.centerPoint, zoom);

    return {
      key,
      items: sortedItems,
      center: [centerLatLng.lat, centerLatLng.lng],
      centerPoint: c.centerPoint,
      spanDegrees,
    };
  });
}

export function getClusterZoomPadding(map: L.Map) {
  const size = map.getSize();
  const mobile = isMobileViewport();
  const horizontal = Math.min(mobile ? 76 : 150, size.x * 0.35);
  const top = Math.min(mobile ? 104 : 150, size.y * 0.35);
  const bottom = Math.min(mobile ? 132 : 170, size.y * 0.35);

  return {
    paddingTopLeft: L.point(horizontal, top),
    paddingBottomRight: L.point(horizontal, bottom),
  };
}

/**
 * Decides whether clicking a cluster should spiderfy (fan out in place) or
 * zoom in to reveal geographic separation.
 */
export function shouldSpiderfyCluster(
  cluster: GlobeCluster,
  currentZoom: number,
  map: L.Map
): boolean {
  if (currentZoom >= 12) return true;
  if (cluster.spanDegrees <= 0.35) return true;

  // If fitting bounds wouldn't meaningfully zoom in further, spiderfy instead
  const bounds = L.latLngBounds(
    cluster.items.map((item) => [item.lat, item.lng] as [number, number])
  );
  const { paddingTopLeft, paddingBottomRight } = getClusterZoomPadding(map);
  const totalPadding = paddingTopLeft.add(paddingBottomRight);
  const targetZoom = map.getBoundsZoom(bounds, false, totalPadding);
  if (targetZoom <= currentZoom + 0.5) return true;

  return false;
}

/**
 * Fans out all globes in a cluster into a non-overlapping ring (or spiral for
 * larger clusters) around the cluster centroid, ordered by geographic direction
 * to minimize leader-line crossings.
 */
export function computeSpiderfyPositions(
  cluster: GlobeCluster,
  map: L.Map,
  zoom: number
): SpiderfiedMember[] {
  const n = cluster.items.length;
  const cx = cluster.centerPoint.x;
  const cy = cluster.centerPoint.y;

  // Order items by their compass angle around the centroid so leader lines rarely cross
  const ordered = [...cluster.items]
    .map((globe) => {
      const pt = map.project([globe.lat, globe.lng], zoom);
      const dx = pt.x - cx;
      const dy = pt.y - cy;
      const angle = Math.hypot(dx, dy) < 0.5 ? 0 : Math.atan2(dy, dx);
      return { globe, angle };
    })
    .sort((a, b) => a.angle - b.angle || a.globe.name.localeCompare(b.globe.name));

  const minPinSpacing = 52;
  const offsets: L.Point[] = [];

  if (n === 2) {
    // Neat horizontal pair; western item on the left, eastern item on the right
    const [first, second] = [...cluster.items].sort(
      (a, b) => a.lng - b.lng || a.name.localeCompare(b.name)
    );
    const radius = 36;
    const leftLatLng = map.unproject(L.point(cx - radius, cy), zoom);
    const rightLatLng = map.unproject(L.point(cx + radius, cy), zoom);
    return [
      {
        globe: first,
        position: [leftLatLng.lat, leftLatLng.lng],
        origin: [first.lat, first.lng],
      },
      {
        globe: second,
        position: [rightLatLng.lat, rightLatLng.lng],
        origin: [second.lat, second.lng],
      },
    ];
  }

  if (n <= 8) {
    const radius = Math.max(44, (n * minPinSpacing) / (2 * Math.PI));
    const startAngle = -Math.PI / 2;
    const angleStep = (2 * Math.PI) / n;
    for (let i = 0; i < n; i += 1) {
      const angle = startAngle + i * angleStep;
      offsets.push(L.point(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)));
    }
  } else {
    // Archimedean spiral for large clusters
    let radius = 44;
    let angle = -Math.PI / 2;
    for (let i = 0; i < n; i += 1) {
      offsets.push(L.point(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)));
      const angleStep = minPinSpacing / radius;
      angle += angleStep;
      radius += 4.2;
    }
  }

  return ordered.map(({ globe }, idx) => {
    const targetLatLng = map.unproject(offsets[idx], zoom);
    return {
      globe,
      position: [targetLatLng.lat, targetLatLng.lng],
      origin: [globe.lat, globe.lng],
    };
  });
}

/**
 * Finds a comfortable zoom level where the target globe is separated from its
 * neighbors, falling back to maxZoom if they are practically co-located.
 */
export function findUnclusteredZoom(
  globes: GlobeItem[],
  target: GlobeItem,
  map: L.Map,
  minZoom: number,
  maxZoom: number = 14
): { zoom: number; stillClusteredKey: string | null } {
  const start = Math.min(Math.ceil(minZoom), maxZoom);

  for (let z = start; z <= maxZoom; z += 1) {
    const clusters = computeGlobeClusters(globes, map, z);
    const containing = clusters.find((c) => c.items.some((g) => g.id === target.id));
    if (!containing || containing.items.length === 1) {
      return { zoom: z, stillClusteredKey: null };
    }
  }

  const maxClusters = computeGlobeClusters(globes, map, maxZoom);
  const containing = maxClusters.find((c) => c.items.some((g) => g.id === target.id));
  return {
    zoom: maxZoom,
    stillClusteredKey: containing && containing.items.length > 1 ? containing.key : null,
  };
}
