/**
 * The four time-of-day buckets (PRD F-03).
 * All times are in the user's *local* timezone at display time.
 *
 * Bucket boundaries (inclusive-exclusive):
 *   MORNING    06:00 - 12:00
 *   AFTERNOON  12:00 - 18:00
 *   EVENING    18:00 - 24:00
 *   NIGHT      00:00 - 06:00
 */
export const TimeWindow = {
  MORNING: 'MORNING',
  AFTERNOON: 'AFTERNOON',
  EVENING: 'EVENING',
  NIGHT: 'NIGHT',
} as const;
export type TimeWindow = (typeof TimeWindow)[keyof typeof TimeWindow];

export const TIME_WINDOWS_IN_ORDER: readonly TimeWindow[] = [
  'MORNING',
  'AFTERNOON',
  'EVENING',
  'NIGHT',
] as const;

export const DAY_SELF_WINDOWS: readonly TimeWindow[] = ['MORNING', 'AFTERNOON'] as const;
export const NIGHT_SELF_WINDOWS: readonly TimeWindow[] = ['EVENING', 'NIGHT'] as const;

export const DAY_SELF_HOURS: readonly number[] = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17] as const;
export const NIGHT_SELF_HOURS: readonly number[] = [18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5] as const;

/**
 * The three heuristic behavior classifications (PRD F-04).
 */
export const BehaviorCategory = {
  PRODUCTIVE: 'PRODUCTIVE',
  EXPLORATORY: 'EXPLORATORY',
  ESCAPIST: 'ESCAPIST',
} as const;
export type BehaviorCategory = (typeof BehaviorCategory)[keyof typeof BehaviorCategory];

export const CATEGORIES_IN_ORDER: readonly BehaviorCategory[] = [
  'PRODUCTIVE',
  'EXPLORATORY',
  'ESCAPIST',
] as const;

export type IsoDayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const HonestLinkedInMode = {
  HONEST: 'HONEST',
  LINKEDIN: 'LINKEDIN',
} as const;
export type HonestLinkedInMode = (typeof HonestLinkedInMode)[keyof typeof HonestLinkedInMode];

export type HostingMode = 'extension' | 'vercel';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';
