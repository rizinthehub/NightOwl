import type { BehaviorCategory, TimeWindow } from 'nightowl-shared-types';

export const CATEGORY_COLORS: Record<BehaviorCategory, string> = {
  PRODUCTIVE: '#4ade80',
  EXPLORATORY: '#60a5fa',
  ESCAPIST: '#f472b6',
};

export const CATEGORY_COLORS_DIM: Record<BehaviorCategory, string> = {
  PRODUCTIVE: 'rgba(74, 222, 128, 0.25)',
  EXPLORATORY: 'rgba(96, 165, 250, 0.25)',
  ESCAPIST: 'rgba(244, 114, 182, 0.25)',
};

export const HEAT_SCALE = [
  '#1a1a2e',
  '#2a2a4a',
  '#3b3b6b',
  '#5252a0',
  '#818cf8',
];

export const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export const DAY_LABELS_FULL = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];