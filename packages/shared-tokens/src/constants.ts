// NightOwl Numeric Constants (Data Doc §10)

export const RETENTION_DAYS = 90;
export const QUOTA_WARN_THRESHOLD = 0.80;
export const MAX_DWELL_MS = 4 * 60 * 60 * 1000;
export const MIN_DWELL_MS = 3000;
export const MIN_INTER_VISIT_MS = 2000;
export const DEFAULT_INITIAL_DURATION_MS = 0;

export const ALARM_DWELL_TICK_MINUTES = 1;
export const ALARM_DAILY_MAINTENANCE_MINUTES = 24 * 60;

export const TOP_DOMAINS_OVERALL_LIMIT = 10;
export const TOP_DOMAINS_PER_WINDOW_LIMIT = 5;
export const TOP_DOMAINS_PER_CELL_LIMIT = 3;
export const TOP_DOMAINS_POPUP_LIMIT = 3;
export const DOMINANT_CATEGORY_THRESHOLD = 0.60;
export const DOMAIN_LIST_PAGE_SIZE = 25;

export const HEATMAP_HOURS_PER_MATRIX = 12;
export const HEATMAP_DAYS = 7;
export const HEATMAP_CELL_COUNT = 84;
export const HEATMAP_CELL_WIDTH = 54;
export const HEATMAP_CELL_HEIGHT = 20;
export const HEATMAP_CELL_GAP = 2;
export const HEATMAP_VIEWBOX_WIDTH = 480;
export const HEATMAP_VIEWBOX_HEIGHT = 360;
export const HEATMAP_CELL_ANIM_STAGGER_MS = 56;
export const HEATMAP_CELL_ANIM_DURATION_MS = 500;

export const PERF_EXT_HANDLER_BUDGET_MS = 5;
export const PERF_POPUP_QUICK_STATS_BUDGET_MS = 400;
export const PERF_DASHBOARD_TTI_BUDGET_MS = 2000;
export const PERF_HEATMAP_RENDER_BUDGET_MS = 500;
export const PERF_TOGGLE_TRANSITION_BUDGET_MS = 100;

export const POPUP_WIDTH_PX = 400;
export const POPUP_HEIGHT_PX = 560;
export const TOAST_DURATION_MS = 3000;
export const TOAST_ERROR_DURATION_MS = 5000;
export const CATEGORY_OVERRIDE_MODAL_WIDTH_PX = 480;
export const DELETE_CONFIRM_MODAL_WIDTH_PX = 560;

export const MORNING_HOUR_START = 6;
export const MORNING_HOUR_END = 12;
export const AFTERNOON_HOUR_START = 12;
export const AFTERNOON_HOUR_END = 18;
export const EVENING_HOUR_START = 18;
export const EVENING_HOUR_END = 24;
export const NIGHT_HOUR_START = 0;
export const NIGHT_HOUR_END = 6;
