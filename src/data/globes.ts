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

export interface CollectionRule {
  text: string;
  subrules?: string[];
}

export const WHY_I_COLLECT = `
What started as a small collection became engulfed by my obsessive personality. I wanted some way of tracking the places I had visited, and globes became the clear choice to me because they're easy to find, fairly small, affordable, and look great on a shelf.

As I continued to collect, I became increasingly interested in finding the most unique and random globes, which is more difficult than you may imagine. Globes are mostly made for major cities, so finding ones for smaller cities, states, and especially landmarks can be extremely difficult.

For example, there are a ton variations of Salt Lake City globes, but Phoenix globes are very hard to find, even though it's a much larger city. These inconsistencies make globe hunting a pretty interesting challenge, especially once you obtain all of the major cities.

So now I'm always on the lookout for new additions to this collection!
`;

export const RULES: CollectionRule[] = [
  { text: 'Can be a city, state, landmark, or country' },
  { text: 'Cannot be a duplicate' },
  {
    text: 'Must be a place I’ve visited',
    subrules: [
      'On rare occasions, I’ll make an exception for a globe gifted by family',
    ],
  },
];

export const REGIONS: Region[] = ['West', 'Central', 'South', 'East', 'International'];
export const CATEGORIES: Category[] = ['City', 'State', 'Country', 'Landmark'];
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

export const RARITY_META: Record<
  GlobeRarity,
  { color: string; bg: string; border: string; label: string; description: string }
> = {
  Common: {
    color: '#3f4d61',
    bg: '#e6ebf0',
    border: '#94a3b8',
    label: 'Common',
    description: 'Popular cities and states; easy to find online.',
  },
  Uncommon: {
    color: '#047857',
    bg: '#d7f7e7',
    border: '#52c79a',
    label: 'Uncommon',
    description: 'Less-visited locations; sometimes annoying to find online.',
  },
  Rare: {
    color: '#6d28d9',
    bg: '#ece6ff',
    border: '#b49df9',
    label: 'Rare',
    description: 'Specific, notable locations; hard to find online.',
  },
  Legendary: {
    color: '#9a4408',
    bg: '#fdecc8',
    border: '#e5a43b',
    label: 'Legendary',
    description: 'Hard-to-reach locations; practically impossible to find online.',
  },
};

export const STORAGE_BUCKET = 'emmetts-travel-globes.firebasestorage.app';

export function getGlobeImageUrl(id: string): string {
  return `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encodeURIComponent(`globes/${id}.webp`)}?alt=media`;
}

export function getGlobeThumbUrl(id: string): string {
  return `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encodeURIComponent(`globes/thumbs/${id}.webp`)}?alt=media`;
}
