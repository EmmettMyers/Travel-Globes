import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownAZ,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ArrowUpZA,
  Camera,
  Check,
  MapPin,
  Maximize2,
  SearchX,
} from 'lucide-react';
import {
  GlobeItem,
  GlobeSize,
  RARITIES,
  RARITY_META,
  REGIONS,
} from '../data/globes';
import { GlobePhoto } from './GlobePhoto';
import { PhotoLightbox } from './map/PhotoLightbox';
import { ViewMode, ViewModeToggle } from './ViewModeToggle';

type GallerySort = 'rarity' | 'region' | 'name' | 'size';

const SORT_OPTIONS: { key: GallerySort; label: string }[] = [
  { key: 'rarity', label: 'Rarity' },
  { key: 'region', label: 'Region' },
  { key: 'size', label: 'Size' },
  { key: 'name', label: 'Name' },
];

const ORDER_OPTIONS: Record<
  GallerySort,
  { reversed: boolean; label: string }[]
> = {
  rarity: [
    { reversed: false, label: 'Rarest first' },
    { reversed: true, label: 'Common first' },
  ],
  region: [
    { reversed: false, label: 'West first' },
    { reversed: true, label: 'International first' },
  ],
  size: [
    { reversed: false, label: 'Largest first' },
    { reversed: true, label: 'Smallest first' },
  ],
  name: [
    { reversed: false, label: 'A–Z' },
    { reversed: true, label: 'Z–A' },
  ],
};

const SIZE_ORDER: Record<GlobeSize, number> = {
  Large: 3,
  Medium: 2,
  Small: 1,
};

export interface GalleryScrollCommand {
  globeId: string;
  id: number;
}

interface GlobeGalleryProps {
  globes: GlobeItem[];
  scrollCommand: GalleryScrollCommand | null;
  onLocateOnMap: (globe: GlobeItem) => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
}

