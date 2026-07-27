import { useState } from 'react';
import { MessageType } from 'nightowl-shared-types';
import { sendMessage } from '../../lib/sendMessage';
import { useToast } from '../ui/ToastProvider';

interface TrackingPausedBannerProps {
  onResume?: () => void;
}

export function TrackingPausedBanner({ onResume }: TrackingPausedBannerProps) {
  const [resuming, setResuming] = useState(false);
  const toast = useToast();

  async function handleResume() {
    setResuming(true);
    try {
      await sendMessage({
        type: MessageType.MSG_SET_TRACKING_ENABLED,
        payload: { enabled: true },
      });
      toast.push({ kind: 'success', message: 'Tracking resumed.' });
      onResume?.();
    } catch {
      toast.push({ kind: 'error', message: 'Could not resume tracking.' });
    } finally {
      setResuming(false);
    }
  }

  return (
    <div
      className="flex items-center gap-2 px-4 py-2.5 border-b"
      style={{
        backgroundColor: 'rgba(94, 234, 212, 0.08)',
        borderBottom: '1px solid rgba(94, 234, 212, 0.3)',
      }}
    >
      <span className="w-2 h-2 rounded-full bg-text-muted shrink-0" />
      <span className="text-xs text-text-secondary flex-1">Tracking is currently paused. New visits won't be recorded.</span>
      <button
        onClick={handleResume}
        disabled={resuming}
        className="text-xs font-mono uppercase font-semibold text-accent hover:text-accent/80 transition-colors disabled:opacity-50"
      >
        Resume tracking
      </button>
    </div>
  );
}