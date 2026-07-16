import type { TimeWindow, BehaviorCategory, IsoDayOfWeek } from './enums';
import type { DomainStat } from './domain';

export interface HeatmapCell {
  dayOfWeek: IsoDayOfWeek;
  hourOfDay: number;
  totalDurationMs: number;
  visitCount: number;
  dominantCategory: BehaviorCategory | null;
  categorySplit: Record<BehaviorCategory, number>;
  topDomainsInCell: DomainStat[];
}

export interface HeatmapMatrix {
  cells: HeatmapCell[];
  categoryTotals: Record<BehaviorCategory, number>;
  topDomains: DomainStat[];
}

export interface ShadowScheduleData {
  weekStartDate: string;
  weekEndDate: string;
  daySelf: HeatmapMatrix;
  nightSelf: HeatmapMatrix;
}

export interface HonestVsLinkedInData {
  honest: {
    categorySplit: Record<BehaviorCategory, number>;
    topDomainsByCategory: Record<BehaviorCategory, DomainStat[]>;
    totalTimeMs: number;
  };
  linkedIn: {
    productiveTimeMs: number;
    productiveDomains: DomainStat[];
    achievementBlurbs: string[];
  };
  gap: {
    percentEscapist: number;
    percentProductive: number;
    percentExploratory: number;
    honestHours: number;
    linkedInHours: number;
  };
}

export interface WeeklyReport {
  weekStartDate: string;
  weekEndDate: string;
  generatedAt: number;
  totalVisits: number;
  totalDurationMs: number;
  categoryTotals: Record<BehaviorCategory, number>;
  timeWindowTotals: Record<TimeWindow, number>;
  topDomainsPerWindow: Record<TimeWindow, DomainStat[]>;
  topDomainsOverall: DomainStat[];
  daySelfNightSelfSplit: {
    daySelfDurationMs: number;
    nightSelfDurationMs: number;
    ratioDayToNight: number;
  };
  shadowSchedule: ShadowScheduleData;
  honestVsLinkedIn: HonestVsLinkedInData;
  schemaVersion: 1;
}

export interface QuickStats {
  currentTimeWindow: TimeWindow;
  categorySplit: Record<BehaviorCategory, number>;
  topDomains: DomainStat[];
  totalVisits: number;
  totalDurationMs: number;
  scopeStartDate: string;
  scopeEndDate: string;
}
