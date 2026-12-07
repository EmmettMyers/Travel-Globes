import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_META,
  Category,
  GlobeItem,
  GlobeRarity,
  RARITIES,
  RARITY_META,
  REGIONS,
  Region,
} from '../../data/globes';

interface SidebarFiltersProps {
  allGlobes: GlobeItem[];
  filteredCount: number;
  selectedRegion: Region | 'All';
  onSelectRegion: (region: Region | 'All') => void;
  selectedCategory: Category | 'All';
  onSelectCategory: (category: Category | 'All') => void;
  selectedRarity: GlobeRarity | 'All';
  onSelectRarity: (rarity: GlobeRarity | 'All') => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function SidebarFilters({
  allGlobes,
  filteredCount,
  selectedRegion,
  onSelectRegion,
  selectedCategory,
  onSelectCategory,
  selectedRarity,
  onSelectRarity,
  searchQuery,
  onSearchChange,
}: SidebarFiltersProps) {
  const [showFilters, setShowFilters] = useState(false);

  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = { All: allGlobes.length };
    for (const r of REGIONS) counts[r] = 0;
    for (const g of allGlobes) counts[g.region] += 1;
    return counts;
  }, [allGlobes]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: 0 };
    for (const c of CATEGORIES) counts[c] = 0;
    const base = allGlobes.filter((g) => {
      if (selectedRegion !== 'All' && g.region !== selectedRegion) return false;
      if (selectedRarity !== 'All' && g.rarity !== selectedRarity) return false;
      return true;
    });
    counts.All = base.length;
    for (const g of base) counts[g.category] += 1;
    return counts;
  }, [allGlobes, selectedRegion, selectedRarity]);

  const rarityCounts = useMemo(() => {
    const counts: Record<string, number> = { All: 0 };
    for (const r of RARITIES) counts[r] = 0;
    const base = allGlobes.filter((g) => {
      if (selectedRegion !== 'All' && g.region !== selectedRegion) return false;
      if (selectedCategory !== 'All' && g.category !== selectedCategory) return false;
      return true;
    });
    counts.All = base.length;
    for (const g of base) counts[g.rarity] += 1;
    return counts;
  }, [allGlobes, selectedRegion, selectedCategory]);

  const activeFilterCount =
    (selectedRegion !== 'All' ? 1 : 0) +
    (selectedCategory !== 'All' ? 1 : 0) +
    (selectedRarity !== 'All' ? 1 : 0);

  const hasActiveFilters =
    activeFilterCount > 0 || searchQuery.trim() !== '';

  return (
    <div className="sidebar-filters">
      <div className="search-row">
        <div className="search-field">
          <Search size={15} className="search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search globes"
            aria-label="Search travel globes"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <button
          type="button"
          className={`filters-toggle-btn ${showFilters ? 'is-open' : ''} ${
            activeFilterCount > 0 ? 'has-active' : ''
          }`}
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
          aria-controls="sidebar-filter-panel"
          aria-label={
            activeFilterCount > 0
              ? `Toggle filters (${activeFilterCount} active)`
              : 'Toggle filters'
          }
        >
          <SlidersHorizontal size={14} />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="filters-badge">{activeFilterCount}</span>
          )}
        </button>
      </div>

      {!showFilters && activeFilterCount > 0 && (
        <div className="active-filters-bar">
          {selectedRegion !== 'All' && (
            <button
              type="button"
              className="active-filter-chip"
              onClick={() => onSelectRegion('All')}
            >
              {selectedRegion}
              <X size={12} />
            </button>
          )}
          {selectedCategory !== 'All' && (
            <button
              type="button"
              className="active-filter-chip"
              onClick={() => onSelectCategory('All')}
            >
              {CATEGORY_META[selectedCategory].plural}
              <X size={12} />
            </button>
          )}
          {selectedRarity !== 'All' && (
            <button
              type="button"
              className="active-filter-chip"
              onClick={() => onSelectRarity('All')}
              style={{
                backgroundColor: RARITY_META[selectedRarity].bg,
                borderColor: RARITY_META[selectedRarity].border,
                color: RARITY_META[selectedRarity].color,
              }}
            >
              {selectedRarity}
              <X size={12} />
            </button>
          )}
          <span className="results-counter active-filters-count">
            {filteredCount} of {allGlobes.length}
          </span>
        </div>
      )}

      {showFilters && (
        <div id="sidebar-filter-panel" className="filter-panel">
          <div className="filter-section">
            <div className="filter-label-row">
              <span className="filter-label">Region</span>
            </div>
            <div className="pill-row">
              <button
                type="button"
                className={`filter-pill ${selectedRegion === 'All' ? 'is-active' : ''}`}
                onClick={() => onSelectRegion('All')}
              >
                All <span className="pill-count">{regionCounts.All}</span>
              </button>
              {REGIONS.map((region) => {
                const isActive = selectedRegion === region;
                return (
                  <button
                    key={region}
                    type="button"
                    className={`filter-pill ${isActive ? 'is-active' : ''}`}
                    onClick={() => onSelectRegion(isActive ? 'All' : region)}
                  >
                    {region}
                    <span className="pill-count">{regionCounts[region]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="filter-section">
            <div className="filter-label-row">
              <span className="filter-label">Type</span>
            </div>
            <div className="pill-row">
              <button
                type="button"
                className={`filter-pill is-subtle ${selectedCategory === 'All' ? 'is-active' : ''}`}
                onClick={() => onSelectCategory('All')}
              >
                All <span className="pill-count">{categoryCounts.All}</span>
              </button>
              {CATEGORIES.map((category) => {
                const count = categoryCounts[category];
                if (count === 0 && selectedCategory !== category) return null;
                const meta = CATEGORY_META[category];
                const isActive = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    className={`filter-pill is-subtle ${isActive ? 'is-active' : ''}`}
                    onClick={() => onSelectCategory(isActive ? 'All' : category)}
                  >
                    {meta.plural}
                    <span className="pill-count">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="filter-section">
            <div className="filter-label-row">
              <span className="filter-label">Rarity</span>
            </div>
            <div className="pill-row">
              <button
                type="button"
                className={`filter-pill is-subtle ${selectedRarity === 'All' ? 'is-active' : ''}`}
                onClick={() => onSelectRarity('All')}
              >
                All <span className="pill-count">{rarityCounts.All}</span>
              </button>
              {RARITIES.map((rarity) => {
                const count = rarityCounts[rarity];
                const meta = RARITY_META[rarity];
                const isActive = selectedRarity === rarity;
                return (
                  <button
                    key={rarity}
                    type="button"
                    className={`filter-pill is-subtle ${isActive ? 'is-active' : ''}`}
                    style={
                      isActive
                        ? {
                            backgroundColor: meta.color,
                            borderColor: meta.color,
                            color: '#ffffff',
                          }
                        : undefined
                    }
                    onClick={() => onSelectRarity(isActive ? 'All' : rarity)}
                  >
                    {meta.label}
                    <span className="pill-count">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="filter-panel-footer">
            <span className="results-counter">
              Showing {filteredCount} of {allGlobes.length}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                className="reset-link"
                onClick={() => {
                  onSelectRegion('All');
                  onSelectCategory('All');
                  onSelectRarity('All');
                  onSearchChange('');
                }}
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
