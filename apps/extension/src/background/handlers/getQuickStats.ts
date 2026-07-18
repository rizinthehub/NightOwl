import { db } from 'nightowl-shared-db';
import { classifyDomain } from 'nightowl-shared-classifier';
import { bucketTimestamp } from 'nightowl-shared-classifier';
import type { BehaviorCategory } from 'nightowl-shared-types';

export async function handleGetQuickStats(payload: {
  asOfTimestamp: number;
  windowSize: 'today' | 'thisWeek' | 'lastWeek';
}) {
  const now = payload.asOfTimestamp || Date.now();
  const windowSize = payload.windowSize || 'today';

  // Calculate time range based on window size
  const { startMs, endMs } = getTimeRange(now, windowSize);

  // Fetch visits in range
  const visits = await db.visits
    .where('timestamp')
    .between(startMs, endMs, true, true)
    .toArray();

  // Get overrides for read-time reclassification
  const overrides = await db.domainOverrides.toArray();
  const overridesMap: Record<string, BehaviorCategory> = {};
  for (const o of overrides) {
    overridesMap[o.domain] = o.customCategory;
  }

  // Reclassify at read time
  for (const v of visits) {
    const result = classifyDomain(v.domain, overridesMap);
    v.category = result.category;
    v.isOverridden = result.isOverridden;
  }

  // Calculate category split
  const categorySplit: Record<BehaviorCategory, number> = {
    PRODUCTIVE: 0,
    EXPLORATORY: 0,
    ESCAPIST: 0,
  };
  let totalDurationMs = 0;

  // Aggregate by domain
  const domainMap = new Map<string, { domain: string; durationMs: number; visitCount: number; category: BehaviorCategory }>();
  for (const v of visits) {
    categorySplit[v.category] += v.duration;
    totalDurationMs += v.duration;

    const existing = domainMap.get(v.domain);
    if (existing) {
      existing.durationMs += v.duration;
      existing.visitCount += 1;
    } else {
      domainMap.set(v.domain, {
        domain: v.domain,
        durationMs: v.duration,
        visitCount: 1,
        category: v.category,
      });
    }
  }

  // Top 3 domains by duration
  const topDomainsToday = Array.from(domainMap.values())
    .sort((a, b) => b.durationMs - a.durationMs)
    .slice(0, 3);

  return {
    currentTimeWindow: bucketTimestamp(now),
    categorySplit,
    topDomainsToday,
    todayTotalVisits: visits.length,
    todayTotalDurationMs: totalDurationMs,
  };
}

function getTimeRange(now: number, windowSize: 'today' | 'thisWeek' | 'lastWeek') {
  const d = new Date(now);
  const startOfToday = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

  if (windowSize === 'today') {
    return { startMs: startOfToday, endMs: now };
  }

  // Get Monday of current week
  const day = d.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const mondayThisWeek = new Date(d.getFullYear(), d.getMonth(), d.getDate() + mondayOffset).getTime();

  if (windowSize === 'thisWeek') {
    return { startMs: mondayThisWeek, endMs: now };
  }

  // Last week = previous Monday to Sunday
  const mondayLastWeek = mondayThisWeek - 7 * 24 * 60 * 60 * 1000;
  const sundayLastWeek = mondayThisWeek - 1;
  return { startMs: mondayLastWeek, endMs: sundayLastWeek };
}