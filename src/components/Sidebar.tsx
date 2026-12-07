import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Globe,
  PanelLeftClose,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import {
  Category,
  GLOBES,
  GlobeItem,
  GlobeRarity,
  RARITIES,
  REGIONS,
  REGION_META,
  RULES,
  Region,
} from '../data/globes';
import { GlobeListItem } from './sidebar/GlobeListItem';
import { SidebarFilters } from './sidebar/SidebarFilters';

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
  const [collapsedRegions, setCollapsedRegions] = useState<
    Partial<Record<Region, boolean>>
  >({});

  const toggleRegionGroup = (region: Region) => {
    setCollapsedRegions((prev) => ({
      ...prev,
      [region]: !prev[region],
    }));
  };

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

  return (
    <aside
      className={`sidebar ${isOpen ? 'is-open' : 'is-collapsed'}`}
      aria-hidden={!isOpen}
    >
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

      <SidebarFilters
        filteredCount={filteredGlobes.length}
        selectedRegion={selectedRegion}
        onSelectRegion={onSelectRegion}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        selectedRarity={selectedRarity}
        onSelectRarity={onSelectRarity}
        searchQuery={searchQuery}
        onSearchChange={onSearchChange}
      />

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
                    {items.map((globe) => (
                      <GlobeListItem
                        key={globe.id}
                        globe={globe}
                        isSelected={selectedGlobe?.id === globe.id}
                        onSelect={onSelectGlobe}
                        onCloseSidebar={onClose}
                      />
                    ))}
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
