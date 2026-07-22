import { useState, useEffect } from 'react';
import { db, getVisitsInRangeReclassified } from 'nightowl-shared-db';
import { getIsoWeekStart } from 'nightowl-shared-classifier';
import { buildWeeklyReport } from 'nightowl-shared-db';
import type { WeeklyReport } from 'nightowl-shared-types';

export function useCurrentWeekReport(): WeeklyReport | null | undefined {
  const [report, setReport] = useState<WeeklyReport | null | undefined>(undefined);

  useEffect(() => {
    async function load() {
      try {
        const weekStart = getIsoWeekStart(Date.now());
        const cached = await db.weeklyReports.get(weekStart);
        if (cached) {
          setReport(cached.reportData as WeeklyReport);
          return;
        }

        // Cache miss: build from raw visits
        const weekStartMs = new Date(weekStart + 'T00:00:00').getTime();
        const weekEndMs = weekStartMs + 7 * 24 * 60 * 60 * 1000;
        const weekEndDate = new Date(weekEndMs - 1).toISOString().slice(0, 10);

        const visits = await getVisitsInRangeReclassified(weekStartMs, weekEndMs);
        if (visits.length === 0) {
          setReport(null);
          return;
        }

        const built = buildWeeklyReport(visits, weekStart, weekEndDate);
        await db.weeklyReports.put({
          weekStartDate: weekStart,
          weekEndDate,
          reportData: built,
          generatedAt: built.generatedAt,
        });
        setReport(built);
      } catch (err) {
        console.error('[NightOwl] Failed to load weekly report:', err);
        setReport(null);
      }
    }
    load();
  }, []);

  return report;
}