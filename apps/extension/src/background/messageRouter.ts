import { z } from 'zod';
import { MessageType } from 'nightowl-shared-types';
import { handleGetQuickStats } from './handlers/getQuickStats';
import { handleGetTrackingEnabled } from './handlers/getTrackingEnabled';
import { handleSetTrackingEnabled } from './handlers/setTrackingEnabled';
import { handleOpenDashboard } from './handlers/openDashboard';
import { handleGetStorageQuota } from './handlers/getStorageQuota';
import { handleExportAllData } from './handlers/exportAllData';
import { handleDeleteAllData } from './handlers/deleteAllData';
import { handleSetDomainOverride } from './handlers/setDomainOverride';

const DeleteAllDataRequestSchema = z.object({
  confirmation: z.literal('DELETE'),
}).strict();

const SetDomainOverrideRequestSchema = z.object({
  domain: z.string().min(3).max(255).regex(/^[a-z0-9.-]+\.[a-z]{2,}$/),
  category: z.enum(['PRODUCTIVE', 'EXPLORATORY', 'ESCAPIST']).nullable(),
}).strict();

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
  return true;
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
      case MessageType.MSG_EXPORT_ALL_DATA: {
        const data = await handleExportAllData();
        return { ok: true, data };
      }
      case MessageType.MSG_DELETE_ALL_DATA: {
        const p = DeleteAllDataRequestSchema.parse(payload);
        const data = await handleDeleteAllData(p);
        return { ok: true, data };
      }
      case MessageType.MSG_SET_DOMAIN_OVERRIDE: {
        const p = SetDomainOverrideRequestSchema.parse(payload);
        const data = await handleSetDomainOverride(p);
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