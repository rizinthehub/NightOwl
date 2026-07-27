import { useState, useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { db } from 'nightowl-shared-db';
import { MessageType } from 'nightowl-shared-types';
import { sendMessage } from '../../lib/sendMessage';
import { useToast } from '../ui/ToastProvider';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { copy } from '../../lib/copy';

interface DeleteConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

interface DataCounts {
  visits: number;
  domainOverrides: number;
  weeklyReports: number;
  settings: number;
}

export function DeleteConfirmModal({ open, onClose, onConfirm }: DeleteConfirmModalProps) {
  const [confirmInput, setConfirmInput] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [counts, setCounts] = useState<DataCounts | null>(null);
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    setConfirmInput('');
    setDeleting(false);
    Promise.all([
      db.visits.count(),
      db.domainOverrides.count(),
      db.weeklyReports.count(),
      db.settings.count(),
    ]).then(([visits, domainOverrides, weeklyReports, settings]) => {
      setCounts({ visits, domainOverrides, weeklyReports, settings });
    });
  }, [open]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await sendMessage({
        type: MessageType.MSG_DELETE_ALL_DATA,
        payload: { confirmation: 'DELETE' },
      });
      toast.push({ kind: 'success', message: copy.dashboard.toast.deleteSuccess });
      onConfirm();
    } catch {
      toast.push({ kind: 'error', message: copy.dashboard.toast.deleteError });
    } finally {
      setDeleting(false);
    }
  }

  const canDelete = confirmInput === 'DELETE' && !deleting;

  return (
    <Modal open={open} onClose={onClose} size="md" title={copy.dashboard.settings.deleteTitle}>
      {/* Warning strip */}
      <div
        className="rounded-lg p-3 flex items-center gap-2 mb-4"
        style={{
          backgroundColor: 'rgba(248, 113, 113, 0.12)',
          border: '1px solid rgba(248, 113, 113, 0.3)',
        }}
      >
        <AlertTriangle className="w-4 h-4 text-status-error shrink-0" />
        <span className="text-sm text-text-primary font-medium">
          {copy.dashboard.settings.deleteWarning}
        </span>
      </div>

      {/* Counts */}
      {counts && (
        <ul className="text-sm text-text-secondary space-y-1 mb-4">
          <li>● {counts.visits.toLocaleString()} visit records</li>
          <li>● {counts.domainOverrides.toLocaleString()} domain overrides</li>
          <li>● {counts.weeklyReports.toLocaleString()} weekly reports</li>
          <li>● All settings</li>
        </ul>
      )}

      {/* Reassurance */}
      <p className="text-sm text-text-secondary mb-4">
        {copy.dashboard.settings.deleteReassurance}
      </p>

      {/* Confirmation input */}
      <Input
        label={copy.dashboard.settings.deleteConfirmLabel}
        value={confirmInput}
        onChange={(e) => setConfirmInput(e.target.value)}
        placeholder="DELETE"
        className="mb-6"
      />

      {/* Footer buttons */}
      <div className="flex items-center justify-end gap-3">
        <Button variant="ghost" size="md" onClick={onClose} disabled={deleting}>
          {copy.dashboard.settings.deleteCancel}
        </Button>
        <Button variant="danger" size="md" disabled={!canDelete} onClick={handleDelete}>
          {deleting ? (
            <>
              <Spinner size={14} className="mr-2" /> Deleting…
            </>
          ) : (
            copy.dashboard.settings.deleteSubmit
          )}
        </Button>
      </div>
    </Modal>
  );
}