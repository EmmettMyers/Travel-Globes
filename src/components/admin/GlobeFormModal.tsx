import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Loader2,
  MapPin,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  Category,
  GlobeItem,
  GlobeRarity,
  GlobeSize,
  RARITIES,
  REGIONS,
  Region,
} from '../../data/globes';
import {
  GlobeInput,
  PreparedGlobePhoto,
  prepareGlobePhoto,
  slugifyGlobeId,
  uploadPreparedGlobePhoto,
} from '../../lib/globesService';
import { useVisualViewportFrame } from '../../hooks/useVisualViewportFrame';

const SIZES: GlobeSize[] = ['Small', 'Medium', 'Large'];

interface GlobeFormModalProps {
  mode: 'create' | 'edit';
  initialGlobe: GlobeItem | null;
  onClose: () => void;
  onSave: (input: GlobeInput) => Promise<void>;
  onDelete?: () => void;
}

export function GlobeFormModal({
  mode,
  initialGlobe,
  onClose,
  onSave,
  onDelete,
}: GlobeFormModalProps) {
  const [name, setName] = useState(initialGlobe?.name ?? '');
  const [id, setId] = useState(initialGlobe?.id ?? '');
  const [idManuallyEdited, setIdManuallyEdited] = useState(mode === 'edit');
  const [subtitle, setSubtitle] = useState(initialGlobe?.subtitle ?? '');
  const [region, setRegion] = useState<Region | ''>(initialGlobe?.region ?? '');
  const [category, setCategory] = useState<Category | ''>(
    initialGlobe?.category ?? ''
  );
  const [size, setSize] = useState<GlobeSize | ''>(initialGlobe?.size ?? '');
  const [rarity, setRarity] = useState<GlobeRarity | ''>(
    initialGlobe?.rarity ?? ''
  );
  const [lat, setLat] = useState(
    initialGlobe ? String(initialGlobe.lat) : ''
  );
  const [lng, setLng] = useState(
    initialGlobe ? String(initialGlobe.lng) : ''
  );

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [existingPhotoError, setExistingPhotoError] = useState(false);

  const [geocoding, setGeocoding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const preparedPhotoRef = useRef<Promise<PreparedGlobePhoto> | null>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const shouldAutoFocusName = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.innerWidth > 640 &&
      !window.matchMedia('(pointer: coarse)').matches
    );
  }, []);

  useVisualViewportFrame(backdropRef);

  const effectiveId =
    mode === 'create' && !idManuallyEdited
      ? slugifyGlobeId(name, category || 'City')
      : id;

  const hasChanges = useMemo(() => {
    if (mode !== 'edit' || !initialGlobe) return true;
    return (
      name !== initialGlobe.name ||
      subtitle !== initialGlobe.subtitle ||
      region !== initialGlobe.region ||
      category !== initialGlobe.category ||
      size !== initialGlobe.size ||
      rarity !== initialGlobe.rarity ||
      lat !== String(initialGlobe.lat) ||
      lng !== String(initialGlobe.lng) ||
      photoFile !== null
    );
  }, [
    mode,
    initialGlobe,
    name,
    subtitle,
    region,
    category,
    size,
    rarity,
    lat,
    lng,
    photoFile,
  ]);

  const updatePhotoFile = (file: File | null) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPhotoFile(file);
    if (file) {
      const nextUrl = URL.createObjectURL(file);
      previewUrlRef.current = nextUrl;
      setPhotoPreviewUrl(nextUrl);
      // Pre-encode full + thumbnail in the background while the user finishes the form
      preparedPhotoRef.current = prepareGlobePhoto(file);
      preparedPhotoRef.current.catch(() => {
        // Error will be surfaced on submit if still selected
      });
    } else {
      preparedPhotoRef.current = null;
      setPhotoPreviewUrl(null);
    }
  };

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  const handleGeocode = async () => {
    const query = [name.trim(), subtitle.trim()].filter(Boolean).join(', ');
    if (!query) {
      setError('Enter a name or subtitle first to look up coordinates.');
      return;
    }
    setError(null);
    setGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
      );
      if (!res.ok) throw new Error('Geocoding service unavailable.');
      const results = (await res.json()) as { lat: string; lon: string }[];
      if (!results.length) {
        setError(`No coordinates found for "${query}". Enter them manually.`);
        return;
      }
      setLat(Number(results[0].lat).toFixed(4));
      setLng(Number(results[0].lon).toFixed(4));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to look up coordinates.'
      );
    } finally {
      setGeocoding(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'edit' && !hasChanges) return;
    setError(null);

    const trimmedId = effectiveId.trim().toLowerCase();
    const trimmedName = name.trim();
    const trimmedSubtitle = subtitle.trim();
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);

    if (!trimmedName) {
      setError('Name is required.');
      return;
    }
    if (!trimmedId || !/^[a-z0-9-]+$/.test(trimmedId)) {
      setError('ID must contain only lowercase letters, numbers, and hyphens.');
      return;
    }
    if (!trimmedSubtitle) {
      setError('Subtitle is required (e.g. "California" or "Chicago, Illinois").');
      return;
    }
    if (!region) {
      setError('Region is required.');
      return;
    }
    if (!category) {
      setError('Category is required.');
      return;
    }
    if (!size) {
      setError('Size is required.');
      return;
    }
    if (!rarity) {
      setError('Rarity is required.');
      return;
    }
    if (lat.trim() === '' || Number.isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setError('Latitude must be a number between -90 and 90.');
      return;
    }
    if (lng.trim() === '' || Number.isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setError('Longitude must be a number between -180 and 180.');
      return;
    }
    const hasExistingPhoto =
      mode === 'edit' && Boolean(initialGlobe?.image) && !existingPhotoError;
    if (!photoFile && !hasExistingPhoto) {
      setError('Photo is required.');
      return;
    }

    setSaving(true);
    try {
      let photoVersion: number | undefined;
      if (photoFile) {
        const prepared = await (preparedPhotoRef.current ??
          prepareGlobePhoto(photoFile));
        photoVersion = await uploadPreparedGlobePhoto(trimmedId, prepared);
      }

      await onSave({
        id: trimmedId,
        name: trimmedName,
        subtitle: trimmedSubtitle,
        region,
        category,
        size,
        rarity,
        lat: parsedLat,
        lng: parsedLng,
        photoVersion,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save globe.');
    } finally {
      setSaving(false);
    }
  };

  const displayPreview =
    photoPreviewUrl ??
    (!existingPhotoError && initialGlobe?.image ? initialGlobe.image : null);

  return (
    <div
      ref={backdropRef}
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="globe-form-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="admin-modal">
        <div className="admin-modal-header">
          <h2 id="globe-form-title">
            {mode === 'create' ? 'Add Travel Globe' : `Edit ${initialGlobe?.name}`}
          </h2>
          <button
            type="button"
            className="admin-icon-btn"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form className="admin-form" onSubmit={handleSubmit}>
          <div className="admin-form-body">
            {error && <div className="admin-alert is-error">{error}</div>}

            <div className="admin-form-photo-row">
              <div className="admin-photo-preview">
                {displayPreview ? (
                  <img
                    src={displayPreview}
                    alt="Globe preview"
                    onError={() => {
                      if (!photoPreviewUrl) setExistingPhotoError(true);
                    }}
                  />
                ) : (
                  <div className="admin-photo-empty">
                    <Camera size={24} />
                    <span>No photo</span>
                  </div>
                )}
              </div>

              <div className="admin-photo-controls">
                <span className="admin-field-label">Globe Photo *</span>
                <p className="admin-field-hint">
                  Converts to WebP (1000px full + 128px thumbnail).
                </p>
                <div className="admin-photo-actions">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="admin-file-input"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      updatePhotoFile(file);
                    }}
                  />
                  <button
                    type="button"
                    className="admin-btn admin-btn-secondary"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={14} />
                    <span>{photoFile ? 'Change photo' : 'Choose image'}</span>
                  </button>
                  {photoFile && (
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost"
                      onClick={() => {
                        updatePhotoFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>
                {photoFile && (
                  <span className="admin-file-name">{photoFile.name}</span>
                )}
              </div>
            </div>

            <div className="admin-form-grid">
              <label className="admin-field">
                <span className="admin-field-label">Name *</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. San Diego"
                  required
                  autoFocus={shouldAutoFocusName}
                />
              </label>

              <label className="admin-field">
                <span className="admin-field-label">
                  ID / Slug * {mode === 'edit' && '(locked)'}
                </span>
                <input
                  type="text"
                  value={effectiveId}
                  onChange={(e) => {
                    setId(e.target.value);
                    setIdManuallyEdited(true);
                  }}
                  placeholder="e.g. san-diego"
                  disabled={mode === 'edit'}
                  required
                />
              </label>

              <label className="admin-field admin-field-full">
                <span className="admin-field-label">Subtitle *</span>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g. California or Chicago, Illinois"
                  required
                />
              </label>

              <label className="admin-field">
                <span className="admin-field-label">Region *</span>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value as Region | '')}
                  required
                >
                  <option value="">Select region</option>
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span className="admin-field-label">Category *</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category | '')}
                  required
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span className="admin-field-label">Size *</span>
                <select
                  value={size}
                  onChange={(e) => setSize(e.target.value as GlobeSize | '')}
                  required
                >
                  <option value="">Select size</option>
                  {SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="admin-field">
                <span className="admin-field-label">Rarity *</span>
                <select
                  value={rarity}
                  onChange={(e) => setRarity(e.target.value as GlobeRarity | '')}
                  required
                >
                  <option value="">Select rarity</option>
                  {RARITIES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              <div className="admin-coords-header admin-field-full">
                <span className="admin-field-label">Coordinates *</span>
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  onClick={handleGeocode}
                  disabled={geocoding || saving}
                >
                  {geocoding ? (
                    <Loader2 size={13} className="admin-spin" />
                  ) : (
                    <MapPin size={13} />
                  )}
                  <span>Look up from name</span>
                </button>
              </div>

              <label className="admin-field">
                <span className="admin-field-label">Latitude *</span>
                <input
                  type="number"
                  step="any"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="32.7157"
                  required
                />
              </label>

              <label className="admin-field">
                <span className="admin-field-label">Longitude *</span>
                <input
                  type="number"
                  step="any"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="-117.1611"
                  required
                />
              </label>
            </div>
          </div>

          <div className="admin-modal-footer">
            {mode === 'edit' && onDelete && (
              <button
                type="button"
                className="admin-btn admin-btn-danger admin-modal-delete-btn"
                onClick={onDelete}
                disabled={saving}
              >
                <Trash2 size={15} />
                <span>Delete</span>
              </button>
            )}
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="admin-btn admin-btn-primary"
              disabled={saving || (mode === 'edit' && !hasChanges)}
            >
              {saving && <Loader2 size={15} className="admin-spin" />}
              <span>
                {saving
                  ? photoFile
                    ? 'Uploading & Saving…'
                    : 'Saving…'
                  : mode === 'create'
                    ? 'Create Globe'
                    : 'Save'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
