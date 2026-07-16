import { db } from '../database';
import type { WeeklyReport, WeeklyReportRow } from 'nightowl-shared-types';

export async function getWeeklyReport(weekStart: string): Promise<WeeklyReportRow | undefined> {
  return db.weeklyReports.get(weekStart);
}

export async function saveWeeklyReport(row: WeeklyReportRow): Promise<void> {
  await db.weeklyReports.put(row);
}

export async function invalidateWeek(weekStart: string): Promise<void> {
  await db.weeklyReports.delete(weekStart);
}

export async function invalidateAllReports(): Promise<void> {
  await db.weeklyReports.clear();
}
