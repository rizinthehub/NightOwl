import { useState } from 'react';
import { Download } from 'lucide-react';
import { MessageType } from 'nightowl-shared-types';
import { sendMessage } from '../../lib/sendMessage';
import { downloadJson } from '../../lib/downloadJson';
import { useToast } from '../ui/ToastProvider';
import { Spinner } from '../ui/Spinner';
import { Button } from '../ui/Button';
import { copy } from '../../lib/copy';

export function ExportButton() {
  const [state, setState] = useState<'idle' | 'exporting'>('idle');
  const toast = useToast();

  async function handleExport() {
    setState('exporting');
    try {
      const res = await sendMessage<{ export: any }>({
        type: MessageType.MSG_EXPORT_ALL_DATA,
        payload: {},
      });
      const filename = `nightowl-export-${new Date().toISOString().slice(0, 10)}.json`;
      downloadJson(res.export, filename);
      toast.push({
        kind: 'success',
        message: `Exported ${res.export.counts.visits} visits to ${filename}`,
      });
    } catch {
      toast.push({ kind: 'error', message: copy.dashboard.toast.exportError });
    } finally {
      setState('idle');
    }
  }

  return (
    <div>
      <Button
        variant="primary"
        size="md"
        disabled={state === 'exporting'}
        onClick={handleExport}
      >
        {state === 'exporting' ? (
          <>
            <Spinner size={14} className="mr-2" /> Exporting…
          </>
        ) : (
          <>
            <Download className="w-4 h-4 mr-2" /> Export all data
          </>
        )}
      </Button>
      <p className="text-xs text-text-muted mt-2">
        Downloads a JSON file with all your tracked data. Your export never leaves your browser.
      </p>
    </div>
  );
}