import { db } from 'nightowl-shared-db';

export async function handleGetTrackingEnabled(): Promise<{ enabled: boolean }> {
  try {
    // Fast path: check chrome.storage.local mirror first
    const res = await chrome.storage.local.get('settingsMirror');
    if (res.settingsMirror?.trackingEnabled !== undefined) {
      return { enabled: res.settingsMirror.trackingEnabled === true };
    }
  } catch {
    // Fall through to Dexie
  }

  // Slow path: read from IndexedDB
  const setting = await db.settings.get('trackingEnabled');
  return { enabled: setting?.value !== false };
}