import { db } from 'nightowl-shared-db';
import type { NightOwlExport, ExportAllDataResponse } from 'nightowl-shared-types';

export async function handleExportAllData(): Promise<ExportAllDataResponse> {
  const [visits, domainOverrides, weeklyReports, settings] = await Promise.all([
    db.visits.toArray(),
    db.domainOverrides.toArray(),
    db.weeklyReports.toArray(),
    db.settings.toArray(),
  ]);
  const exportObj: NightOwlExport = {
    format: 'nightowl-export',
    formatVersion: 1,
    extensionVersion: chrome.runtime.getManifest().version,
    exportedAt: Date.now(),
    browser: navigator.userAgent.includes('Firefox') ? 'firefox' : 'chrome',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    counts: {
      visits: visits.length,
      domainOverrides: domainOverrides.length,
      weeklyReports: weeklyReports.length,
      settings: settings.length,
    },
    data: { visits, domainOverrides, weeklyReports, settings },
  };
  return { export: exportObj };
}