export function GlobeGallery({
  globes,
  scrollCommand,
  onLocateOnMap,
  viewMode,
  onChangeViewMode,
}: GlobeGalleryProps) {
  const [sortBy, setSortBy] = useState<GallerySort>('rarity');
  const [sortReversed, setSortReversed] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [lightboxGlobeId, setLightboxGlobeId] = useState<string | null>(null);
  const [highlightedGlobeId, setHighlightedGlobeId] = useState<string | null>(
    null
  );
  const sortDropdownRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());

  useEffect(() => {
    if (!sortMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        sortDropdownRef.current &&
        !sortDropdownRef.current.contains(e.target as Node)
      ) {
        setSortMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sortMenuOpen]);

  const sortedGlobes = useMemo(() => {
    const items = [...globes];
    let sorted: GlobeItem[];
    switch (sortBy) {
      case 'rarity':
        sorted = items.sort(
          (a, b) =>
            RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) ||
            a.name.localeCompare(b.name)
        );
        break;
      case 'region':
        sorted = items.sort(
          (a, b) =>
            REGIONS.indexOf(a.region) - REGIONS.indexOf(b.region) ||
            RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) ||
            a.name.localeCompare(b.name)
        );
        break;
      case 'size':
        sorted = items.sort(
          (a, b) =>
            SIZE_ORDER[b.size] - SIZE_ORDER[a.size] ||
            RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) ||
            a.name.localeCompare(b.name)
        );
        break;
      case 'name':
        sorted = items.sort((a, b) => a.name.localeCompare(b.name));
        break;
    }
    return sortReversed ? sorted.reverse() : sorted;
  }, [globes, sortBy, sortReversed]);

  // Smoothly scroll to the globe card when chosen from the sidebar and briefly highlight it
  useEffect(() => {
    if (!scrollCommand) return;
    const card = cardRefs.current.get(scrollCommand.globeId);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setHighlightedGlobeId(scrollCommand.globeId);
    const timer = window.setTimeout(() => {
      setHighlightedGlobeId((current) =>
        current === scrollCommand.globeId ? null : current
      );
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [scrollCommand]);

  const lightboxIndex = useMemo(() => {
    if (!lightboxGlobeId) return -1;
    return sortedGlobes.findIndex((g) => g.id === lightboxGlobeId);
  }, [lightboxGlobeId, sortedGlobes]);

  const lightboxGlobe =
    lightboxIndex >= 0 ? sortedGlobes[lightboxIndex] : null;

  const handlePrevLightbox = useCallback(() => {
    if (sortedGlobes.length <= 1 || lightboxIndex < 0) return;
    const prevIdx =
      (lightboxIndex - 1 + sortedGlobes.length) % sortedGlobes.length;
    setLightboxGlobeId(sortedGlobes[prevIdx].id);
  }, [lightboxIndex, sortedGlobes]);

  const handleNextLightbox = useCallback(() => {
    if (sortedGlobes.length <= 1 || lightboxIndex < 0) return;
    const nextIdx = (lightboxIndex + 1) % sortedGlobes.length;
    setLightboxGlobeId(sortedGlobes[nextIdx].id);
  }, [lightboxIndex, sortedGlobes]);

  const currentSortLabel =
    SORT_OPTIONS.find((opt) => opt.key === sortBy)?.label ?? 'Rarity';
  const currentOrderLabel =
    ORDER_OPTIONS[sortBy].find((opt) => opt.reversed === sortReversed)?.label ??
    ORDER_OPTIONS[sortBy][0].label;
  const SortIcon =
    sortBy === 'name'
      ? sortReversed
        ? ArrowUpZA
        : ArrowDownAZ
      : sortReversed
        ? ArrowUpNarrowWide
        : ArrowDownWideNarrow;

  return (
    <div className="gallery-stage">
      <header className="gallery-topbar">
        <div className="gallery-topbar-right">
          <div className="style-dropdown" ref={sortDropdownRef}>
            <button
              type="button"
              className={`style-dropdown-trigger gallery-sort-trigger ${sortMenuOpen ? 'is-open' : ''}`}
              onClick={() => setSortMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={sortMenuOpen}
              aria-label={`Sort gallery (current: ${currentSortLabel}, ${currentOrderLabel})`}
              title={`Sort: ${currentSortLabel}, ${currentOrderLabel}`}
            >
              <SortIcon size={14} />
              <span>
                <span className="gallery-sort-prefix">Sort: </span>
                {currentSortLabel}
              </span>
            </button>

            {sortMenuOpen && (
              <div
                className="style-dropdown-menu"
                role="menu"
                aria-label="Sort gallery"
              >
                {SORT_OPTIONS.map((option) => {
                  const isActive = sortBy === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isActive}
                      className={`style-dropdown-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => {
                        setSortBy(option.key);
                        setSortMenuOpen(false);
                      }}
                    >
                      <span>{option.label}</span>
                      {isActive && <Check size={14} />}
                    </button>
                  );
                })}
                <div className="gallery-sort-divider" role="separator" />
                {ORDER_OPTIONS[sortBy].map((option) => {
                  const isActive = sortReversed === option.reversed;
                  return (
                    <button
                      key={option.label}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isActive}
                      className={`style-dropdown-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => {
                        setSortReversed(option.reversed);
                        setSortMenuOpen(false);
                      }}
                    >
                      <span>{option.label}</span>
                      {isActive && <Check size={14} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <ViewModeToggle
            viewMode={viewMode}
            onChangeViewMode={onChangeViewMode}
          />
        </div>
      </header>

      <div className="gallery-scroll">
        {sortedGlobes.length === 0 ? (
          <div className="gallery-empty">
            <SearchX size={28} />
            <p className="gallery-empty-title">No travel globes match that filter.</p>
            <p className="gallery-empty-sub">
              Try adjusting your search or filter selections in the sidebar.
            </p>
          </div>
        ) : (
          <div className="gallery-grid">
            {sortedGlobes.map((globe) => {
              const rarityMeta = RARITY_META[globe.rarity];

              const fallback = (
                <div className="gallery-photo-placeholder">
                  <Camera size={32} strokeWidth={1.6} />
                  <span>Photo coming soon</span>
                </div>
              );

              return (
                <article
                  key={globe.id}
                  ref={(el) => {
                    if (el) {
                      cardRefs.current.set(globe.id, el);
                    } else {
                      cardRefs.current.delete(globe.id);
                    }
                  }}
                  className={`gallery-card ${highlightedGlobeId === globe.id ? 'is-highlighted' : ''}`}
                >
                  <div className="gallery-card-photo-slot">
                    <button
                      type="button"
                      className="gallery-card-photo-btn"
                      onClick={() => setLightboxGlobeId(globe.id)}
                      aria-label={`View full-size photo of ${globe.name}`}
                    >
                      <GlobePhoto
                        src={globe.image}
                        alt={`${globe.name} travel globe`}
                        imgClassName="gallery-card-photo-img"
                        fallback={fallback}
                      >
                        {(loaded) =>
                          loaded && (
                            <span
                              className="gallery-card-zoom-hint"
                              aria-hidden="true"
                            >
                              <Maximize2 size={14} />
                            </span>
                          )
                        }
                      </GlobePhoto>
                    </button>
                  </div>

                  <div className="gallery-card-body">
                    <div className="gallery-card-title-row">
                      <div className="gallery-card-titles">
                        <h3 className="gallery-card-title">{globe.name}</h3>
                        <p className="gallery-card-subtitle">{globe.subtitle}</p>
                      </div>
                      <span
                        className="gallery-card-rarity"
                        style={{
                          color: rarityMeta.color,
                          backgroundColor: rarityMeta.bg,
                          borderColor: rarityMeta.border,
                        }}
                      >
                        {rarityMeta.label}
                      </span>
                    </div>

                    <div className="gallery-card-footer">
                      <span className="gallery-card-meta">
                        {globe.region} · {globe.category} · {globe.size}
                      </span>
                      <button
                        type="button"
                        className="gallery-card-map-btn"
                        onClick={() => onLocateOnMap(globe)}
                        title={`Show ${globe.name} on map`}
                        aria-label={`Show ${globe.name} on map`}
                      >
                        <MapPin size={13} />
                        <span>Map</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <PhotoLightbox
        globe={lightboxGlobe}
        onClose={() => setLightboxGlobeId(null)}
        onPrev={sortedGlobes.length > 1 ? handlePrevLightbox : undefined}
        onNext={sortedGlobes.length > 1 ? handleNextLightbox : undefined}
        positionLabel={
          lightboxIndex >= 0
            ? `${lightboxIndex + 1} / ${sortedGlobes.length}`
            : undefined
        }
      />
    </div>
  );
}
