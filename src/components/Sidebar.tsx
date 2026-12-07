import { useMemo, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Globe,
  PanelLeftClose,
  ScrollText,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_META,
  Category,
  GLOBES,
  GlobeItem,
  GlobeRarity,
  RARITIES,
  RARITY_META,
  REGIONS,
  REGION_META,
  RULES,
  Region,
} from '../data/globes';

interface SidebarProps {
  filteredGlobes: GlobeItem[];
  selectedRegion: Region | 'All';
  onSelectRegion: (region: Region | 'All') => void;
  selectedCategory: Category | 'All';
  onSelectCategory: (category: Category | 'All') => void;
  selectedRarity: GlobeRarity | 'All';
  onSelectRarity: (rarity: GlobeRarity | 'All') => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedGlobe: GlobeItem | null;
  onSelectGlobe: (globe: GlobeItem) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({
  filteredGlobes,
  selectedRegion,
  onSelectRegion,
  selectedCategory,
  onSelectCategory,
  selectedRarity,
  onSelectRarity,
  searchQuery,
  onSearchChange,
  selectedGlobe,
  onSelectGlobe,
  isOpen,
  onClose,
}: SidebarProps) {
  const [showRules, setShowRules] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});
  const [collapsedRegions, setCollapsedRegions] = useState<
    Partial<Record<Region, boolean>>
  >({});

  const toggleRegionGroup = (region: Region) => {
    setCollapsedRegions((prev) => ({
      ...prev,
      [region]: !prev[region],
    }));
  };

  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = { All: GLOBES.length };
    for (const r of REGIONS) counts[r] = 0;
    for (const g of GLOBES) counts[g.region] += 1;
    return counts;
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: 0 };
    for (const c of CATEGORIES) counts[c] = 0;
    const base = GLOBES.filter((g) => {
      if (selectedRegion !== 'All' && g.region !== selectedRegion) return false;
      if (selectedRarity !== 'All' && g.rarity !== selectedRarity) return false;
      return true;
    });
    counts.All = base.length;
    for (const g of base) counts[g.category] += 1;
    return counts;
  }, [selectedRegion, selectedRarity]);

  const rarityCounts = useMemo(() => {
    const counts: Record<string, number> = { All: 0 };
    for (const r of RARITIES) counts[r] = 0;
    const base = GLOBES.filter((g) => {
      if (selectedRegion !== 'All' && g.region !== selectedRegion) return false;
      if (selectedCategory !== 'All' && g.category !== selectedCategory) return false;
      return true;
    });
    counts.All = base.length;
    for (const g of base) counts[g.rarity] += 1;
    return counts;
  }, [selectedRegion, selectedCategory]);

  const groupedGlobes = useMemo(() => {
    const groups: { region: Region; items: GlobeItem[] }[] = [];
    for (const region of REGIONS) {
      const items = filteredGlobes
        .filter((g) => g.region === region)
        .sort((a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity));
      if (items.length > 0) {
        groups.push({ region, items });
      }
    }
    return groups;
  }, [filteredGlobes]);

  const activeFilterCount =
    (selectedRegion !== 'All' ? 1 : 0) +
    (selectedCategory !== 'All' ? 1 : 0) +
    (selectedRarity !== 'All' ? 1 : 0);

  const hasActiveFilters =
    activeFilterCount > 0 || searchQuery.trim() !== '';

  return (
    <aside
      className={`sidebar ${isOpen ? 'is-open' : 'is-collapsed'}`}
      aria-hidden={!isOpen}
    >
      {/* Header */}
      <div className="sidebar-header">
        <div className="brand-row">
          <div className="brand-mark" aria-hidden="true">
            <Globe size={20} />
          </div>
          <div className="brand-text">
            <h1>Emmett’s Travel Globes</h1>
            <p className="brand-sub">
              <strong>{GLOBES.length}</strong> snow globes collected from travels
            </p>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Hide sidebar"
            title="Hide sidebar"
          >
            <PanelLeftClose size={17} />
          </button>
        </div>

        {/* Collapsible Rules */}
        <div className="rules-box">
          <button
            type="button"
            className="rules-toggle"
            onClick={() => setShowRules((v) => !v)}
            aria-expanded={showRules}
          >
            <span className="rules-toggle-left">
              <ScrollText size={14} />
              Collection Rules
            </span>
            {showRules ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          {showRules && (
            <ul className="rules-list">
              {RULES.map((rule, idx) => (
                <li key={idx}>{rule}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Search & Filters */}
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
                style={{
                  backgroundColor: REGION_META[selectedRegion].bg,
                  borderColor: REGION_META[selectedRegion].border,
                  color: REGION_META[selectedRegion].color,
                }}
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
                style={{
                  backgroundColor: CATEGORY_META[selectedCategory].bg,
                  borderColor: CATEGORY_META[selectedCategory].border,
                  color: CATEGORY_META[selectedCategory].color,
                }}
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
              {filteredGlobes.length} of {GLOBES.length}
            </span>
          </div>
        )}

        {showFilters && (
          <div id="sidebar-filter-panel" className="filter-panel">
            {/* Region Filter Pills */}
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
                  const meta = REGION_META[region];
                  const isActive = selectedRegion === region;
                  return (
                    <button
                      key={region}
                      type="button"
                      className={`filter-pill ${isActive ? 'is-active' : ''}`}
                      style={
                        isActive
                          ? {
                              backgroundColor: meta.color,
                              borderColor: meta.color,
                              color: '#ffffff',
                            }
                          : undefined
                      }
                      onClick={() => onSelectRegion(region)}
                    >
                      {region}
                      <span className="pill-count">{regionCounts[region]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Filter Pills */}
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
                      style={
                        isActive
                          ? {
                              backgroundColor: meta.color,
                              borderColor: meta.color,
                              color: '#ffffff',
                            }
                          : undefined
                      }
                      onClick={() => onSelectCategory(category)}
                    >
                      {meta.plural}
                      <span className="pill-count">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Rarity Filter Pills */}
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
                      onClick={() => onSelectRarity(rarity)}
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
                Showing {filteredGlobes.length} of {GLOBES.length}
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

      {/* Scrollable Globe List */}
      <div className="globe-list-scroll">
        {groupedGlobes.length === 0 ? (
          <div className="empty-state">
            <Sparkles size={22} />
            <p>No travel globes match that filter.</p>
          </div>
        ) : (
          groupedGlobes.map(({ region, items }) => {
            const regionMeta = REGION_META[region];
            const isCollapsed = Boolean(collapsedRegions[region]);
            return (
              <div key={region} className="region-group">
                <button
                  type="button"
                  className={`region-group-header ${isCollapsed ? 'is-collapsed' : ''}`}
                  onClick={() => toggleRegionGroup(region)}
                  aria-expanded={!isCollapsed}
                >
                  <ChevronDown size={14} className="region-group-chevron" />
                  <span
                    className="region-group-dot"
                    style={{ backgroundColor: regionMeta.color }}
                  />
                  <span className="region-group-title">{region}</span>
                  <span className="region-group-count">{items.length}</span>
                </button>

                {!isCollapsed && (
                  <ul className="globe-list">
                    {items.map((globe) => {
                      const isSelected = selectedGlobe?.id === globe.id;

                      return (
                        <li key={globe.id}>
                          <button
                            type="button"
                            className={`globe-row ${isSelected ? 'is-selected' : ''}`}
                            onClick={() => {
                              onSelectGlobe(globe);
                              if (window.innerWidth <= 840) {
                                onClose();
                              }
                            }}
                          >
                            <span
                              className="globe-row-thumb"
                              style={{
                                backgroundColor: regionMeta.bg,
                                borderColor: regionMeta.border,
                                color: regionMeta.color,
                              }}
                            >
                              {(globe.thumbnail ?? globe.image) && !failedImages[globe.id] ? (
                                <>
                                  {!loadedImages[globe.id] && (
                                    <span
                                      className="photo-spinner is-small"
                                      role="status"
                                      aria-label="Loading photo"
                                    />
                                  )}
                                  <img
                                    ref={(img) => {
                                      if (
                                        img &&
                                        img.complete &&
                                        img.naturalWidth > 0 &&
                                        !loadedImages[globe.id]
                                      ) {
                                        setLoadedImages((prev) =>
                                          prev[globe.id] ? prev : { ...prev, [globe.id]: true }
                                        );
                                      }
                                    }}
                                    src={globe.thumbnail ?? globe.image}
                                    alt={`${globe.name} travel globe`}
                                    className={`globe-row-thumb-img ${loadedImages[globe.id] ? 'is-loaded' : ''}`}
                                    loading="lazy"
                                    decoding="async"
                                    onLoad={() =>
                                      setLoadedImages((prev) =>
                                        prev[globe.id] ? prev : { ...prev, [globe.id]: true }
                                      )
                                    }
                                    onError={() =>
                                      setFailedImages((prev) =>
                                        prev[globe.id] ? prev : { ...prev, [globe.id]: true }
                                      )
                                    }
                                  />
                                </>
                              ) : (
                                <Camera size={14} strokeWidth={1.85} />
                              )}
                            </span>
                            <span className="globe-row-main">
                              <span className="globe-row-name">{globe.name}</span>
                              <span className="globe-row-sub">{globe.subtitle}</span>
                            </span>
                            <span
                              className="globe-row-rarity"
                              style={{
                                color: RARITY_META[globe.rarity].color,
                                backgroundColor: RARITY_META[globe.rarity].bg,
                                borderColor: RARITY_META[globe.rarity].border,
                              }}
                            >
                              {RARITY_META[globe.rarity].label}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
