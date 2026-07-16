import type { WeeklyReport } from './charts';

export interface SyncableReport {
  weekStartDate: string;
  weekEndDate: string;
  reportData: WeeklyReport;
  generatedAt: number;
}

export type SyncStatus =
  | { state: 'disabled' }
  | { state: 'idle'; lastSyncedAt: number | null }
  | { state: 'syncing'; direction: 'push' | 'pull' }
  | { state: 'error'; message: string; lastSyncedAt: number | null };
