import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  PanelLeftClose,
  ScrollText,
  SearchX,
} from 'lucide-react';
import {
  Category,
  GlobeItem,
  GlobeRarity,
  RARITIES,
  RARITY_META,
  REGIONS,
  RULES,
  Region,
  WHY_I_COLLECT,
} from '../data/globes';
import { GlobeListItem } from './sidebar/GlobeListItem';
import { SidebarFilters } from './sidebar/SidebarFilters';

interface SidebarProps {
  allGlobes: GlobeItem[];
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
  allGlobes,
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
  const [showNotes, setShowNotes] = useState(false);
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
          <div className="brand-text">
            <h1>Emmett’s Travel Globes</h1>
            <p className="brand-sub">
              <strong>{allGlobes.length}</strong> unique snow globes collected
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

        <div className="notes-box">
          <button
            type="button"
            className="notes-toggle"
            onClick={() => setShowNotes((v) => !v)}
            aria-expanded={showNotes}
          >
            <span className="notes-toggle-left">
              <ScrollText size={14} />
              Collection Notes
            </span>
            {showNotes ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          {showNotes && (
            <div className="notes-content">
              <div className="notes-section">
                <h2 className="notes-section-title">Why Globes?</h2>
                <div className="notes-why">
                  {WHY_I_COLLECT.split(/\n\s*\n/)
                    .map((paragraph) => paragraph.trim())
                    .filter(Boolean)
                    .map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                </div>
              </div>
              <div className="notes-section">
                <h2 className="notes-section-title">Rules</h2>
                <ul className="rules-list">
                  {RULES.map((rule, idx) => (
                    <li key={idx}>
                      {rule.text}
                      {rule.subrules && rule.subrules.length > 0 && (
                        <ul className="rules-sublist">
                          {rule.subrules.map((subrule, subIdx) => (
                            <li key={subIdx}>{subrule}</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="notes-section">
                <h2 className="notes-section-title">Rarities</h2>
                <dl className="rarity-defs">
                  {RARITIES.map((rarity) => {
                    const meta = RARITY_META[rarity];
                    return (
                      <div key={rarity} className="rarity-def-row">
                        <dt>
                          <span
                            className="rarity-def-badge"
                            style={{
                              backgroundColor: meta.bg,
                              borderColor: meta.border,
                              color: meta.color,
                            }}
                          >
                            {meta.label}
                          </span>
                        </dt>
                        <dd>{meta.description}</dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            </div>
          )}
        </div>
      </div>

      <SidebarFilters
        allGlobes={allGlobes}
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
            <SearchX size={22} />
            <p>No travel globes match that filter.</p>
          </div>
        ) : (
          groupedGlobes.map(({ region, items }) => {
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
