import { db } from 'nightowl-shared-db';

/** Called opportunistically. Returns true if timezone changed and reports were invalidated. */
export async function detectAndHandleTimezoneChange(): Promise<boolean> {
  const currentTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const stored = await db.settings.get('lastKnownTimezone');
  if (stored?.value !== currentTz) {
    await db.weeklyReports.clear();
    await db.settings.put({ key: 'lastKnownTimezone', value: currentTz });
    console.log(`[NightOwl] Timezone changed: ${stored?.value} → ${currentTz}. Reports invalidated.`);
    return true;
  }
  return false;
}