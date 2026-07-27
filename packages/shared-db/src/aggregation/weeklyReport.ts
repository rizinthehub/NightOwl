import type { Visit, BehaviorCategory, TimeWindow, WeeklyReport, DomainStat, HeatmapCell, HeatmapMatrix, ShadowScheduleData, HonestVsLinkedInData } from 'nightowl-shared-types';

import { classifyDomain } from 'nightowl-shared-classifier';

import { bucketTimestamp, getIsoWeekStart, getIsoDayOfWeek, getHourOfDay } from 'nightowl-shared-classifier';

import { TOP_DOMAINS_OVERALL_LIMIT, TOP_DOMAINS_PER_WINDOW_LIMIT, TOP_DOMAINS_PER_CELL_LIMIT, DOMINANT_CATEGORY_THRESHOLD } from 'nightowl-shared-tokens';

import { CATEGORIES_IN_ORDER, DAY_SELF_HOURS, NIGHT_SELF_HOURS } from 'nightowl-shared-types';

export function buildWeeklyReport(
  visits: Visit[],
  weekStartDate: string,
  weekEndDate: string,
  timeZone?: string,
): WeeklyReport {
  const tz = timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const now = Date.now();

  const totalDurationMs = visits.reduce((sum, v) => sum + v.duration, 0);

  // Category totals
  const categoryTotals: Record<BehaviorCategory, number> = { PRODUCTIVE: 0, EXPLORATORY: 0, ESCAPIST: 0 };
  for (const v of visits) {
    categoryTotals[v.category] += v.duration;
  }

  // Time window totals
  const timeWindowTotals: Record<TimeWindow, number> = { MORNING: 0, AFTERNOON: 0, EVENING: 0, NIGHT: 0 };
  for (const v of visits) {
    const tw = bucketTimestamp(v.timestamp, tz);
    timeWindowTotals[tw] += v.duration;
  }

  // Top domains per time window
  const topDomainsPerWindow: Record<TimeWindow, DomainStat[]> = {
    MORNING: [], AFTERNOON: [], EVENING: [], NIGHT: [],
  };
  const windowBuckets: Record<TimeWindow, Map<string, DomainStat>> = {
    MORNING: new Map(), AFTERNOON: new Map(), EVENING: new Map(), NIGHT: new Map(),
  };
  for (const v of visits) {
    const tw = bucketTimestamp(v.timestamp, tz);
    const bucket = windowBuckets[tw];
    const existing = bucket.get(v.domain);
    if (existing) {
      existing.durationMs += v.duration;
      existing.visitCount += 1;
    } else {
      bucket.set(v.domain, { domain: v.domain, durationMs: v.duration, visitCount: 1, category: v.category, isOverridden: v.isOverridden });
    }
  }
  for (const tw of ['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT'] as TimeWindow[]) {
    topDomainsPerWindow[tw] = Array.from(windowBuckets[tw].values())
      .sort((a, b) => b.durationMs - a.durationMs)
      .slice(0, TOP_DOMAINS_PER_WINDOW_LIMIT);
  }

  // Top domains overall
  const domainMap = new Map<string, DomainStat>();
  for (const v of visits) {
    const existing = domainMap.get(v.domain);
    if (existing) {
      existing.durationMs += v.duration;
      existing.visitCount += 1;
    } else {
      domainMap.set(v.domain, { domain: v.domain, durationMs: v.duration, visitCount: 1, category: v.category, isOverridden: v.isOverridden });
    }
  }
  const topDomainsOverall = Array.from(domainMap.values())
    .sort((a, b) => b.durationMs - a.durationMs)
    .slice(0, TOP_DOMAINS_OVERALL_LIMIT);

  // Day/Night split
  const daySelfDurationMs = timeWindowTotals.MORNING + timeWindowTotals.AFTERNOON;
  const nightSelfDurationMs = timeWindowTotals.EVENING + timeWindowTotals.NIGHT;
  const totalOrZero = daySelfDurationMs + nightSelfDurationMs;
  const ratioDayToNight = totalOrZero > 0 ? daySelfDurationMs / totalOrZero : 0;

  // Shadow Schedule
  const shadowSchedule: ShadowScheduleData = {
    weekStartDate,
    weekEndDate,
    daySelf: buildHeatmapMatrix(visits, DAY_SELF_HOURS, tz),
    nightSelf: buildHeatmapMatrix(visits, NIGHT_SELF_HOURS, tz),
  };

  // Honest vs LinkedIn
  const honestVsLinkedIn = buildHonestVsLinkedIn(topDomainsOverall, categoryTotals, totalDurationMs);

  return {
    weekStartDate,
    weekEndDate,
    generatedAt: now,
    totalVisits: visits.length,
    totalDurationMs,
    categoryTotals,
    timeWindowTotals,
    topDomainsPerWindow,
    topDomainsOverall,
    daySelfNightSelfSplit: { daySelfDurationMs, nightSelfDurationMs, ratioDayToNight },
    shadowSchedule,
    honestVsLinkedIn,
    schemaVersion: 1,
  };
}

