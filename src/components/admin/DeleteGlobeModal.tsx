import { useRef } from 'react';
import { Loader2, X } from 'lucide-react';
import { GlobeItem } from '../../data/globes';
import { useVisualViewportFrame } from '../../hooks/useVisualViewportFrame';

interface DeleteGlobeModalProps {
  globe: GlobeItem;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteGlobeModal({
  globe,
  deleting,
  onCancel,
  onConfirm,
}: DeleteGlobeModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  useVisualViewportFrame(backdropRef);

  return (
    <div
      ref={backdropRef}
      className="admin-modal-backdrop admin-modal-backdrop-front"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-globe-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !deleting) {
          onCancel();
        }
      }}
    >
      <div className="admin-modal admin-modal-sm">
        <div className="admin-modal-header">
          <h2 id="delete-globe-title">Delete Globe?</h2>
          <button
            type="button"
            className="admin-icon-btn"
            onClick={onCancel}
            disabled={deleting}
            aria-label="Close confirmation"
          >
            <X size={18} />
          </button>
        </div>
        <div className="admin-form-body">
          <p className="admin-delete-copy">
            Are you sure you want to delete <strong>{globe.name}</strong> (
            {globe.subtitle})? This removes it from Firestore and deletes its
            stored photo.
          </p>
        </div>
        <div className="admin-modal-footer">
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={onCancel}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-danger"
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting && <Loader2 size={15} className="admin-spin" />}
            <span>{deleting ? 'Deleting…' : 'Delete Globe'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
