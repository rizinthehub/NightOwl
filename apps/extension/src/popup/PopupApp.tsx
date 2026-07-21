import { useState, useCallback } from 'react';
import { useTrackingEnabled } from './hooks/useTrackingEnabled';
import { useStorageQuota } from './hooks/useStorageQuota';
import { useToast, Toast } from './components/Toast';
import { PopupHeader } from './components/PopupHeader';
import { QuotaWarningBanner } from './components/QuotaWarningBanner';
import { WeekSelector } from './components/WeekSelector';
import { QuickStats } from './components/QuickStats';
import { TrackingToggle } from './components/TrackingToggle';
import { PopupFooter } from './components/PopupFooter';
import { PopupSettingsMenu } from './components/PopupSettingsMenu';
import { PopupDeleteConfirm } from './components/PopupDeleteConfirm';
import { sendMessage } from './lib/sendMessage';
import { MessageType } from 'nightowl-shared-types';

export function PopupApp() {
  const { enabled, toggle } = useTrackingEnabled();
  const { warning, fraction } = useStorageQuota();
  const [scope, setScope] = useState<'today' | 'thisWeek' | 'lastWeek'>('today');
  const [showDelete, setShowDelete] = useState(false);
  const { toasts, push: pushToast, dismiss } = useToast();

  const handleExport = useCallback(async () => {
    try {
      const res = (await sendMessage({
        type: MessageType.MSG_EXPORT_ALL_DATA,
        payload: {},
      })) as { export: { counts: { visits: number }; [key: string]: unknown } };
      const json = JSON.stringify(res.export, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nightowl-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast('success', `Exported ${res.export.counts.visits} visits`);
    } catch {
      pushToast('error', 'Export failed');
    }
  }, [pushToast]);

  const handleDeleteDone = useCallback(
    (deleted: boolean) => {
      setShowDelete(false);
      if (deleted) pushToast('success', 'All data deleted');
    },
    [pushToast],
  );

  return (
    <div className="relative w-[400px] h-[560px] bg-bg-elevated text-text-primary flex flex-col overflow-hidden font-sans">
      <PopupHeader trackingEnabled={enabled}>
        <PopupSettingsMenu onDeleteClick={() => setShowDelete(true)} onExportClick={handleExport} />
      </PopupHeader>

      {warning && <QuotaWarningBanner usageFraction={fraction} />}
      <WeekSelector value={scope} onChange={setScope} />

      <div className="flex-1 overflow-y-auto">
        <QuickStats scope={scope} trackingEnabled={enabled} />
      </div>

            <TrackingToggle enabled={enabled} onToggle={toggle} />
      <PopupFooter />

      {toasts.length > 0 && (
        <div className="absolute bottom-14 left-3 right-3 flex flex-col gap-1.5 z-40">
          {toasts.map((t) => (
            <Toast key={t.id} toast={t} onDismiss={dismiss} />
          ))}
        </div>
      )}

      {showDelete && <PopupDeleteConfirm onDone={handleDeleteDone} />}
    </div>
  );
}