import type { TimeWindow, BehaviorCategory } from './enums';
import type { WeeklyReport } from './charts';

export interface Visit {
  id?: number;
  domain: string;
  timestamp: number;
  duration: number;
  timeWindow: TimeWindow;
  category: BehaviorCategory;
  isOverridden: boolean;
}

export interface DomainOverride {
  domain: string;
  customCategory: BehaviorCategory;
  updatedAt: number;
}

export interface WeeklyReportRow {
  weekStartDate: string;
  weekEndDate: string;
  reportData: WeeklyReport;
  generatedAt: number;
}

export interface Setting {
  key: string;
  value: unknown;
}

export interface DomainStat {
  domain: string;
  durationMs: number;
  visitCount: number;
  category: BehaviorCategory;
  isOverridden: boolean;
}
