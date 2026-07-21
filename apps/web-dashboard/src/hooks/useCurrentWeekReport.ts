import { useState, useEffect } from 'react';
import { db } from 'nightowl-shared-db';
import { getIsoWeekStart } from 'nightowl-shared-classifier';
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
        } else {
          setReport(null);
        }
      } catch {
        setReport(null);
      }
    }
    load();
  }, []);

  return report;
}