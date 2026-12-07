import { useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Database,
  Globe2,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  Category,
  GLOBES,
  GlobeItem,
  GlobeRarity,
  RARITIES,
  RARITY_META,
  REGIONS,
  REGION_META,
  Region,
} from '../../data/globes';
import {
  ADMIN_EMAIL,
  auth,
  googleProvider,
  isAuthorizedAdmin,
  isFirebaseConfigured,
} from '../../lib/firebase';
import {
  GlobeInput,
  createGlobe,
  deleteGlobe,
  seedGlobesToFirestore,
  updateGlobe,
} from '../../lib/globesService';
import { GlobesDataSource } from '../../hooks/useGlobes';
import { GlobePhoto } from '../GlobePhoto';
import { GlobeFormModal } from './GlobeFormModal';

interface AdminPageProps {
  globes: GlobeItem[];
  source: GlobesDataSource;
  globesLoading: boolean;
  globesError: string | null;
  onNavigateHome: () => void;
}

export function AdminPage({
  globes,
  source,
  globesLoading,
  globesError,
  onNavigateHome,
}: AdminPageProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(Boolean(auth));
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<Region | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'All'>('All');
  const [rarityFilter, setRarityFilter] = useState<GlobeRarity | 'All'>('All');

  const [modalState, setModalState] = useState<
    | { open: false }
    | { open: true; mode: 'create'; globe: null }
    | { open: true; mode: 'edit'; globe: GlobeItem }
  >({ open: false });

  const [deleteTarget, setDeleteTarget] = useState<GlobeItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!auth) return;

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser && !isAuthorizedAdmin(nextUser)) {
        const deniedEmail = nextUser.email ?? 'Unknown account';
        setAuthError(
          `Access denied for ${deniedEmail}. Only ${ADMIN_EMAIL} is authorized to sign in.`
        );
        setUser(null);
        setAuthLoading(false);
        await signOut(auth!);
        return;
      }

      setUser(nextUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 4500);
    return () => window.clearTimeout(timer);
  }, [banner]);

  const handleGoogleSignIn = async () => {
    if (!auth || !googleProvider) return;
    setAuthError(null);
    setSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedAdmin(result.user)) {
        const deniedEmail = result.user.email ?? 'Unknown account';
        await signOut(auth);
        setUser(null);
        setAuthError(
          `Access denied for ${deniedEmail}. Only ${ADMIN_EMAIL} is authorized to sign in.`
        );
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError(null);
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Google sign-in failed.'
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    await signOut(auth);
    setUser(null);
    setAuthError(null);
  };

  const filteredGlobes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return globes
      .filter((g) => {
        if (regionFilter !== 'All' && g.region !== regionFilter) return false;
        if (categoryFilter !== 'All' && g.category !== categoryFilter)
          return false;
        if (rarityFilter !== 'All' && g.rarity !== rarityFilter) return false;
        if (q) {
          const hay =
            `${g.name} ${g.subtitle} ${g.id} ${g.region} ${g.category} ${g.size} ${g.rarity}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [globes, searchQuery, regionFilter, categoryFilter, rarityFilter]);

  const handleSeedFirestore = async () => {
    setSeeding(true);
    setBanner(null);
    try {
      const count = await seedGlobesToFirestore();
      setBanner({
        type: 'success',
        text: `Imported ${count} globes into Firestore.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Failed to seed Firestore.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveGlobe = async (input: GlobeInput) => {
    if (modalState.open && modalState.mode === 'create') {
      await createGlobe(input);
      setBanner({
        type: 'success',
        text: `Added "${input.name}" to the collection.`,
      });
    } else {
      await updateGlobe(input.id, {
        name: input.name,
        subtitle: input.subtitle,
        region: input.region,
        category: input.category,
        size: input.size,
        rarity: input.rarity,
        lat: input.lat,
        lng: input.lng,
        photoVersion: input.photoVersion,
      });
      setBanner({
        type: 'success',
        text: `Updated "${input.name}".`,
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteGlobe(deleteTarget.id);
      setBanner({
        type: 'success',
        text: `Deleted "${deleteTarget.name}".`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setBanner({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Failed to delete globe.',
      });
    } finally {
      setDeleting(false);
    }
  };

  // 1. Firebase not configured yet
  if (!isFirebaseConfigured) {
    return (
      <div className="admin-auth-shell">
        <div className="admin-auth-card">
          <div className="admin-auth-icon">
            <AlertTriangle size={26} />
          </div>
          <h1>Firebase Setup Required</h1>
          <p className="admin-auth-sub">
            Add your Firebase Web App credentials to <code>.env.local</code> to
            enable Google Sign-In and Firestore CRUD for{' '}
            <strong>{ADMIN_EMAIL}</strong>.
          </p>
          <pre className="admin-code-block">{`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=emmetts-travel-globes.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=emmetts-travel-globes
VITE_FIREBASE_STORAGE_BUCKET=emmetts-travel-globes.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...`}</pre>
          <div className="admin-auth-footer">
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={onNavigateHome}
            >
              <ArrowLeft size={15} />
              <span>Back to Travel Globes</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. Loading auth state
  if (authLoading) {
    return (
      <div className="admin-auth-shell">
        <div className="admin-auth-card admin-auth-loading">
          <Loader2 size={28} className="admin-spin" />
          <p>Checking session…</p>
        </div>
      </div>
    );
  }

  // 3. Not signed in (or denied)
  if (!user || !isAuthorizedAdmin(user)) {
    return (
      <div className="admin-auth-shell">
        <div className="admin-auth-card">
          <div className="admin-auth-icon">
            <Globe2 size={28} />
          </div>
          <h1>Travel Globes Admin</h1>

          {authError && (
            <div className="admin-alert is-error">
              <ShieldAlert size={16} />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            className="admin-google-btn"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
          >
            {signingIn ? (
              <Loader2 size={18} className="admin-spin" />
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
            )}
            <span>{signingIn ? 'Signing in…' : 'Sign in with Google'}</span>
          </button>

          <div className="admin-auth-footer">
            <button
              type="button"
              className="admin-link-btn"
              onClick={onNavigateHome}
            >
              <ArrowLeft size={14} />
              <span>Back to Travel Globes</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. Authorized Admin Dashboard
  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-header-left">
          <button
            type="button"
            className="admin-back-btn"
            onClick={onNavigateHome}
            title="Back to Map & Gallery"
          >
            <ArrowLeft size={16} />
            <span>View Site</span>
          </button>
          <div className="admin-title-group">
            <h1>Travel Globes Admin</h1>
          </div>
        </div>

        <div className="admin-header-right">
          <div className="admin-user-chip">
            {user.photoURL && (
              <img
                src={user.photoURL}
                alt=""
                className="admin-user-avatar"
                referrerPolicy="no-referrer"
              />
            )}
            <span className="admin-user-email">{user.email}</span>
          </div>
          <button
            type="button"
            className="admin-signout-btn"
            onClick={handleSignOut}
          >
            <LogOut size={15} />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main className="admin-main">
        {banner && (
          <div className={`admin-alert is-${banner.type}`}>
            <span>{banner.text}</span>
            <button
              type="button"
              className="admin-alert-close"
              onClick={() => setBanner(null)}
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {globesError && (
          <div className="admin-alert is-error">
            <span>{globesError}</span>
          </div>
        )}

        {!globesLoading && !globesError && source === 'static' && (
          <div className="admin-seed-banner">
            <div className="admin-seed-text">
              <Database size={18} />
              <div>
                <strong>Firestore is currently empty.</strong>
                <p>
                  The site is showing the {GLOBES.length} built-in globes from{' '}
                  <code>src/data/globes.ts</code>. Import them into Firestore
                  first so you can edit or delete any existing globe.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              onClick={handleSeedFirestore}
              disabled={seeding}
            >
              {seeding ? (
                <Loader2 size={15} className="admin-spin" />
              ) : (
                <Database size={15} />
              )}
              <span>
                {seeding
                  ? 'Importing…'
                  : `Import ${GLOBES.length} Globes to Firestore`}
              </span>
            </button>
          </div>
        )}

        <div className="admin-toolbar">
          <div className="admin-search-box">
            <Search size={15} className="admin-search-icon" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, subtitle, or ID…"
              aria-label="Search globes"
            />
            {searchQuery && (
              <button
                type="button"
                className="admin-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="admin-filter-selects">
            <select
              value={regionFilter}
              onChange={(e) =>
                setRegionFilter(e.target.value as Region | 'All')
              }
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
              onChange={(e) =>
                setCategoryFilter(e.target.value as Category | 'All')
              }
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
                setRarityFilter(e.target.value as GlobeRarity | 'All')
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
            className="admin-btn admin-btn-primary"
            onClick={() =>
              setModalState({ open: true, mode: 'create', globe: null })
            }
          >
            <Plus size={16} />
            <span>Add Globe</span>
          </button>
        </div>

        <div className="admin-table-card">
          {globesLoading ? (
            <div className="admin-empty-state">
              <Loader2 size={24} className="admin-spin" />
              <p>Loading globes…</p>
            </div>
          ) : filteredGlobes.length === 0 ? (
            <div className="admin-empty-state">
              <p>No globes match your filters.</p>
            </div>
          ) : (
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Globe</th>
                    <th>Region</th>
                    <th>Type</th>
                    <th>Size</th>
                    <th>Rarity</th>
                    <th>Coordinates</th>
                    <th className="admin-col-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGlobes.map((globe) => {
                    const regionMeta = REGION_META[globe.region];
                    const rarityMeta = RARITY_META[globe.rarity];
                    return (
                      <tr key={globe.id}>
                        <td>
                          <div className="admin-globe-cell">
                            <div className="admin-thumb-box">
                              <GlobePhoto
                                src={globe.thumbnail ?? globe.image}
                                alt={globe.name}
                                imgClassName="admin-thumb-img"
                                spinnerClassName="photo-spinner is-small"
                                fallback={
                                  <div className="admin-thumb-fallback">
                                    <Camera size={14} />
                                  </div>
                                }
                              />
                            </div>
                            <div className="admin-globe-meta">
                              <span className="admin-globe-name">
                                {globe.name}
                              </span>
                              <span className="admin-globe-sub">
                                {globe.subtitle}
                              </span>
                              <code className="admin-globe-id">{globe.id}</code>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span
                            className="admin-badge"
                            style={{
                              color: regionMeta.color,
                              backgroundColor: regionMeta.bg,
                              borderColor: regionMeta.border,
                            }}
                          >
                            {regionMeta.label}
                          </span>
                        </td>
                        <td>{globe.category}</td>
                        <td>{globe.size}</td>
                        <td>
                          <span
                            className="admin-badge"
                            style={{
                              color: rarityMeta.color,
                              backgroundColor: rarityMeta.bg,
                              borderColor: rarityMeta.border,
                            }}
                          >
                            {rarityMeta.label}
                          </span>
                        </td>
                        <td className="admin-coords-cell">
                          {globe.lat.toFixed(4)}, {globe.lng.toFixed(4)}
                        </td>
                        <td className="admin-col-actions">
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-icon-btn"
                              onClick={() =>
                                setModalState({
                                  open: true,
                                  mode: 'edit',
                                  globe,
                                })
                              }
                              title={`Edit ${globe.name}`}
                              aria-label={`Edit ${globe.name}`}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn is-danger"
                              onClick={() => setDeleteTarget(globe)}
                              title={`Delete ${globe.name}`}
                              aria-label={`Delete ${globe.name}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {modalState.open && (
        <GlobeFormModal
          mode={modalState.mode}
          initialGlobe={modalState.globe}
          onClose={() => setModalState({ open: false })}
          onSave={handleSaveGlobe}
        />
      )}

      {deleteTarget && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-globe-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !deleting) {
              setDeleteTarget(null);
            }
          }}
        >
          <div className="admin-modal admin-modal-sm">
            <div className="admin-modal-header">
              <h2 id="delete-globe-title">Delete Globe?</h2>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                aria-label="Close confirmation"
              >
                <X size={18} />
              </button>
            </div>
            <div className="admin-form-body">
              <p className="admin-delete-copy">
                Are you sure you want to delete{' '}
                <strong>{deleteTarget.name}</strong> ({deleteTarget.subtitle})?
                This removes it from Firestore and deletes its stored photo.
              </p>
            </div>
            <div className="admin-modal-footer">
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-danger"
                onClick={handleConfirmDelete}
                disabled={deleting}
              >
                {deleting && <Loader2 size={15} className="admin-spin" />}
                <span>{deleting ? 'Deleting…' : 'Delete Globe'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
