import { Plus, Search, X } from 'lucide-react';
import {
  CATEGORIES,
  Category,
  GlobeRarity,
  RARITIES,
  REGIONS,
  Region,
} from '../../data/globes';

interface AdminToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  regionFilter: Region | 'All';
  onRegionChange: (region: Region | 'All') => void;
  categoryFilter: Category | 'All';
  onCategoryChange: (category: Category | 'All') => void;
  rarityFilter: GlobeRarity | 'All';
  onRarityChange: (rarity: GlobeRarity | 'All') => void;
  onAddGlobe: () => void;
}

export function AdminToolbar({
  searchQuery,
  onSearchChange,
  regionFilter,
  onRegionChange,
  categoryFilter,
  onCategoryChange,
  rarityFilter,
  onRarityChange,
  onAddGlobe,
}: AdminToolbarProps) {
  return (
    <div className="admin-toolbar">
      <div className="admin-search-box">
        <Search size={15} className="admin-search-icon" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by name, subtitle, or ID…"
          aria-label="Search globes"
        />
        {searchQuery && (
          <button
            type="button"
            className="admin-search-clear"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="admin-filter-selects">
        <select
          value={regionFilter}
          onChange={(e) => onRegionChange(e.target.value as Region | 'All')}
          aria-label="Filter by region"
        >
          <option value="All">All Regions</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value as Category | 'All')}
          aria-label="Filter by category"
        >
          <option value="All">All Types</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={rarityFilter}
          onChange={(e) =>
            onRarityChange(e.target.value as GlobeRarity | 'All')
          }
          aria-label="Filter by rarity"
        >
          <option value="All">All Rarities</option>
          {RARITIES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        className="admin-btn admin-btn-primary admin-add-btn"
        onClick={onAddGlobe}
        aria-label="Add globe"
      >
        <Plus size={16} />
        <span>Add</span>
      </button>
    </div>
  );
}
