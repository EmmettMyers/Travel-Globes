import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, PanelLeftOpen } from 'lucide-react';
import { Category, GlobeItem, GlobeRarity, Region } from './data/globes';
import { AdminPage } from './components/admin/AdminPage';
import { GalleryScrollCommand, GlobeGallery } from './components/GlobeGallery';
import { GlobeMap, ViewCommand } from './components/GlobeMap';
import { Sidebar } from './components/Sidebar';
import { ViewMode } from './components/ViewModeToggle';
import { useGlobes } from './hooks/useGlobes';
import { isMobileViewport } from './utils/viewport';

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);
  const { globes, loading: globesLoading, error: globesError } = useGlobes();

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title = isAdminPath(pathname)
      ? 'Emmett’s Travel Globes Admin'
      : 'Emmett’s Travel Globes';
  }, [pathname]);

  const navigateTo = useCallback((nextPath: string) => {
    if (window.location.pathname === nextPath) return;
    window.history.pushState({}, '', nextPath);
    setPathname(nextPath);
  }, []);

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
    return globes.filter((globe) => {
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
  }, [globes, selectedRegion, selectedCategory, selectedRarity, searchQuery]);

  const handleSelectRegion = useCallback(
    (region: Region | 'All') => {
      setSelectedRegion(region);
      // Reset category if switching to a region that doesn't have the selected category
      const regionItems =
        region === 'All' ? globes : globes.filter((g) => g.region === region);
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
    [globes, selectedCategory, issueViewCommand]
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
          const regionItems = globes.filter((g) => g.region === selectedRegion);
          issueViewCommand({ type: 'fit', items: regionItems });
        } else {
          setViewCommand(null);
        }
      }
    },
    [globes, viewMode, selectedGlobe, selectedRegion, issueViewCommand]
  );

  const handleLocateOnMap = useCallback(
    (globe: GlobeItem) => {
      setSelectedGlobe(globe);
      setViewMode('map');
      issueViewCommand({ type: 'globe', globe });
    },
    [issueViewCommand]
  );

  if (isAdminPath(pathname)) {
    return (
      <AdminPage
        globes={globes}
        globesLoading={globesLoading}
        globesError={globesError}
        onNavigateHome={() => navigateTo('/')}
      />
    );
  }

  if (globesLoading || globesError) {
    return (
      <div
        className="app-boot"
        role={globesError ? 'alert' : 'status'}
        aria-label={globesError ? undefined : 'Loading collection'}
      >
        {globesError ? (
          <>
            <h1>Emmett’s Travel Globes</h1>
            <p>Could not load the collection.</p>
            <p className="app-boot-detail">{globesError}</p>
          </>
        ) : (
          <Loader2 size={72} className="app-boot-spin" aria-hidden="true" />
        )}
      </div>
    );
  }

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
        allGlobes={globes}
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
