import Dexie, { type Table } from 'dexie';
import type { Visit, DomainOverride, WeeklyReportRow, Setting } from 'nightowl-shared-types';

export class NightOwlDB extends Dexie {
  visits!: Table<Visit, number>;
  domainOverrides!: Table<DomainOverride, string>;
  weeklyReports!: Table<WeeklyReportRow, string>;
  settings!: Table<Setting, string>;

  constructor(name = 'nightowl') {
    super(name);

    this.version(1).stores({
      visits: '++id, timestamp, domain, [domain+timestamp], timeWindow, category',
      domainOverrides: 'domain, updatedAt',
      weeklyReports: 'weekStartDate, generatedAt',
      settings: 'key',
    });
  }
}

export const db = new NightOwlDB();
