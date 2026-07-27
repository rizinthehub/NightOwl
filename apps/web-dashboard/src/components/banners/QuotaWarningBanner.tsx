import { AlertTriangle, Download, Trash2 } from 'lucide-react';
import { MessageType } from 'nightowl-shared-types';
import { sendMessage } from '../../lib/sendMessage';
import { downloadJson } from '../../lib/downloadJson';
import { useToast } from '../ui/ToastProvider';
import { copy } from '../../lib/copy';

interface QuotaWarningBannerProps {
  fraction: number;
  onPurge?: () => void;
}

export function QuotaWarningBanner({ fraction, onPurge }: QuotaWarningBannerProps) {
  const toast = useToast();

  async function handleExport() {
    try {
      const res = await sendMessage<{ export: any }>({
        type: MessageType.MSG_EXPORT_ALL_DATA,
        payload: {},
      });
      const filename = `nightowl-export-${new Date().toISOString().slice(0, 10)}.json`;
      downloadJson(res.export, filename);
      toast.push({ kind: 'success', message: `Exported ${res.export.counts.visits} visits to ${filename}` });
    } catch {
      toast.push({ kind: 'error', message: copy.dashboard.toast.exportError });
    }
  }

  if (fraction < 0.8) return null;

  return (
    <div
      className="flex items-center gap-2 px-4 py-2.5 border-b"
      style={{
        backgroundColor: 'rgba(245, 183, 76, 0.12)',
        borderBottom: '1px solid rgba(245, 183, 76, 0.4)',
      }}
    >
      <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
      <span className="text-xs text-text-primary flex-1">{copy.dashboard.quota.banner}</span>
      <button
        onClick={handleExport}
        className="text-xs font-mono uppercase font-semibold text-warning hover:text-warning/80 transition-colors"
      >
        {copy.dashboard.quota.exportCta}
      </button>
      {onPurge && (
        <button
          onClick={onPurge}
          className="text-xs font-mono uppercase font-semibold text-warning hover:text-warning/80 transition-colors ml-2"
        >
          {copy.dashboard.quota.purgeCta}
        </button>
      )}
    </div>
  );
}