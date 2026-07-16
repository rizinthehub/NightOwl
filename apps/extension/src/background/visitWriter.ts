import { db } from 'nightowl-shared-db';
import { bucketTimestamp, classifyDomain, getIsoWeekStart } from 'nightowl-shared-classifier';
import { getOverridesMap } from 'nightowl-shared-db';
import { MIN_INTER_VISIT_MS, DEFAULT_INITIAL_DURATION_MS, MAX_DWELL_MS } from 'nightowl-shared-tokens';
import type { Visit, BehaviorCategory } from 'nightowl-shared-types';

interface WriteResult {
  written: boolean;
  visitId?: number;
  reason?: 'DEDUPED' | 'QUOTA' | 'ERROR';
}

export async function writeVisit(domain: string, timestamp: number): Promise<WriteResult> {
  const recent = await db.visits
    .where('[domain+timestamp]')
    .between([domain, timestamp - MIN_INTER_VISIT_MS], [domain, timestamp], true, true)
    .count();
  if (recent > 0) return { written: false, reason: 'DEDUPED' };

  const overridesMap = await getOverridesMap();
  const { category, isOverridden } = classifyDomain(domain, overridesMap);
  const timeWindow = bucketTimestamp(timestamp);

  const row: Visit = {
    domain,
    timestamp,
    duration: DEFAULT_INITIAL_DURATION_MS,
    timeWindow,
    category,
    isOverridden,
  };

  try {
    const id = await db.visits.add(row);
    await db.weeklyReports.delete(getIsoWeekStart(timestamp));
    return { written: true, visitId: id as number };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      await db.settings.put({ key: 'quotaWarningShown', value: true });
      const { purgeOldVisits } = await import('nightowl-shared-db');
      await purgeOldVisits();
      try {
        const id = await db.visits.add(row);
        await db.weeklyReports.delete(getIsoWeekStart(timestamp));
        return { written: true, visitId: id as number };
      } catch {
        return { written: false, reason: 'QUOTA' };
      }
    }
    console.error('[NightOwl] Visit write failed:', err);
    return { written: false, reason: 'ERROR' };
  }
}

export async function updateVisitDuration(visitId: number, durationMs: number): Promise<void> {
  const { MAX_DWELL_MS: maxDwell } = await import('nightowl-shared-tokens');
  const capped = Math.min(durationMs, maxDwell);
  await db.visits.update(visitId, { duration: capped });
}
