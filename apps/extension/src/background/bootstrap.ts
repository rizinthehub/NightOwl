import { db } from 'nightowl-shared-db';
import { ALARM_NAMES, STORAGE_KEYS } from '../shared-ext/constants';
import { ALARM_DWELL_TICK_MINUTES, ALARM_DAILY_MAINTENANCE_MINUTES } from 'nightowl-shared-tokens';

export async function onInstalled(details: chrome.runtime.InstalledDetails): Promise<void> {
  if (details.reason === 'install') {
    await seedFirstInstallSettings();
  } else if (details.reason === 'update') {
    await handleUpdate(details.previousVersion ?? 'unknown');
  }
  await registerAlarms();
}

async function seedFirstInstallSettings(): Promise<void> {
  const now = Date.now();
  await db.settings.bulkPut([
    { key: 'trackingEnabled', value: true },
    { key: 'firstInstallDate', value: now },
    { key: 'syncEnabled', value: false },
    { key: 'quotaWarningShown', value: false },
    { key: 'lastKnownTimezone', value: Intl.DateTimeFormat().resolvedOptions().timeZone },
    { key: 'lastAutoPurgeAt', value: 0 },
    { key: 'schemaVersion', value: 1 },
    { key: 'installedVersion', value: chrome.runtime.getManifest().version },
  ]);
  await chrome.storage.local.set({
    [STORAGE_KEYS.LOCAL_SETTINGS_MIRROR]: { trackingEnabled: true },
  });
}

async function handleUpdate(previousVersion: string): Promise<void> {
  await db.settings.put({ key: 'installedVersion', value: chrome.runtime.getManifest().version });
}

async function registerAlarms(): Promise<void> {
  await chrome.alarms.create(ALARM_NAMES.DWELL_TICK, { periodInMinutes: ALARM_DWELL_TICK_MINUTES });
  await chrome.alarms.create(ALARM_NAMES.DAILY_MAINTENANCE, {
    periodInMinutes: ALARM_DAILY_MAINTENANCE_MINUTES,
  });
}
