import type { Visit, DomainOverride, WeeklyReportRow, Setting } from './domain';

export interface NightOwlExport {
  format: 'nightowl-export';
  formatVersion: 1;
  extensionVersion: string;
  exportedAt: number;
  browser: 'chrome' | 'firefox' | 'unknown';
  timezone: string;
  counts: {
    visits: number;
    domainOverrides: number;
    weeklyReports: number;
    settings: number;
  };
  data: {
    visits: Visit[];
    domainOverrides: DomainOverride[];
    weeklyReports: WeeklyReportRow[];
    settings: Setting[];
  };
}
