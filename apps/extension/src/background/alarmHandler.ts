import { ALARM_NAMES } from '../shared-ext/constants';
import { tickActiveDwell } from './dwellTracker';
import { db, purgeOldVisits, getQuotaStatus } from 'nightowl-shared-db';
import { detectAndHandleTimezoneChange } from './timezoneCheck';

export async function onAlarm(alarm: chrome.alarms.Alarm): Promise<void> {
  if (alarm.name === ALARM_NAMES.DWELL_TICK) {
    await tickActiveDwell();
    return;
  }
  if (alarm.name === ALARM_NAMES.DAILY_MAINTENANCE) {
    await runDailyMaintenance();
    return;
  }
}

async function runDailyMaintenance(): Promise<void> {
  await detectAndHandleTimezoneChange();

  // Purge old visits (F-14)
  const deleted = await purgeOldVisits();
  console.log(`[NightOwl] Purged ${deleted} old visits`);
  // Invalidate any reports that fell within purged range
  if (deleted > 0) {
    await db.weeklyReports.clear();
  }
  // Update last-purge timestamp
  await db.settings.put({ key: 'lastAutoPurgeAt', value: Date.now() });
  // Refresh quota-warning setting
  const q = await getQuotaStatus();
  if (!q.warning) {
    await db.settings.put({ key: 'quotaWarningShown', value: false });
  }
}
