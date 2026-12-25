import L from 'leaflet';
import { Category, GlobeItem, RARITIES, RARITY_META } from '../../data/globes';
import { GlobeCluster } from '../../utils/mapClustering';

export type MapTheme = 'atlas' | 'clean' | 'streets' | 'satellite';

export const TILE_LAYERS: Record<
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

export const CONTINENTAL_US_BOUNDS: L.LatLngBoundsExpression = [
  [24.3, -125.5],
  [49.5, -66.5],
];

// Half of total vertical span: selected pin (~46px) + tip (~12px) + square-photo popup (~355px)
const MODAL_AND_PIN_HALF_HEIGHT = 206;

export function getCenteredLatLng(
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

export const LANDMARK_PATH =
  'M16 7.5L17.6 11.4L21.5 13L17.6 14.6L16 18.5L14.4 14.6L10.5 13L14.4 11.4Z';
export const STATE_PATH = 'M16 8.2L20.8 13L16 17.8L11.2 13Z';

function getInnerGlyphMarkup(category: Category): string {
  switch (category) {
    case 'Landmark':
      return `<path d="${LANDMARK_PATH}" fill="#ffffff" />`;
    case 'State':
      return `<path d="${STATE_PATH}" fill="none" stroke="#ffffff" stroke-width="2" stroke-linejoin="round" />`;
    case 'Country':
      return `<circle cx="16" cy="13" r="4.3" fill="none" stroke="#ffffff" stroke-width="1.6" /><ellipse cx="16" cy="13" rx="2.1" ry="4.3" fill="none" stroke="#ffffff" stroke-width="1.3" /><line x1="11.8" y1="13" x2="20.2" y2="13" stroke="#ffffff" stroke-width="1.3" />`;
    case 'City':
    default:
      return `<circle cx="16" cy="13" r="3.4" fill="#ffffff" />`;
  }
}

export function createSnowGlobeIcon(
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
        <path d="M9.5 26.5C9.5 25.4 10.4 24.5 11.5 24.5H20.5C21.6 24.5 22.5 25.4 22.5 26.5L24 31.2C24.3 32.1 23.6 33 22.7 33H9.3C8.4 33 7.7 32.1 8 31.2L9.5 26.5Z" fill="#1e293b" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round" />
        <circle cx="16" cy="13.5" r="11.5" fill="${color}" stroke="#ffffff" stroke-width="2" />
        <path d="M9.8 8.8C11.1 7.1 13.1 6.1 15.3 6" stroke="rgba(255,255,255,0.55)" stroke-width="1.8" stroke-linecap="round" />
        ${getInnerGlyphMarkup(globe.category)}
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

export function getClusterColor(cluster: GlobeCluster): string {
  let highestIndex = 0;
  for (const item of cluster.items) {
    const idx = RARITIES.indexOf(item.rarity);
    if (idx > highestIndex) highestIndex = idx;
  }
  return RARITY_META[RARITIES[highestIndex]].color;
}

export function createClusterIcon(cluster: GlobeCluster): L.DivIcon {
  const count = cluster.items.length;
  const color = getClusterColor(cluster);
  const isLarge = count >= 10;
  const width = isLarge ? 44 : 40;
  const height = isLarge ? 48 : 44;
  const fontSize = isLarge ? 12.5 : 13.5;

  const svg = `
    <div class="globe-cluster-wrapper" style="--cluster-color: ${color}">
      <svg width="${width}" height="${height}" viewBox="0 0 40 44" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="20" cy="17.5" r="16.2" fill="${color}" fill-opacity="0.2" />
        <path d="M12.5 32.8C12.5 31.6 13.5 30.6 14.7 30.6H25.3C26.5 30.6 27.5 31.6 27.5 32.8L29.2 38.2C29.5 39.2 28.7 40.2 27.7 40.2H12.3C11.3 40.2 10.5 39.2 10.8 38.2L12.5 32.8Z" fill="#1e293b" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round" />
        <circle cx="20" cy="17.5" r="13.5" fill="${color}" stroke="#ffffff" stroke-width="2.4" />
        <path d="M12.6 11.8C14.1 9.8 16.5 8.7 19.1 8.5" stroke="rgba(255,255,255,0.5)" stroke-width="1.9" stroke-linecap="round" />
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

export function createSpiderHubIcon(): L.DivIcon {
  const html = `
    <div class="spider-hub" title="Collapse nearby globes">
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
        <path d="M2 2l6 6M8 2L2 8" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />
      </svg>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-globe-div-icon',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}
