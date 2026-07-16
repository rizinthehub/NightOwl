import type { TimeWindow } from 'nightowl-shared-types';

export function bucketTimestamp(
  utcMs: number,
  timeZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): TimeWindow {
  const hour = parseInt(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      hour: '2-digit',
    }).format(new Date(utcMs)),
    10,
  );

  if (hour >= 6 && hour < 12) return 'MORNING';
  if (hour >= 12 && hour < 18) return 'AFTERNOON';
  if (hour >= 18 && hour < 24) return 'EVENING';
  return 'NIGHT';
}

export function getIsoWeekStart(
  utcMs: number,
  timeZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): string {
  const local = new Date(new Date(utcMs).toLocaleString('en-US', { timeZone }));
  const day = local.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(local);
  monday.setDate(local.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  return monday.toISOString().slice(0, 10);
}

export function getIsoDayOfWeek(
  utcMs: number,
  timeZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  const local = new Date(new Date(utcMs).toLocaleString('en-US', { timeZone }));
  const jsDay = local.getDay();
  return ((jsDay + 6) % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

export function getHourOfDay(
  utcMs: number,
  timeZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): number {
  return parseInt(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      hour: '2-digit',
    }).format(new Date(utcMs)),
    10,
  );
}