function buildHeatmapMatrix(
  visits: Visit[],
  hoursInScope: readonly number[],
  timeZone: string,
): HeatmapMatrix {
  const cellMap = new Map<string, {
    dayOfWeek: number; hourOfDay: number;
    totalDurationMs: number; visitCount: number;
    categorySplit: Record<BehaviorCategory, number>;
    domainAggregate: Map<string, DomainStat>;
  }>();

  // Initialize all cells with zero
  for (let d = 0; d < 7; d++) {
    for (const h of hoursInScope) {
      const key = `${d}:${h}`;
      cellMap.set(key, {
        dayOfWeek: d, hourOfDay: h,
        totalDurationMs: 0, visitCount: 0,
        categorySplit: { PRODUCTIVE: 0, EXPLORATORY: 0, ESCAPIST: 0 },
        domainAggregate: new Map(),
      });
    }
  }

  for (const v of visits) {
    const hour = getHourOfDay(v.timestamp, timeZone);
    if (!hoursInScope.includes(hour)) continue;
    const day = getIsoDayOfWeek(v.timestamp, timeZone);
    const key = `${day}:${hour}`;
    const cell = cellMap.get(key);
    if (!cell) continue;
    cell.totalDurationMs += v.duration;
    cell.visitCount += 1;
    cell.categorySplit[v.category] += v.duration;

    const d = cell.domainAggregate.get(v.domain);
    if (d) {
      d.durationMs += v.duration;
      d.visitCount += 1;
    } else {
      cell.domainAggregate.set(v.domain, {
        domain: v.domain, durationMs: v.duration, visitCount: 1,
        category: v.category, isOverridden: v.isOverridden,
      });
    }
  }

  const cells: HeatmapCell[] = Array.from(cellMap.values()).map((c) => {
    let dominantCategory: BehaviorCategory | null = null;
    if (c.totalDurationMs > 0) {
      const maxCat = CATEGORIES_IN_ORDER.reduce(
        (best, cat) => c.categorySplit[cat] > c.categorySplit[best] ? cat : best,
        CATEGORIES_IN_ORDER[0]!,    // ← THE FIX: added ! non-null assertion
      );
      if (c.categorySplit[maxCat] / c.totalDurationMs >= DOMINANT_CATEGORY_THRESHOLD) {
        dominantCategory = maxCat;
      }
    }

    return {
      dayOfWeek: c.dayOfWeek as 0 | 1 | 2 | 3 | 4 | 5 | 6,
      hourOfDay: c.hourOfDay,
      totalDurationMs: c.totalDurationMs,
      visitCount: c.visitCount,
      dominantCategory,
      categorySplit: c.categorySplit,
      topDomainsInCell: Array.from(c.domainAggregate.values())
        .sort((a, b) => b.durationMs - a.durationMs)
        .slice(0, TOP_DOMAINS_PER_CELL_LIMIT),
    };
  });

  // Matrix-level totals
  const categoryTotals: Record<BehaviorCategory, number> = { PRODUCTIVE: 0, EXPLORATORY: 0, ESCAPIST: 0 };
  const matrixDomainAgg = new Map<string, DomainStat>();
  for (const c of cells) {
    for (const cat of CATEGORIES_IN_ORDER) {
      categoryTotals[cat] += c.categorySplit[cat];
    }
    for (const d of c.topDomainsInCell) {
      const existing = matrixDomainAgg.get(d.domain);
      if (existing) {
        existing.durationMs += d.durationMs;
        existing.visitCount += d.visitCount;
      } else {
        matrixDomainAgg.set(d.domain, { ...d });
      }
    }
  }
  const topDomains = Array.from(matrixDomainAgg.values())
    .sort((a, b) => b.durationMs - a.durationMs)
    .slice(0, TOP_DOMAINS_OVERALL_LIMIT);

  return { cells, categoryTotals, topDomains };
}

function buildHonestVsLinkedIn(
  topDomainsOverall: DomainStat[],
  categoryTotals: Record<BehaviorCategory, number>,
  totalTimeMs: number,
): HonestVsLinkedInData {
  const topDomainsByCategory: Record<BehaviorCategory, DomainStat[]> = {
    PRODUCTIVE: [], EXPLORATORY: [], ESCAPIST: [],
  };
  for (const d of topDomainsOverall) {
    if (topDomainsByCategory[d.category].length < 5) {
      topDomainsByCategory[d.category].push(d);
    }
  }

  const productiveDomains = topDomainsByCategory.PRODUCTIVE;
  const productiveTimeMs = categoryTotals.PRODUCTIVE;

  const achievementBlurbs: string[] = productiveDomains.slice(0, 5).map((d) => {
    const h = Math.floor(d.durationMs / (60 * 60 * 1000));
    const m = Math.floor((d.durationMs % (60 * 60 * 1000)) / (60 * 1000));
    const dur = h > 0 ? `${h}h ${m}m` : `${m}m`;
    return `Spent ${dur} on ${d.domain}`;
  });

  const totalOrOne = totalTimeMs || 1;
  return {
    honest: {
      categorySplit: categoryTotals,
      topDomainsByCategory,
      totalTimeMs,
    },
    linkedIn: {
      productiveTimeMs,
      productiveDomains,
      achievementBlurbs,
    },
    gap: {
      percentEscapist: categoryTotals.ESCAPIST / totalOrOne,
      percentProductive: categoryTotals.PRODUCTIVE / totalOrOne,
      percentExploratory: categoryTotals.EXPLORATORY / totalOrOne,
      honestHours: totalTimeMs / (60 * 60 * 1000),
      linkedInHours: productiveTimeMs / (60 * 60 * 1000),
    },
  };
}