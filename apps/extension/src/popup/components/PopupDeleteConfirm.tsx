import { useState } from 'react';
import { sendMessage } from '../lib/sendMessage';
import { MessageType } from 'nightowl-shared-types';

interface PopupDeleteConfirmProps {
  onDone: (deleted: boolean) => void;
}

export function PopupDeleteConfirm({ onDone }: PopupDeleteConfirmProps) {
  const [input, setInput] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canConfirm = input === 'DELETE' && !deleting;

  async function handleConfirm() {
    if (!canConfirm) return;
    setDeleting(true);
    setError(null);
    try {
      await sendMessage({
        type: MessageType.MSG_DELETE_ALL_DATA,
        payload: { confirmation: 'DELETE' },
      });
      onDone(true);
    } catch (err) {
      setError(String(err));
      setDeleting(false);
    }
  }

  return (
    <div className="absolute inset-0 bg-bg-elevated/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 z-50">
      <div className="text-center mb-4">
        <div className="text-2xl mb-2">⚠️</div>
        <h2 className="text-sm font-semibold text-text-primary mb-1">Delete All Data?</h2>
        <p className="text-xs text-text-secondary leading-relaxed">
          This permanently deletes all your browsing history, overrides, and reports. This cannot be undone.
        </p>
      </div>

      <div className="w-full max-w-[280px] mb-4">
        <label className="text-xs text-text-secondary block mb-1">
          Type <span className="font-mono font-bold text-status-error">DELETE</span> to confirm
        </label>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="w-full h-8 px-2 rounded-md bg-bg-surface border border-border-default text-sm text-text-primary font-mono focus:outline-none focus:border-accent"
          placeholder="DELETE"
          autoFocus
        />
      </div>

      {error && <p className="text-xs text-status-error mb-3">{error}</p>}

      <div className="flex gap-2 w-full max-w-[280px]">
        <button
          onClick={() => onDone(false)}
          disabled={deleting}
          className="flex-1 h-8 rounded-md bg-bg-surface border border-border-default text-sm text-text-primary hover:bg-bg-surface/80 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={!canConfirm}
          className="flex-1 h-8 rounded-md bg-status-error text-text-inverse text-sm font-semibold hover:bg-status-error/90 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          {deleting ? 'Deleting…' : 'Delete Forever'}
        </button>
      </div>
    </div>
  );
}