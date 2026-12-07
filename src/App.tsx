import { useCallback, useMemo, useRef, useState } from 'react';
import { PanelLeftOpen } from 'lucide-react';
import { Category, GLOBES, GlobeItem, GlobeRarity, Region } from './data/globes';
import { GlobeMap, ViewCommand } from './components/GlobeMap';
import { Sidebar } from './components/Sidebar';
import { isMobileViewport } from './utils/viewport';

export default function App() {
  const [selectedRegion, setSelectedRegion] = useState<Region | 'All'>('All');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [selectedRarity, setSelectedRarity] = useState<GlobeRarity | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGlobe, setSelectedGlobe] = useState<GlobeItem | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => !isMobileViewport());

  const commandCounter = useRef(0);
  const [viewCommand, setViewCommand] = useState<ViewCommand | null>(null);

  const issueViewCommand = useCallback(
    (command: Omit<ViewCommand, 'id'>) => {
      commandCounter.current += 1;
      setViewCommand({ ...command, id: commandCounter.current });
    },
    []
  );

  const filteredGlobes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GLOBES.filter((globe) => {
      if (selectedRegion !== 'All' && globe.region !== selectedRegion) {
        return false;
      }
      if (selectedCategory !== 'All' && globe.category !== selectedCategory) {
        return false;
      }
      if (selectedRarity !== 'All' && globe.rarity !== selectedRarity) {
        return false;
      }
      if (q) {
        const haystack = `${globe.name} ${globe.subtitle} ${globe.region} ${globe.category} ${globe.size} ${globe.rarity}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [selectedRegion, selectedCategory, selectedRarity, searchQuery]);

  const handleSelectRegion = useCallback(
    (region: Region | 'All') => {
      setSelectedRegion(region);
      // Reset category if switching to a region that doesn't have the selected category
      const regionItems =
        region === 'All' ? GLOBES : GLOBES.filter((g) => g.region === region);
      if (
        selectedCategory !== 'All' &&
        !regionItems.some((g) => g.category === selectedCategory)
      ) {
        setSelectedCategory('All');
      }

      if (region === 'All') {
        issueViewCommand({ type: 'us' });
      } else {
        issueViewCommand({ type: 'fit', items: regionItems });
      }
    },
    [selectedCategory, issueViewCommand]
  );

  const handleSelectGlobeFromSidebar = useCallback(
    (globe: GlobeItem) => {
      if (selectedGlobe?.id === globe.id) {
        setSelectedGlobe(null);
        return;
      }
      setSelectedGlobe(globe);
      issueViewCommand({ type: 'globe', globe });
    },
    [selectedGlobe, issueViewCommand]
  );

  const handleTriggerView = useCallback(
    (type: 'us' | 'world') => {
      setSelectedGlobe(null);
      issueViewCommand({ type });
    },
    [issueViewCommand]
  );

  return (
    <div className="app-shell">
      {!sidebarOpen && (
        <button
          type="button"
          className="sidebar-open-fab"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open travel globes sidebar"
        >
          <PanelLeftOpen size={17} />
          <span>Globes ({filteredGlobes.length})</span>
        </button>
      )}

      {sidebarOpen && (
        <div
          className="mobile-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar
        filteredGlobes={filteredGlobes}
        selectedRegion={selectedRegion}
        onSelectRegion={handleSelectRegion}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        selectedRarity={selectedRarity}
        onSelectRarity={setSelectedRarity}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedGlobe={selectedGlobe}
        onSelectGlobe={handleSelectGlobeFromSidebar}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="map-main">
        <GlobeMap
          globes={filteredGlobes}
          selectedGlobe={selectedGlobe}
          onSelectGlobe={setSelectedGlobe}
          viewCommand={viewCommand}
          onTriggerView={handleTriggerView}
        />
      </main>
    </div>
  );
}
