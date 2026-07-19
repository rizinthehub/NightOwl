import { db } from 'nightowl-shared-db';

export async function handleDeleteAllData(payload: { confirmation: string }): Promise<{
  deletedAt: number;
  countsBeforeDelete: Record<string, number>;
}> {
  if (payload.confirmation !== 'DELETE') {
    throw new Error('CONFIRMATION_MISMATCH: Confirmation string must be exactly "DELETE".');
  }

  const [visitCount, overrideCount, reportCount, settingCount] = await Promise.all([
    db.visits.count(),
    db.domainOverrides.count(),
    db.weeklyReports.count(),
    db.settings.count(),
  ]);

  await db.delete();
  await chrome.storage.local.clear();
  await chrome.storage.session.clear();

  const alarms = await chrome.alarms.getAll();
  await Promise.all(alarms.map((a) => chrome.alarms.clear(a.name)));

  await db.open();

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

  await chrome.storage.local.set({ settingsMirror: { trackingEnabled: true } });

  chrome.alarms.create('ALARM_DWELL_TICK', { periodInMinutes: 1 });
  chrome.alarms.create('ALARM_DAILY_MAINTENANCE', { periodInMinutes: 24 * 60 });

  chrome.runtime.sendMessage({
    type: 'MSG_SETTINGS_CHANGED',
    payload: { keys: ['*'] },
  }).catch(() => {});

  return {
    deletedAt: now,
    countsBeforeDelete: {
      visits: visitCount,
      domainOverrides: overrideCount,
      weeklyReports: reportCount,
      settings: settingCount,
    },
  };
}