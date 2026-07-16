import { ALARM_NAMES } from '../shared-ext/constants';
import { tickActiveDwell } from './dwellTracker';
import { db, purgeOldVisits, getQuotaStatus } from 'nightowl-shared-db';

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
  const deleted = await purgeOldVisits();
  console.log('[NightOwl] Purged ' + deleted + ' old visits');
  if (deleted > 0) {
    await db.weeklyReports.clear();
  }
  await db.settings.put({ key: 'lastAutoPurgeAt', value: Date.now() });
  const q = await getQuotaStatus();
  if (!q.warning) {
    await db.settings.put({ key: 'quotaWarningShown', value: false });
  }
}
