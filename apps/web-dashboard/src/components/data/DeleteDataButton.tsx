import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { DeleteConfirmModal } from './DeleteConfirmModal';

interface DeleteDataButtonProps {
  onDeleted?: () => void;
}

export function DeleteDataButton({ onDeleted }: DeleteDataButtonProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="mt-6 pt-6 border-t border-border-default">
      <Button variant="danger" size="md" onClick={() => setModalOpen(true)}>
        <Trash2 className="w-4 h-4 mr-2" /> Delete all data
      </Button>
      <p className="text-xs text-text-muted mt-2">
        Permanently wipes everything. You'll get a chance to confirm.
      </p>
      <DeleteConfirmModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={() => {
          setModalOpen(false);
          onDeleted?.();
        }}
      />
    </div>
  );
}