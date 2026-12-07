import { Camera, Loader2, Pencil, Trash2 } from 'lucide-react';
import { GlobeItem, RARITY_META, REGION_META } from '../../data/globes';
import { GlobePhoto } from '../GlobePhoto';

interface AdminGlobesTableProps {
  globes: GlobeItem[];
  loading: boolean;
  onEdit: (globe: GlobeItem) => void;
  onDelete: (globe: GlobeItem) => void;
}

export function AdminGlobesTable({
  globes,
  loading,
  onEdit,
  onDelete,
}: AdminGlobesTableProps) {
  return (
    <div className="admin-table-card">
      {loading ? (
        <div className="admin-empty-state">
          <Loader2 size={24} className="admin-spin" />
          <p>Loading globes…</p>
        </div>
      ) : globes.length === 0 ? (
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
              {globes.map((globe) => {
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
                          <span className="admin-globe-name">{globe.name}</span>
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
                          onClick={() => onEdit(globe)}
                          title={`Edit ${globe.name}`}
                          aria-label={`Edit ${globe.name}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn is-danger"
                          onClick={() => onDelete(globe)}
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
  );
}
