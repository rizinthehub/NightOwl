import { db } from 'nightowl-shared-db';

export async function handleExportAllData(): Promise<{ export: Record<string, unknown> }> {
  const [visits, domainOverrides, weeklyReports, settings] = await Promise.all([
    db.visits.toArray(),
    db.domainOverrides.toArray(),
    db.weeklyReports.toArray(),
    db.settings.toArray(),
  ]);

  const exportObj = {
    format: 'nightowl-export' as const,
    formatVersion: 1,
    extensionVersion: chrome.runtime.getManifest().version,
    exportedAt: Date.now(),
    browser: (navigator.userAgent.includes('Firefox') ? 'firefox' : 'chrome') as const,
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