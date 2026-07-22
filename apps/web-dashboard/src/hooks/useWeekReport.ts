import { useState, useEffect } from 'react';
import { db, buildWeeklyReport, getVisitsInRangeReclassified } from 'nightowl-shared-db';
import type { WeeklyReport } from 'nightowl-shared-types';
import { weekToMsRange, getWeekEnd } from '../lib/dateUtils';

export function useWeekReport(weekStart: string) {
  const [report, setReport] = useState<WeeklyReport | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const cached = await db.weeklyReports.get(weekStart);
        if (cached) {
          if (!cancelled) setReport(cached.reportData as WeeklyReport);
          return;
        }

        const { startMs, endMs } = weekToMsRange(weekStart);
        const weekEnd = getWeekEnd(weekStart);
        const visits = await getVisitsInRangeReclassified(startMs, endMs);

        if (visits.length === 0) {
          if (!cancelled) setReport(null);
          return;
        }

        const built = buildWeeklyReport(visits, weekStart, weekEnd);
        await db.weeklyReports.put({
          weekStartDate: weekStart,
          weekEndDate: weekEnd,
          reportData: built,
          generatedAt: built.generatedAt,
        });
        if (!cancelled) setReport(built);
      } catch (err) {
        console.error('[NightOwl] useWeekReport failed:', err);
        if (!cancelled) setReport(null);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [weekStart]);

  return report;
}