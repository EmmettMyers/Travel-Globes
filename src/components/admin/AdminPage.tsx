import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { ArrowLeft, LogOut, X } from 'lucide-react';
import {
  Category,
  GlobeItem,
  GlobeRarity,
  Region,
} from '../../data/globes';
import {
  GlobeInput,
  createGlobe,
  deleteGlobe,
  updateGlobe,
} from '../../lib/globesService';
import { AdminAuthGate } from './AdminAuthGate';
import { AdminGlobesTable } from './AdminGlobesTable';
import { AdminToolbar } from './AdminToolbar';
import { DeleteGlobeModal } from './DeleteGlobeModal';
import { GlobeFormModal } from './GlobeFormModal';

interface AdminPageProps {
  globes: GlobeItem[];
  globesLoading: boolean;
  globesError: string | null;
  onNavigateHome: () => void;
}

export function AdminPage(props: AdminPageProps) {
  return (
    <AdminAuthGate onNavigateHome={props.onNavigateHome}>
      {({ user, onSignOut }) => (
        <AdminDashboard {...props} user={user} onSignOut={onSignOut} />
      )}
    </AdminAuthGate>
  );
}

interface AdminDashboardProps extends AdminPageProps {
  user: User;
  onSignOut: () => Promise<void>;
}

function AdminDashboard({
  globes,
  globesLoading,
  globesError,
  onNavigateHome,
  user,
  onSignOut,
}: AdminDashboardProps) {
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
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 4500);
    return () => window.clearTimeout(timer);
  }, [banner]);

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
      setModalState({ open: false });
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
            <h1>Emmett’s Travel Globes Admin</h1>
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
            onClick={onSignOut}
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

        <AdminToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          regionFilter={regionFilter}
          onRegionChange={setRegionFilter}
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
          rarityFilter={rarityFilter}
          onRarityChange={setRarityFilter}
          onAddGlobe={() =>
            setModalState({ open: true, mode: 'create', globe: null })
          }
        />

        <AdminGlobesTable
          globes={filteredGlobes}
          loading={globesLoading}
          onEdit={(globe) =>
            setModalState({ open: true, mode: 'edit', globe })
          }
        />
      </main>

      {modalState.open && (
        <GlobeFormModal
          mode={modalState.mode}
          initialGlobe={modalState.globe}
          onClose={() => {
            if (deleteTarget) return;
            setModalState({ open: false });
          }}
          onSave={handleSaveGlobe}
          onDelete={
            modalState.mode === 'edit'
              ? () => setDeleteTarget(modalState.globe)
              : undefined
          }
        />
      )}

      {deleteTarget && (
        <DeleteGlobeModal
          globe={deleteTarget}
          deleting={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
