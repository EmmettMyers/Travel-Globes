export type Region = 'West' | 'Central' | 'South' | 'East' | 'International';
export type Category = 'City' | 'State' | 'Country' | 'Landmark';
export type GlobeSize = 'Small' | 'Medium' | 'Large';
export type GlobeRarity = 'Common' | 'Uncommon' | 'Rare' | 'Legendary';

export interface GlobeItem {
  id: string;
  name: string;
  subtitle: string;
  region: Region;
  category: Category;
  size: GlobeSize;
  rarity: GlobeRarity;
  lat: number;
  lng: number;
  image?: string;
  thumbnail?: string;
}

export const RULES: string[] = [
  'Can be a city, state, landmark, or country',
  'Cannot be a duplicate',
  'Has to be a place I’ve been to OR a place my family has been to AND they bought the globe there',
];

export const REGIONS: Region[] = ['West', 'Central', 'South', 'East', 'International'];
export const CATEGORIES: Category[] = ['City', 'State', 'Country', 'Landmark'];
export const SIZES: GlobeSize[] = ['Small', 'Medium', 'Large'];
export const RARITIES: GlobeRarity[] = ['Common', 'Uncommon', 'Rare', 'Legendary'];

export const REGION_META: Record<
  Region,
  { color: string; bg: string; border: string; label: string }
> = {
  West: {
    color: '#0d9488',
    bg: '#f0fdfa',
    border: '#99f6e4',
    label: 'West',
  },
  Central: {
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
    label: 'Central',
  },
  South: {
    color: '#d97706',
    bg: '#fffbeb',
    border: '#fde68a',
    label: 'South',
  },
  East: {
    color: '#e11d48',
    bg: '#fff1f2',
    border: '#fecdd3',
    label: 'East',
  },
  International: {
    color: '#7c3aed',
    bg: '#f5f3ff',
    border: '#ddd6fe',
    label: 'International',
  },
};

export const CATEGORY_META: Record<
  Category,
  { color: string; bg: string; border: string; plural: string; zoom: number }
> = {
  City: {
    color: '#0284c7',
    bg: '#f0f9ff',
    border: '#bae6fd',
    plural: 'Cities',
    zoom: 10,
  },
  State: {
    color: '#16a34a',
    bg: '#f0fdf4',
    border: '#bbf7d0',
    plural: 'States',
    zoom: 6,
  },
  Country: {
    color: '#7c3aed',
    bg: '#f5f3ff',
    border: '#ddd6fe',
    plural: 'Countries',
    zoom: 5,
  },
  Landmark: {
    color: '#ea580c',
    bg: '#fff7ed',
    border: '#fed7aa',
    plural: 'Landmarks',
    zoom: 13,
  },
};

export const SIZE_META: Record<
  GlobeSize,
  { color: string; bg: string; border: string; label: string }
> = {
  Small: {
    color: '#0891b2',
    bg: '#ecfeff',
    border: '#a5f3fc',
    label: 'Small',
  },
  Medium: {
    color: '#475569',
    bg: '#f1f5f9',
    border: '#cbd5e1',
    label: 'Medium',
  },
  Large: {
    color: '#b45309',
    bg: '#fffbeb',
    border: '#fcd34d',
    label: 'Large',
  },
};

export const RARITY_META: Record<
  GlobeRarity,
  { color: string; bg: string; border: string; label: string }
> = {
  Common: {
    color: '#475569',
    bg: '#f1f5f9',
    border: '#cbd5e1',
    label: 'Common',
  },
  Uncommon: {
    color: '#059669',
    bg: '#ecfdf5',
    border: '#a7f3d0',
    label: 'Uncommon',
  },
  Rare: {
    color: '#7c3aed',
    bg: '#f5f3ff',
    border: '#ddd6fe',
    label: 'Rare',
  },
  Legendary: {
    color: '#b45309',
    bg: '#fffbeb',
    border: '#fcd34d',
    label: 'Legendary',
  },
};

export const STORAGE_BUCKET = 'emmetts-travel-globes.firebasestorage.app';

export function getGlobeImageUrl(id: string): string {
  return `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encodeURIComponent(`globes/${id}.webp`)}?alt=media`;
}

