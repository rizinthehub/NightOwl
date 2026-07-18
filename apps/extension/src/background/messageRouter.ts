import { z } from 'zod';
import { MessageType } from 'nightowl-shared-types';
import { handleGetQuickStats } from './handlers/getQuickStats';
import { handleGetTrackingEnabled } from './handlers/getTrackingEnabled';
import { handleSetTrackingEnabled } from './handlers/setTrackingEnabled';
import { handleOpenDashboard } from './handlers/openDashboard';
import { handleGetStorageQuota } from './handlers/getStorageQuota';

export function onMessage(
  msg: unknown,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (r: unknown) => void,
): boolean {
  handleAsync(msg)
    .then(sendResponse)
    .catch((err) => {
      console.error('[NightOwl] Handler error:', err);
      sendResponse({ ok: false, error: { code: 'INTERNAL', message: String(err) } });
    });
  return true; // keep message channel open for async response
}

async function handleAsync(msg: unknown): Promise<{ ok: boolean; data?: unknown; error?: { code: string; message: string } }> {
  if (typeof msg !== 'object' || msg === null || typeof (msg as any).type !== 'string') {
    return { ok: false, error: { code: 'UNKNOWN_MESSAGE_TYPE', message: 'Bad message shape' } };
  }
  const type = (msg as any).type as string;
  const payload = (msg as any).payload;

  try {
    switch (type) {
      case MessageType.MSG_GET_QUICK_STATS: {
        const data = await handleGetQuickStats(payload);
        return { ok: true, data };
      }
      case MessageType.MSG_GET_TRACKING_ENABLED: {
        const data = await handleGetTrackingEnabled();
        return { ok: true, data };
      }
      case MessageType.MSG_SET_TRACKING_ENABLED: {
        const data = await handleSetTrackingEnabled(payload);
        return { ok: true, data };
      }
      case MessageType.MSG_OPEN_DASHBOARD: {
        const data = await handleOpenDashboard(payload);
        return { ok: true, data };
      }
      case MessageType.MSG_GET_STORAGE_QUOTA: {
        const data = await handleGetStorageQuota();
        return { ok: true, data };
      }
      case MessageType.MSG_SETTINGS_CHANGED:
        return { ok: true, data: {} };
      default:
        return { ok: false, error: { code: 'UNKNOWN_MESSAGE_TYPE', message: `Unknown type: ${type}` } };
    }
  } catch (err) {
    if (err instanceof z.ZodError) {
      return { ok: false, error: { code: 'INVALID_PAYLOAD', message: err.message } };
    }
    throw err;
  }
}