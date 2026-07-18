import { db } from 'nightowl-shared-db';
import { MessageType } from 'nightowl-shared-types';
import { getActiveDwell, setActiveDwell } from '../sessionState';
import { updateVisitDuration } from '../visitWriter';
import { MIN_DWELL_MS } from 'nightowl-shared-tokens';

export async function handleSetTrackingEnabled(payload: {
  enabled: boolean;
}): Promise<{ enabled: boolean }> {
  const { enabled } = payload;

  // Write to IndexedDB
  await db.settings.put({ key: 'trackingEnabled', value: enabled });

  // Mirror to chrome.storage.local for fast reads
  const res = await chrome.storage.local.get('settingsMirror');
  await chrome.storage.local.set({
    settingsMirror: { ...res.settingsMirror, trackingEnabled: enabled },
  });

  // If turning OFF: close any active dwell
  if (!enabled) {
    const dwell = await getActiveDwell();
    if (dwell?.visitRowId != null) {
      const durationMs = Date.now() - dwell.startedAt;
      if (durationMs >= MIN_DWELL_MS) {
        await updateVisitDuration(dwell.visitRowId, durationMs);
      }
      await setActiveDwell(null);
    }
  }

  // Broadcast settings change
  chrome.runtime.sendMessage({
    type: MessageType.MSG_SETTINGS_CHANGED,
    payload: { keys: ['trackingEnabled'] },
  }).catch(() => {});

  return { enabled };
}