export function getGlobeThumbUrl(id: string): string {
  return `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encodeURIComponent(`globes/thumbs/${id}.webp`)}?alt=media`;
}

const RAW_GLOBES: GlobeItem[] = [
  // ========================
  // CENTRAL — Cities (9)
  // ========================
  { id: 'kansas-city', name: 'Kansas City', subtitle: 'Missouri / Kansas', region: 'Central', category: 'City', size: 'Small', rarity: 'Common', lat: 39.0997, lng: -94.5786 },
  { id: 'st-louis', name: 'St. Louis', subtitle: 'Missouri', region: 'Central', category: 'City', size: 'Medium', rarity: 'Common', lat: 38.627, lng: -90.1994 },
  { id: 'indianapolis', name: 'Indianapolis', subtitle: 'Indiana', region: 'Central', category: 'City', size: 'Medium', rarity: 'Uncommon', lat: 39.7684, lng: -86.1581 },
  { id: 'omaha', name: 'Omaha', subtitle: 'Nebraska', region: 'Central', category: 'City', size: 'Medium', rarity: 'Uncommon', lat: 41.2565, lng: -95.9345 },
  { id: 'lincoln', name: 'Lincoln', subtitle: 'Nebraska', region: 'Central', category: 'City', size: 'Medium', rarity: 'Uncommon', lat: 40.8136, lng: -96.7026 },
  { id: 'chicago', name: 'Chicago', subtitle: 'Illinois', region: 'Central', category: 'City', size: 'Medium', rarity: 'Common', lat: 41.8781, lng: -87.6298 },
  { id: 'cleveland', name: 'Cleveland', subtitle: 'Ohio', region: 'Central', category: 'City', size: 'Medium', rarity: 'Uncommon', lat: 41.4993, lng: -81.6944 },
  { id: 'detroit', name: 'Detroit', subtitle: 'Michigan', region: 'Central', category: 'City', size: 'Large', rarity: 'Uncommon', lat: 42.3314, lng: -83.0458 },
  { id: 'des-moines', name: 'Des Moines', subtitle: 'Iowa', region: 'Central', category: 'City', size: 'Medium', rarity: 'Uncommon', lat: 41.5868, lng: -93.625 },

  // CENTRAL — States (8)
  { id: 'state-minnesota', name: 'Minnesota', subtitle: 'United States', region: 'Central', category: 'State', size: 'Medium', rarity: 'Uncommon', lat: 46.7296, lng: -94.6859 },
  { id: 'state-iowa', name: 'Iowa', subtitle: 'United States', region: 'Central', category: 'State', size: 'Medium', rarity: 'Uncommon', lat: 41.878, lng: -93.0977 },
  { id: 'state-wisconsin', name: 'Wisconsin', subtitle: 'United States', region: 'Central', category: 'State', size: 'Small', rarity: 'Uncommon', lat: 43.7844, lng: -88.7879 },
  { id: 'state-nebraska', name: 'Nebraska', subtitle: 'United States', region: 'Central', category: 'State', size: 'Medium', rarity: 'Uncommon', lat: 41.4925, lng: -99.9018 },
  { id: 'state-illinois', name: 'Illinois', subtitle: 'United States', region: 'Central', category: 'State', size: 'Small', rarity: 'Common', lat: 40.6331, lng: -89.3985 },
  { id: 'state-kansas', name: 'Kansas', subtitle: 'United States', region: 'Central', category: 'State', size: 'Small', rarity: 'Uncommon', lat: 39.0119, lng: -98.4842 },
  { id: 'state-ohio', name: 'Ohio', subtitle: 'United States', region: 'Central', category: 'State', size: 'Medium', rarity: 'Common', lat: 40.4173, lng: -82.9071 },
  { id: 'state-michigan', name: 'Michigan', subtitle: 'United States', region: 'Central', category: 'State', size: 'Medium', rarity: 'Uncommon', lat: 44.3148, lng: -85.6024 },

  // CENTRAL — Landmarks (8)
  { id: 'wrigley-field', name: 'Wrigley Field', subtitle: 'Chicago, Illinois', region: 'Central', category: 'Landmark', size: 'Medium', rarity: 'Rare', lat: 41.9484, lng: -87.6553 },
  { id: 'mount-rushmore', name: 'Mount Rushmore', subtitle: 'Keystone, South Dakota', region: 'Central', category: 'Landmark', size: 'Medium', rarity: 'Uncommon', lat: 43.8791, lng: -103.4591 },
  { id: 'university-of-nebraska', name: 'University of Nebraska', subtitle: 'Lincoln, Nebraska', region: 'Central', category: 'Landmark', size: 'Large', rarity: 'Rare', lat: 40.8202, lng: -96.7005 },
  { id: 'lake-of-the-ozarks', name: 'Lake of the Ozarks', subtitle: 'Missouri', region: 'Central', category: 'Landmark', size: 'Large', rarity: 'Uncommon', lat: 38.1806, lng: -92.6991 },
  { id: 'cedar-point-tt2', name: 'Cedar Point TT2', subtitle: 'Sandusky, Ohio', region: 'Central', category: 'Landmark', size: 'Large', rarity: 'Legendary', lat: 41.4822, lng: -82.6835 },
  { id: 'worlds-largest-truckstop', name: 'World’s Largest Truckstop', subtitle: 'Iowa 80 · Walcott, Iowa', region: 'Central', category: 'Landmark', size: 'Large', rarity: 'Legendary', lat: 41.6177, lng: -90.7787 },
  { id: 'cloud-gate', name: 'Cloud Gate', subtitle: 'Millennium Park · Chicago, Illinois', region: 'Central', category: 'Landmark', size: 'Small', rarity: 'Common', lat: 41.8827, lng: -87.6233 },
  { id: 'henry-doorly-zoo', name: 'Henry Doorly Zoo', subtitle: 'Omaha, Nebraska', region: 'Central', category: 'Landmark', size: 'Small', rarity: 'Rare', lat: 41.2256, lng: -95.9284 },

  // ========================
  // SOUTH — Cities (11)
  // ========================
  { id: 'dallas', name: 'Dallas', subtitle: 'Texas', region: 'South', category: 'City', size: 'Small', rarity: 'Common', lat: 32.7767, lng: -96.797 },
  { id: 'san-antonio', name: 'San Antonio', subtitle: 'Texas', region: 'South', category: 'City', size: 'Medium', rarity: 'Common', lat: 29.4241, lng: -98.4936 },
  { id: 'atlanta', name: 'Atlanta', subtitle: 'Georgia', region: 'South', category: 'City', size: 'Medium', rarity: 'Common', lat: 33.749, lng: -84.388 },
  { id: 'birmingham', name: 'Birmingham', subtitle: 'Alabama', region: 'South', category: 'City', size: 'Small', rarity: 'Uncommon', lat: 33.5186, lng: -86.8104 },
  { id: 'nashville', name: 'Nashville', subtitle: 'Tennessee', region: 'South', category: 'City', size: 'Medium', rarity: 'Common', lat: 36.1627, lng: -86.7816 },
  { id: 'knoxville', name: 'Knoxville', subtitle: 'Tennessee', region: 'South', category: 'City', size: 'Medium', rarity: 'Uncommon', lat: 35.9606, lng: -83.9207 },
  { id: 'houston', name: 'Houston', subtitle: 'Texas', region: 'South', category: 'City', size: 'Small', rarity: 'Common', lat: 29.7604, lng: -95.3698 },
  { id: 'austin', name: 'Austin', subtitle: 'Texas', region: 'South', category: 'City', size: 'Small', rarity: 'Common', lat: 30.2672, lng: -97.7431 },
  { id: 'charlotte', name: 'Charlotte', subtitle: 'North Carolina', region: 'South', category: 'City', size: 'Medium', rarity: 'Uncommon', lat: 35.2271, lng: -80.8431 },
  { id: 'marco-island', name: 'Marco Island', subtitle: 'Florida', region: 'South', category: 'City', size: 'Large', rarity: 'Rare', lat: 25.9397, lng: -81.7075 },
  { id: 'fort-myers', name: 'Fort Myers', subtitle: 'Florida', region: 'South', category: 'City', size: 'Small', rarity: 'Uncommon', lat: 26.6406, lng: -81.8723 },

  // SOUTH — States (4)
  { id: 'state-oklahoma', name: 'Oklahoma', subtitle: 'United States', region: 'South', category: 'State', size: 'Medium', rarity: 'Uncommon', lat: 35.5653, lng: -96.9289 },
  { id: 'state-tennessee', name: 'Tennessee', subtitle: 'United States', region: 'South', category: 'State', size: 'Medium', rarity: 'Common', lat: 35.5175, lng: -86.5804 },
  { id: 'state-florida', name: 'Florida', subtitle: 'United States', region: 'South', category: 'State', size: 'Medium', rarity: 'Common', lat: 27.6648, lng: -81.5158 },
  { id: 'state-texas', name: 'Texas', subtitle: 'United States', region: 'South', category: 'State', size: 'Medium', rarity: 'Common', lat: 31.9686, lng: -99.9018 },

  // SOUTH — Landmarks (4)
  { id: 'disney-world', name: 'Disney World', subtitle: 'Lake Buena Vista, Florida', region: 'South', category: 'Landmark', size: 'Large', rarity: 'Common', lat: 28.3852, lng: -81.5639 },
  { id: 'clearwater-aquarium', name: 'Clearwater Aquarium', subtitle: 'Clearwater, Florida', region: 'South', category: 'Landmark', size: 'Medium', rarity: 'Rare', lat: 27.9769, lng: -82.8195 },
  { id: 'smoky-mountains', name: 'Smoky Mountains', subtitle: 'Great Smoky Mountains · TN / NC', region: 'South', category: 'Landmark', size: 'Medium', rarity: 'Uncommon', lat: 35.6118, lng: -83.4895 },
  { id: 'hilton-head', name: 'Hilton Head', subtitle: 'Hilton Head Island, South Carolina', region: 'South', category: 'Landmark', size: 'Medium', rarity: 'Uncommon', lat: 32.2163, lng: -80.7526 },

  // ========================
  // WEST — Cities (13)
  // ========================
  { id: 'los-angeles', name: 'Los Angeles', subtitle: 'California', region: 'West', category: 'City', size: 'Medium', rarity: 'Common', lat: 34.0522, lng: -118.2437 },
  { id: 'san-francisco', name: 'San Francisco', subtitle: 'California', region: 'West', category: 'City', size: 'Medium', rarity: 'Common', lat: 37.7749, lng: -122.4194 },
  { id: 'las-vegas', name: 'Las Vegas', subtitle: 'Nevada', region: 'West', category: 'City', size: 'Medium', rarity: 'Common', lat: 36.1699, lng: -115.1398 },
  { id: 'seattle', name: 'Seattle', subtitle: 'Washington', region: 'West', category: 'City', size: 'Medium', rarity: 'Common', lat: 47.6062, lng: -122.3321 },
  { id: 'maui', name: 'Maui', subtitle: 'Hawaii', region: 'West', category: 'City', size: 'Medium', rarity: 'Rare', lat: 20.7984, lng: -156.3319 },
  { id: 'portland', name: 'Portland', subtitle: 'Oregon', region: 'West', category: 'City', size: 'Medium', rarity: 'Common', lat: 45.5152, lng: -122.6784 },
  { id: 'denver', name: 'Denver', subtitle: 'Colorado', region: 'West', category: 'City', size: 'Small', rarity: 'Common', lat: 39.7392, lng: -104.9903 },
  { id: 'breckenridge', name: 'Breckenridge', subtitle: 'Colorado', region: 'West', category: 'City', size: 'Medium', rarity: 'Uncommon', lat: 39.4817, lng: -106.0384 },
  { id: 'salt-lake-city', name: 'Salt Lake City', subtitle: 'Utah', region: 'West', category: 'City', size: 'Medium', rarity: 'Uncommon', lat: 40.7608, lng: -111.891 },
  { id: 'sacramento', name: 'Sacramento', subtitle: 'California', region: 'West', category: 'City', size: 'Medium', rarity: 'Uncommon', lat: 38.5816, lng: -121.4944 },
  { id: 'santa-cruz', name: 'Santa Cruz', subtitle: 'California', region: 'West', category: 'City', size: 'Small', rarity: 'Uncommon', lat: 36.9741, lng: -122.0308 },
  { id: 'monterey', name: 'Monterey', subtitle: 'California', region: 'West', category: 'City', size: 'Small', rarity: 'Uncommon', lat: 36.6002, lng: -121.8947 },
  { id: 'phoenix', name: 'Phoenix', subtitle: 'Arizona', region: 'West', category: 'City', size: 'Small', rarity: 'Common', lat: 33.4484, lng: -112.074 },

  // WEST — States (7)
  { id: 'state-california', name: 'California', subtitle: 'United States', region: 'West', category: 'State', size: 'Medium', rarity: 'Common', lat: 36.7783, lng: -119.4179 },
  { id: 'state-washington', name: 'Washington', subtitle: 'United States', region: 'West', category: 'State', size: 'Small', rarity: 'Common', lat: 47.7511, lng: -120.7401 },
  { id: 'state-arizona', name: 'Arizona', subtitle: 'United States', region: 'West', category: 'State', size: 'Medium', rarity: 'Common', lat: 34.0489, lng: -111.0937 },
  { id: 'state-wyoming', name: 'Wyoming', subtitle: 'United States', region: 'West', category: 'State', size: 'Medium', rarity: 'Uncommon', lat: 43.076, lng: -107.2903 },
  { id: 'state-utah', name: 'Utah', subtitle: 'United States', region: 'West', category: 'State', size: 'Small', rarity: 'Uncommon', lat: 39.321, lng: -111.0937 },
  { id: 'state-nevada', name: 'Nevada', subtitle: 'United States', region: 'West', category: 'State', size: 'Small', rarity: 'Common', lat: 38.8026, lng: -116.4194 },
  { id: 'state-colorado', name: 'Colorado', subtitle: 'United States', region: 'West', category: 'State', size: 'Medium', rarity: 'Common', lat: 39.5501, lng: -105.7821 },

  // WEST — Landmarks (12)
  { id: 'route-66', name: 'Route 66', subtitle: 'Historic Route 66 · Arizona', region: 'West', category: 'Landmark', size: 'Medium', rarity: 'Uncommon', lat: 35.3256, lng: -112.8774 },
  { id: 'hoover-dam', name: 'Hoover Dam', subtitle: 'Nevada / Arizona Border', region: 'West', category: 'Landmark', size: 'Medium', rarity: 'Common', lat: 36.016, lng: -114.7377 },
  { id: 'redwood-forest', name: 'Redwood Forest', subtitle: 'Redwood National Park, California', region: 'West', category: 'Landmark', size: 'Large', rarity: 'Rare', lat: 41.2132, lng: -124.0046 },
  { id: 'golden-gate-bridge', name: 'Golden Gate Bridge', subtitle: 'San Francisco, California', region: 'West', category: 'Landmark', size: 'Large', rarity: 'Common', lat: 37.8199, lng: -122.4783 },
  { id: 'multnomah-falls', name: 'Multnomah Falls', subtitle: 'Columbia River Gorge, Oregon', region: 'West', category: 'Landmark', size: 'Large', rarity: 'Rare', lat: 45.5762, lng: -122.1158 },
  { id: 'cannon-beach', name: 'Cannon Beach', subtitle: 'Oregon Coast', region: 'West', category: 'Landmark', size: 'Large', rarity: 'Rare', lat: 45.8918, lng: -123.9615 },
  { id: 'tracy-aviary', name: 'Tracy Aviary', subtitle: 'Salt Lake City, Utah', region: 'West', category: 'Landmark', size: 'Medium', rarity: 'Legendary', lat: 40.7438, lng: -111.8736 },
  { id: 'lake-tahoe', name: 'Lake Tahoe', subtitle: 'California / Nevada', region: 'West', category: 'Landmark', size: 'Medium', rarity: 'Uncommon', lat: 39.0968, lng: -120.0324 },
  { id: 'alcatraz-island', name: 'Alcatraz Island', subtitle: 'San Francisco Bay, California', region: 'West', category: 'Landmark', size: 'Small', rarity: 'Uncommon', lat: 37.827, lng: -122.423 },
  { id: 'space-needle', name: 'Space Needle', subtitle: 'Seattle, Washington', region: 'West', category: 'Landmark', size: 'Medium', rarity: 'Common', lat: 47.6205, lng: -122.3493 },
  { id: 'nasa-ames', name: 'NASA Ames', subtitle: 'Moffett Field · Mountain View, California', region: 'West', category: 'Landmark', size: 'Large', rarity: 'Legendary', lat: 37.4152, lng: -122.0626 },
  { id: 'cable-car-museum', name: 'Cable Car Museum', subtitle: 'San Francisco, California', region: 'West', category: 'Landmark', size: 'Large', rarity: 'Rare', lat: 37.7948, lng: -122.4117 },

  // ========================
  // EAST — Cities (5)
  // ========================
  { id: 'philadelphia', name: 'Philadelphia', subtitle: 'Pennsylvania', region: 'East', category: 'City', size: 'Medium', rarity: 'Common', lat: 39.9526, lng: -75.1652 },
  { id: 'washington-dc', name: 'Washington D.C.', subtitle: 'District of Columbia', region: 'East', category: 'City', size: 'Large', rarity: 'Common', lat: 38.9072, lng: -77.0369 },
  { id: 'boston', name: 'Boston', subtitle: 'Massachusetts', region: 'East', category: 'City', size: 'Small', rarity: 'Common', lat: 42.3601, lng: -71.0589 },
  { id: 'pittsburgh', name: 'Pittsburgh', subtitle: 'Pennsylvania', region: 'East', category: 'City', size: 'Medium', rarity: 'Uncommon', lat: 40.4406, lng: -79.9959 },
  { id: 'new-york-city', name: 'New York City', subtitle: 'New York', region: 'East', category: 'City', size: 'Small', rarity: 'Common', lat: 40.7128, lng: -74.006 },

  // EAST — States (1)
  { id: 'state-new-york', name: 'New York', subtitle: 'United States', region: 'East', category: 'State', size: 'Small', rarity: 'Common', lat: 42.9538, lng: -75.5268 },

  // EAST — Landmarks (1)
  { id: 'empire-state-building', name: 'Empire State Building', subtitle: 'New York City, New York', region: 'East', category: 'Landmark', size: 'Medium', rarity: 'Common', lat: 40.7484, lng: -73.9857 },

  // ========================
  // INTERNATIONAL — Cities (2)
  // ========================
  { id: 'london', name: 'London', subtitle: 'United Kingdom', region: 'International', category: 'City', size: 'Medium', rarity: 'Rare', lat: 51.5072, lng: -0.1276 },
  { id: 'hong-kong', name: 'Hong Kong', subtitle: 'China', region: 'International', category: 'City', size: 'Medium', rarity: 'Legendary', lat: 22.3193, lng: 114.1694 },

  // INTERNATIONAL — Countries (1)
  { id: 'country-germany', name: 'Germany', subtitle: 'Europe', region: 'International', category: 'Country', size: 'Medium', rarity: 'Rare', lat: 51.1657, lng: 10.4515 },

  // INTERNATIONAL — Landmarks (2)
  { id: 'shakespeares-globe', name: 'Shakespeare’s Globe', subtitle: 'London, United Kingdom', region: 'International', category: 'Landmark', size: 'Small', rarity: 'Legendary', lat: 51.5081, lng: -0.0972 },
  { id: 'stonehenge', name: 'Stonehenge', subtitle: 'Wiltshire, United Kingdom', region: 'International', category: 'Landmark', size: 'Small', rarity: 'Rare', lat: 51.1789, lng: -1.8262 },
];

export const GLOBES: GlobeItem[] = RAW_GLOBES.map((globe) => ({
  ...globe,
  image: globe.image ?? getGlobeImageUrl(globe.id),
  thumbnail: globe.thumbnail ?? getGlobeThumbUrl(globe.id),
}));
