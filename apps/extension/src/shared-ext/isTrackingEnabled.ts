import { STORAGE_KEYS } from './constants';

export async function isTrackingEnabled(): Promise<boolean> {
  const res = await chrome.storage.local.get(STORAGE_KEYS.LOCAL_SETTINGS_MIRROR);
  if (res[STORAGE_KEYS.LOCAL_SETTINGS_MIRROR]?.trackingEnabled !== undefined) {
    return res[STORAGE_KEYS.LOCAL_SETTINGS_MIRROR].trackingEnabled === true;
  }
  const { getSetting } = await import('nightowl-shared-db');
  const v = await getSetting<boolean>('trackingEnabled');
  return v !== false;
}
