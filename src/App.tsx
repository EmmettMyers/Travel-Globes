import { useCallback, useMemo, useRef, useState } from 'react';
import { PanelLeftOpen } from 'lucide-react';
import { Category, GLOBES, GlobeItem, GlobeRarity, Region } from './data/globes';
import { GalleryScrollCommand, GlobeGallery } from './components/GlobeGallery';
import { GlobeMap, ViewCommand } from './components/GlobeMap';
import { Sidebar } from './components/Sidebar';
import { ViewMode } from './components/ViewModeToggle';
import { isMobileViewport } from './utils/viewport';

export default function App() {
  const [selectedRegion, setSelectedRegion] = useState<Region | 'All'>('All');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [selectedRarity, setSelectedRarity] = useState<GlobeRarity | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGlobe, setSelectedGlobe] = useState<GlobeItem | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => !isMobileViewport());
  const [viewMode, setViewMode] = useState<ViewMode>('map');

  const commandCounter = useRef(0);
  const [viewCommand, setViewCommand] = useState<ViewCommand | null>(null);
  const [galleryScrollCommand, setGalleryScrollCommand] =
    useState<GalleryScrollCommand | null>(null);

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
      if (viewMode === 'gallery') {
        commandCounter.current += 1;
        setGalleryScrollCommand({
          globeId: globe.id,
          id: commandCounter.current,
        });
        return;
      }
      if (selectedGlobe?.id === globe.id) {
        setSelectedGlobe(null);
        return;
      }
      setSelectedGlobe(globe);
      issueViewCommand({ type: 'globe', globe });
    },
    [viewMode, selectedGlobe, issueViewCommand]
  );

  const handleTriggerView = useCallback(
    (type: 'us' | 'world') => {
      setSelectedGlobe(null);
      issueViewCommand({ type });
    },
    [issueViewCommand]
  );

  const handleChangeViewMode = useCallback(
    (mode: ViewMode) => {
      if (mode === viewMode) return;
      setViewMode(mode);
      if (mode === 'gallery') {
        setGalleryScrollCommand(null);
      } else {
        if (selectedGlobe) {
          issueViewCommand({ type: 'globe', globe: selectedGlobe });
        } else if (selectedRegion !== 'All') {
          const regionItems = GLOBES.filter((g) => g.region === selectedRegion);
          issueViewCommand({ type: 'fit', items: regionItems });
        } else {
          setViewCommand(null);
        }
      }
    },
    [viewMode, selectedGlobe, selectedRegion, issueViewCommand]
  );

  const handleLocateOnMap = useCallback(
    (globe: GlobeItem) => {
      setSelectedGlobe(globe);
      setViewMode('map');
      issueViewCommand({ type: 'globe', globe });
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
        selectedGlobe={viewMode === 'map' ? selectedGlobe : null}
        onSelectGlobe={handleSelectGlobeFromSidebar}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="map-main">
        {viewMode === 'map' ? (
          <GlobeMap
            globes={filteredGlobes}
            selectedGlobe={selectedGlobe}
            onSelectGlobe={setSelectedGlobe}
            viewCommand={viewCommand}
            onTriggerView={handleTriggerView}
            viewMode={viewMode}
            onChangeViewMode={handleChangeViewMode}
          />
        ) : (
          <GlobeGallery
            globes={filteredGlobes}
            scrollCommand={galleryScrollCommand}
            onLocateOnMap={handleLocateOnMap}
            viewMode={viewMode}
            onChangeViewMode={handleChangeViewMode}
          />
        )}
      </main>
    </div>
  );
}
