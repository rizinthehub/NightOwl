const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getISOWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return formatDate(d);
}

export function getWeekEnd(mondayStr: string): string {
  const d = new Date(mondayStr + 'T00:00:00');
  d.setDate(d.getDate() + 6);
  return formatDate(d);
}

export function formatWeekRange(mondayStr: string): string {
  const monday = new Date(mondayStr + 'T00:00:00');
  const sunday = new Date(mondayStr + 'T00:00:00');
  sunday.setDate(sunday.getDate() + 6);

  const mStart = MONTHS_SHORT[monday.getMonth()];
  const dStart = monday.getDate();
  const mEnd = MONTHS_SHORT[sunday.getMonth()];
  const dEnd = sunday.getDate();

  if (mStart === mEnd) {
    return `${mStart} ${dStart} – ${dEnd}`;
  }
  return `${mStart} ${dStart} – ${mEnd} ${dEnd}`;
}

export function getCurrentWeekStart(): string {
  return getISOWeekStart(new Date());
}

export interface WeekOption {
  id: string;
  label: string;
  isCurrent: boolean;
}

export function getAvailableWeeks(): WeekOption[] {
  const currentMonday = getCurrentWeekStart();
  const weeks: WeekOption[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(currentMonday + 'T00:00:00');
    d.setDate(d.getDate() - i * 7);
    const id = formatDate(d);
    weeks.push({ id, label: formatWeekRange(id), isCurrent: i === 0 });
  }
  return weeks;
}

export function weekToMsRange(weekStart: string): { startMs: number; endMs: number } {
  const startDate = new Date(weekStart + 'T00:00:00');
  const endDate = new Date(weekStart + 'T00:00:00');
  endDate.setDate(endDate.getDate() + 7);
  return { startMs: startDate.getTime(), endMs: endDate.getTime() };
}