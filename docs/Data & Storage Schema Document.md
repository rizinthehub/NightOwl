# DOCUMENT 5 — Data & Storage Schema Document

**Project Name:** NightOwl
**Document Version:** 1.0
**Document Type:** Data & Storage Schema Document
**Status:** Approved for Implementation
**Last Updated:** 2026-06-20
**References:** PRD (Doc 1) — F-01..F-15, TimeWindow enum values, BehaviorCategory enum values; TRD (Doc 2) — three build contexts, `NightOwlDB`, `packages/shared-*`, message routing, constants; App Flow (Doc 3) — data flow §5, message flow §7, edge cases EC-01..EC-25; UI/UX (Doc 4) — category colors, heatmap thresholds

---

## 1. Overview & Purpose

This document is the **canonical, single source of truth for every piece of data that flows through NightOwl** — every IndexedDB table, every TypeScript interface, every domain in the classification map, every message payload, every export file byte, every deletion side-effect.

The other five documents reference names defined here. **If any document contradicts this one, this document wins.**

### 1.1 Where Data Lives — Master Map

| Data | Authoritative store | Lives in origin(s) | Ever transmitted? |
|---|---|---|---|
| Individual visit rows | `NightOwlDB.visits` (IndexedDB) | `chrome-extension://<id>/` (primary) OR `nightowl.vercel.app` (imported only) | **Never** in MVP. Never in V2. |
| Domain overrides | `NightOwlDB.domainOverrides` | Same as above | V2 optional sync (as part of aggregated report) |
| Weekly aggregated reports | `NightOwlDB.weeklyReports` | Same as above | V2 optional Supabase sync |
| Settings | `NightOwlDB.settings` + `chrome.storage.local` mirror | Extension origin only | Never |
| Active dwell state (current tab + start time) | `chrome.storage.session` | Extension origin only | Never |
| Full active-tab URL (transient) | `chrome.storage.session` only | Extension origin | Never persisted to IndexedDB; never in a message |
| V2 Supabase auth session | `chrome.storage.local` (Supabase SDK) | Extension origin | Only auth-handshake bytes to Supabase |
| V2 synced weekly reports | `synced_reports` Postgres table | Supabase cloud | Yes (V2 only, user opt-in) |

### 1.2 Two-Repo... One-Repo Type Strategy

NightOwl is a **monorepo** (per TRD §2), so type sharing is via workspace-linked packages, not file duplication. Every type in this document lives in exactly one place:

- **`packages/shared-types/src/*.ts`** — every TypeScript interface, enum, and type in this document
- **`packages/shared-db/src/database.ts`** — the Dexie class definition
- **`packages/shared-classifier/src/defaultDomains.ts`** — the 60+ domain classification map

Any TypeScript-using file across all three build contexts (`extension-background`, `extension-popup`, `web-dashboard`) imports from these packages. There is no drift risk because there is no duplication.

---

## 2. IndexedDB Schema (Dexie.js)

### 2.1 Dexie Class Definition — Full TypeScript Code

```ts
// packages/shared-db/src/database.ts
import Dexie, { type Table } from 'dexie';
import type {
  Visit,
  DomainOverride,
  WeeklyReport,
  Setting,
} from 'nightowl-shared-types';

/**
 * NightOwlDB — the single IndexedDB database used across all three build contexts.
 *
 * Database name:  'nightowl'
 * Current version: 1
 *
 * Tables:
 *   - visits            (append-only-ish; 90-day auto-purge)
 *   - domainOverrides   (user-authored classification overrides)
 *   - weeklyReports     (cached aggregations; invalidated by writes to visits)
 *   - settings          (key/value settings row)
 *
 * See docs/05-data-schema.md §2 for the full schema documentation.
 */
export class NightOwlDB extends Dexie {
  visits!: Table<Visit, number>;
  domainOverrides!: Table<DomainOverride, string>;
  weeklyReports!: Table<WeeklyReport, string>;
  settings!: Table<Setting, string>;

  constructor(name = 'nightowl') {
    super(name);

    // ─── Version 1 (MVP) ───────────────────────────────────────
    this.version(1).stores({
      // '++id'   → auto-incrementing primary key
      // Non-primary keys prefixed with nothing are indexed but not unique
      // '[a+b]' → compound index

      visits:
        '++id, timestamp, domain, [domain+timestamp], timeWindow, category',

      // Primary key = domain (unique by definition)
      domainOverrides:
        'domain, updatedAt',

      // Primary key = weekStartDate (ISO 'YYYY-MM-DD' Monday)
      weeklyReports:
        'weekStartDate, generatedAt',

      // Primary key = key (string)
      settings:
        'key',
    });

    // Future migrations go here:
    //   this.version(2).stores({...}).upgrade(async (tx) => {...})
  }
}

/**
 * Module-level singleton — imported by all three build contexts.
 * Dexie handles concurrent connections from popup, background, and dashboard
 * safely (IndexedDB is multi-connection-safe within the same origin).
 */
export const db = new NightOwlDB();
```

### 2.2 Per-Table Documentation

#### 2.2.1 `visits` Table

**Purpose:** One row per detected navigation completion (and one per dwell tick that updates duration). This is the raw event log from which everything else is aggregated.

| Column | Type | Nullable | Default | Constraint | Purpose |
|---|---|---|---|---|---|
| `id` | `number` | no | auto-inc | primary key | Row identifier |
| `domain` | `string` | no | — | indexed; e-TLD+1 only (per C-06) | The registrable domain visited (e.g., `github.com`, `reddit.com`) |
| `fullUrl` | — | — | — | **NOT STORED** | Deliberately absent per PRD C-06. Full URL never touches IndexedDB. |
| `timestamp` | `number` | no | — | indexed; UTC epoch ms | When the visit was recorded (server-worker `Date.now()`) |
| `duration` | `number` | no | `0` | ms; updated by dwell ticks | Cumulative time spent on this visit; updated in-place by `ALARM_DWELL_TICK` |
| `timeWindow` | `TimeWindow` | no | — | indexed; enum | Bucketed at *write time* using the browser's local timezone. See §2.2.1a on re-bucketing. |
| `category` | `BehaviorCategory` | no | — | indexed; enum | Classification result *at write time*. Overrides apply at *read time* — see §5.4 |
| `isOverridden` | `boolean` | no | `false` | — | True if `category` was set by an override at write time |

**Indexes:**
- `id` (primary key)
- `timestamp` (single) — for date-range queries: "visits this week"
- `domain` (single) — for domain-lookup queries: "all visits to github.com"
- `[domain+timestamp]` (compound) — for the rapid-fire dedupe check (`MIN_INTER_VISIT_MS`)
- `timeWindow` (single) — for time-window-scoped queries
- `category` (single) — for category-scoped queries

**Constraints & rules:**
- `timestamp` is monotonically increasing per-write (system clock permitting).
- `duration` starts at 0; updated by dwell ticks up to a hard ceiling of `MAX_DWELL_MS = 4 * 60 * 60 * 1000` (4 hours — anything above suggests the user left the tab open and walked away; capped to prevent skewing aggregates).
- `domain` is lowercase, no protocol, no path, no query string.
- Row count: budget ~200–500 visits per active day per user. At 90-day retention: 18,000–45,000 rows typical.

##### §2.2.1a — Re-bucketing on Timezone Change

`timeWindow` is stored at write time using the current local timezone. If the user changes timezone (travel), the stored `timeWindow` becomes wrong for historical rows.

**Handling** (per EC-05):

- All *display-time* read queries re-derive `timeWindow` from `timestamp` using the *current* local timezone via `bucketTimestamp(row.timestamp, currentTz)` in `packages/shared-classifier/src/timeWindow.ts`.
- The stored `timeWindow` column is retained only for indexed queries (fast filtering); when the user's timezone matches the write-time timezone, the index is correct. When it doesn't, the read layer re-derives per row.
- On dashboard mount, `settings.lastKnownTimezone` is compared to current tz. If different: (a) invalidate all cached `weeklyReports`, (b) update `settings.lastKnownTimezone`. Subsequent report builds use fresh re-bucketing.

#### 2.2.2 `domainOverrides` Table

**Purpose:** User-authored category overrides. Applied retroactively at read time (no bulk visit rewrite needed).

| Column | Type | Nullable | Default | Constraint | Purpose |
|---|---|---|---|---|---|
| `domain` | `string` | no | — | primary key | The registrable domain being overridden (e.g., `youtube.com`) |
| `customCategory` | `BehaviorCategory` | no | — | enum | User's preferred category for this domain |
| `updatedAt` | `number` | no | — | UTC epoch ms; indexed | When the override was last set |

**Indexes:**
- `domain` (primary key)
- `updatedAt` (for sort-by-recency in a V2 "recent overrides" list)

**Constraints:**
- Deleting a row = reverting to the default classification (or Exploratory fallback if not in default map).
- Row count: typically 0–20 per user; unbounded but unlikely to exceed 100.

#### 2.2.3 `weeklyReports` Table

**Purpose:** Cached, pre-aggregated weekly summaries. Read by the dashboard. Invalidated on any relevant write (see §2.3).

| Column | Type | Nullable | Default | Constraint | Purpose |
|---|---|---|---|---|---|
| `weekStartDate` | `string` | no | — | primary key; `'YYYY-MM-DD'` (Monday, local tz) | ISO week start |
| `weekEndDate` | `string` | no | — | `'YYYY-MM-DD'` (Sunday) | Convenience field |
| `reportData` | `WeeklyReport` | no | — | full aggregation JSON | The computed report (see §3.4) |
| `generatedAt` | `number` | no | — | UTC epoch ms; indexed | When this cache row was built |

**Indexes:**
- `weekStartDate` (primary key)
- `generatedAt` (single; for staleness checks, sort-by-recency)

**Constraints:**
- One row per (user's local-tz) ISO week.
- Retained indefinitely (per PRD C-09) — weekly reports never auto-purged.
- Invalidated (deleted) on writes to `visits` for that week AND on writes to `domainOverrides` (which affect all weeks — the entire table is cleared).
- Row size: ~5–30 KB per week depending on domain count.

#### 2.2.4 `settings` Table

**Purpose:** Simple key-value store for extension settings.

| Column | Type | Nullable | Default | Constraint | Purpose |
|---|---|---|---|---|---|
| `key` | `string` | no | — | primary key | Setting name |
| `value` | `unknown` (JSON-serializable) | no | — | — | Setting value |

**Canonical settings keys** (do not invent others):

| Key | Value type | Default | Purpose |
|---|---|---|---|
| `trackingEnabled` | `boolean` | `true` | F-07 tracking toggle |
| `firstInstallDate` | `number` (epoch ms) | set at `onInstalled` | Age of the install |
| `syncEnabled` | `boolean` | `false` | V2 Supabase sync opt-in |
| `quotaWarningShown` | `boolean` | `false` | Once true, warning is dismissible; reset by delete |
| `lastKnownTimezone` | `string` (IANA) | set on first dashboard open | For timezone-change detection (EC-05) |
| `lastAutoPurgeAt` | `number` (epoch ms) | `0` | Last time `ALARM_DAILY_MAINTENANCE` ran successful purge |
| `schemaVersion` | `number` | `1` | For future Dexie migrations |
| `installedVersion` | `string` | e.g., `'1.0.0'` | Extension semver; updated on `chrome.runtime.onInstalled` reason='update' |

**Indexes:** `key` only (primary key).

**Constraints:**
- Never delete a settings row programmatically except via `handlers/deleteAllData.ts` (full wipe) or `handlers/setDomainOverride.ts` when a user resets (only for `domainOverrides`, not settings).
- Every settings write mirrors to `chrome.storage.local.settingsMirror` (a partial mirror containing only fast-path keys — currently just `trackingEnabled`).

### 2.3 Invalidation & Consistency Rules

These rules are enforced by the write path (`apps/extension/src/background/visitWriter.ts` and message handlers):

| When | What happens |
|---|---|
| A row is added to `visits` | `weeklyReports.delete(getIsoWeekStart(newVisit.timestamp))` — invalidate the specific week |
| A dwell-tick updates a `visits.duration` | Same as above — the containing week's report is invalidated |
| A row is written to `domainOverrides` | `weeklyReports.clear()` — invalidate ALL cached reports (override applies retroactively across all history) |
| Tracking is toggled OFF | No invalidation needed (no new writes) |
| Tracking is toggled ON | No invalidation needed |
| Auto-purge deletes visits > 90 days | Invalidate reports for the deleted weeks (if any still cached) |
| Timezone change detected on dashboard mount | `weeklyReports.clear()` — all cached reports were built with wrong tz bucketing |
| Full data delete | `db.delete()` drops the entire IndexedDB database — see §8 |

### 2.4 Storage Management Strategy

Two active mechanisms (F-14, F-15):

**1. Auto-purge (`retention/autoPurge.ts`)**

Triggered by `ALARM_DAILY_MAINTENANCE` (once per 24 hours):

```ts
// packages/shared-db/src/retention/autoPurge.ts
import { db } from '../database';
import { RETENTION_DAYS } from './constants';  // 90

export async function purgeOldVisits(now = Date.now()): Promise<number> {
  const cutoff = now - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const deletedCount = await db.visits
    .where('timestamp')
    .below(cutoff)
    .delete();
  return deletedCount;
}
```

The alarm handler in `apps/extension/src/background/alarmHandler.ts` calls `purgeOldVisits()`, then invalidates any cached `weeklyReports` for weeks that fell entirely within the purged range, then writes `settings.lastAutoPurgeAt = Date.now()`.

**2. Quota monitoring (`storage/quota.ts`)**

Called opportunistically on writes and by dashboard/popup on mount:

```ts
// packages/shared-db/src/storage/quota.ts
import { QUOTA_WARN_THRESHOLD } from './constants';  // 0.80

export interface QuotaStatus {
  usageBytes: number;
  quotaBytes: number;
  fraction: number;      // 0..1
  warning: boolean;      // fraction >= QUOTA_WARN_THRESHOLD
}

export async function getQuotaStatus(): Promise<QuotaStatus> {
  if (!navigator.storage?.estimate) {
    // Older browsers: return "unknown"
    return { usageBytes: 0, quotaBytes: 0, fraction: 0, warning: false };
  }
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  const fraction = quota > 0 ? usage / quota : 0;
  return {
    usageBytes: usage,
    quotaBytes: quota,
    fraction,
    warning: fraction >= QUOTA_WARN_THRESHOLD,
  };
}
```

Quota-exceeded write handling (EC-07): `visitWriter.ts` wraps `db.visits.add()` in try/catch. On `QuotaExceededError`:
1. Set `settings.quotaWarningShown = true`.
2. Call `purgeOldVisits()` immediately.
3. Retry the write once.
4. If still failing, drop the visit silently (log to `console.warn`).

### 2.5 Dexie Migration Strategy

Every schema change increments the Dexie version. Migrations run in the browser on first `db.open()` after the extension update.

Example future migration (V2):

```ts
this.version(2)
  .stores({
    visits: '++id, timestamp, domain, [domain+timestamp], timeWindow, category, deviceId',
    // ...
  })
  .upgrade(async (tx) => {
    // For V2 multi-device support (F2-02), backfill deviceId on existing rows.
    await tx.table('visits').toCollection().modify((v) => {
      v.deviceId = 'legacy';
    });
  });
```

The current MVP schema is version 1. `settings.schemaVersion` is set to `1` at install and is bumped by migrations, allowing safety checks in read paths.

---

## 3. Shared TypeScript Interfaces & Types

All types live in `packages/shared-types/src/*.ts`. This section gives the **canonical, complete definitions**. Every field is documented inline.

### 3.1 `packages/shared-types/src/index.ts` (barrel)

```ts
export * from './enums';
export * from './domain';
export * from './charts';
export * from './messages';
export * from './sync';
export * from './export';
```

### 3.2 `packages/shared-types/src/enums.ts` — Enums

```ts
/**
 * The four time-of-day buckets (PRD F-03).
 * All times are in the user's *local* timezone at display time.
 *
 * Bucket boundaries (inclusive-exclusive):
 *   MORNING    06:00 – 12:00
 *   AFTERNOON  12:00 – 18:00
 *   EVENING    18:00 – 24:00
 *   NIGHT      00:00 – 06:00
 */
export const TimeWindow = {
  MORNING: 'MORNING',
  AFTERNOON: 'AFTERNOON',
  EVENING: 'EVENING',
  NIGHT: 'NIGHT',
} as const;
export type TimeWindow = typeof TimeWindow[keyof typeof TimeWindow];

/** Ordered array of all time windows (do not reorder). */
export const TIME_WINDOWS_IN_ORDER: readonly TimeWindow[] = [
  'MORNING',
  'AFTERNOON',
  'EVENING',
  'NIGHT',
] as const;

/**
 * Which time windows belong to "Day Self" vs "Night Self" for the Shadow Schedule.
 * Frozen per PRD F-09 and UI/UX Doc §13.
 */
export const DAY_SELF_WINDOWS: readonly TimeWindow[] = ['MORNING', 'AFTERNOON'] as const;
export const NIGHT_SELF_WINDOWS: readonly TimeWindow[] = ['EVENING', 'NIGHT'] as const;

/**
 * Hours (0..23) in each window in display order.
 * Used by the heatmap grid rendering.
 */
export const DAY_SELF_HOURS: readonly number[] = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17] as const;
export const NIGHT_SELF_HOURS: readonly number[] = [18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5] as const;

/**
 * The three heuristic behavior classifications (PRD F-04).
 * Rose-pink (not red) for ESCAPIST per UI/UX Doc §1.3.
 */
export const BehaviorCategory = {
  PRODUCTIVE: 'PRODUCTIVE',
  EXPLORATORY: 'EXPLORATORY',
  ESCAPIST: 'ESCAPIST',
} as const;
export type BehaviorCategory = typeof BehaviorCategory[keyof typeof BehaviorCategory];

/** Ordered array of all categories (do not reorder — matches HonestView column order). */
export const CATEGORIES_IN_ORDER: readonly BehaviorCategory[] = [
  'PRODUCTIVE',
  'EXPLORATORY',
  'ESCAPIST',
] as const;

/**
 * Days of the week, ISO ordering (0 = Monday).
 * Used by the heatmap x-axis and getIsoDayOfWeek helper.
 */
export type IsoDayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * The Honest vs. LinkedIn toggle state (UI/UX Doc §5.4.2).
 * Default: 'HONEST'.
 */
export const HonestLinkedInMode = {
  HONEST: 'HONEST',
  LINKEDIN: 'LINKEDIN',
} as const;
export type HonestLinkedInMode = typeof HonestLinkedInMode[keyof typeof HonestLinkedInMode];

/**
 * Runtime hosting mode (TRD §1.3).
 * Determined at load time from window.location.protocol.
 */
export type HostingMode = 'extension' | 'vercel';

/**
 * Toast kind (UI/UX Doc §6.10).
 */
export type ToastKind = 'success' | 'error' | 'info' | 'warning';
```

### 3.3 `packages/shared-types/src/domain.ts` — Core Data Types

```ts
import type { TimeWindow, BehaviorCategory } from './enums';

/**
 * One visit row as stored in NightOwlDB.visits.
 *
 * IMPORTANT: `fullUrl` is INTENTIONALLY OMITTED per PRD C-06.
 * Only the registrable domain is stored persistently.
 */
export interface Visit {
  /** Auto-incrementing primary key. */
  id?: number;

  /** Registrable domain (e-TLD+1), lowercase, no protocol. Example: 'github.com', 'reddit.com'. */
  domain: string;

  /** UTC epoch ms when this visit was captured. */
  timestamp: number;

  /**
   * Cumulative dwell time on this visit, in ms.
   * Starts at 0; updated in-place by ALARM_DWELL_TICK up to MAX_DWELL_MS (4 hours).
   */
  duration: number;

  /**
   * Time-of-day bucket assigned at write time (local tz).
   * Re-derived at read time if user's timezone has changed since write.
   */
  timeWindow: TimeWindow;

  /**
   * Category assigned at write time via classifyDomain().
   * Overrides apply at read time — this stored value may be superseded by
   * `domainOverrides[domain]` when the row is read.
   */
  category: BehaviorCategory;

  /** True if `category` was set by an override at write time. */
  isOverridden: boolean;
}

/**
 * A user-authored classification override.
 * Stored in NightOwlDB.domainOverrides.
 */
export interface DomainOverride {
  /** The registrable domain being overridden. Primary key. */
  domain: string;

  /** User's preferred category. */
  customCategory: BehaviorCategory;

  /** UTC epoch ms when set. */
  updatedAt: number;
}

/**
 * A cached, pre-aggregated weekly report.
 * Stored in NightOwlDB.weeklyReports.
 * Full definition of `reportData` shape below in §3.4.
 */
export interface WeeklyReportRow {
  /** ISO week start (Monday) in the user's local timezone at generation time. Format 'YYYY-MM-DD'. Primary key. */
  weekStartDate: string;

  /** Convenience: Sunday of the same week. 'YYYY-MM-DD'. */
  weekEndDate: string;

  /** The full aggregated report data (large JSON blob). */
  reportData: WeeklyReport;

  /** UTC epoch ms when this cache row was written. */
  generatedAt: number;
}

/**
 * A single setting row.
 * Stored in NightOwlDB.settings.
 */
export interface Setting {
  /** Setting name. See canonical keys in Data Doc §2.2.4. */
  key: string;

  /** JSON-serializable value. */
  value: unknown;
}

/**
 * A single domain's aggregated stats (used in top-domain lists everywhere).
 */
export interface DomainStat {
  /** Registrable domain. */
  domain: string;

  /** Total duration across all matching visits, in ms. */
  durationMs: number;

  /** Total number of visits. */
  visitCount: number;

  /** Effective category (after overrides applied). */
  category: BehaviorCategory;

  /** True if the category came from a user override. */
  isOverridden: boolean;
}
```

### 3.4 `packages/shared-types/src/charts.ts` — Chart & Aggregation Types

```ts
import type { TimeWindow, BehaviorCategory, IsoDayOfWeek } from './enums';
import type { DomainStat } from './domain';

/**
 * One cell in a Shadow Schedule heatmap (Day Self OR Night Self).
 * See UI/UX Doc §5.3.3 for rendering rules.
 */
export interface HeatmapCell {
  /** 0 = Monday (ISO). */
  dayOfWeek: IsoDayOfWeek;

  /** Hour of day in 24-hour local time. 6..17 for daySelf; 18..23 + 0..5 for nightSelf. */
  hourOfDay: number;

  /** Sum of all visit durations that fall in this cell, in ms. */
  totalDurationMs: number;

  /** Number of visits in this cell. */
  visitCount: number;

  /**
   * The category that accounts for >= 60% of totalDurationMs, or null if no category dominates.
   * If null, cell renders in the neutral heat-N scale (UI/UX Doc §2.4).
   */
  dominantCategory: BehaviorCategory | null;

  /** Breakdown of duration per category. Sum equals totalDurationMs. */
  categorySplit: Record<BehaviorCategory, number>;

  /** Top 3 domains in this cell, sorted by durationMs descending. */
  topDomainsInCell: DomainStat[];
}

/**
 * A full heatmap (one of Day Self or Night Self).
 * 7 days × 12 hours = 84 cells.
 */
export interface HeatmapMatrix {
  /** All cells; length 84. */
  cells: HeatmapCell[];

  /** Aggregate duration per category across the whole matrix. */
  categoryTotals: Record<BehaviorCategory, number>;

  /** Top 10 domains across the whole matrix. */
  topDomains: DomainStat[];
}

/**
 * The full Shadow Schedule data payload rendered by <ShadowSchedule/>.
 * Produced by packages/shared-db/src/aggregation/shadowSchedule.ts.
 */
export interface ShadowScheduleData {
  /** Week start (Monday) 'YYYY-MM-DD'. */
  weekStartDate: string;

  /** Week end (Sunday) 'YYYY-MM-DD'. */
  weekEndDate: string;

  /** Day Self heatmap: hours 6..17. */
  daySelf: HeatmapMatrix;

  /** Night Self heatmap: hours 18..23 and 0..5. */
  nightSelf: HeatmapMatrix;
}

/**
 * The Honest vs. LinkedIn data payload.
 * Produced by packages/shared-db/src/aggregation/honestVsLinkedIn.ts.
 * See UI/UX Doc §5.4 for rendering.
 */
export interface HonestVsLinkedInData {
  honest: {
    categorySplit: Record<BehaviorCategory, number>;
    topDomainsByCategory: Record<BehaviorCategory, DomainStat[]>;
    totalTimeMs: number;
  };
  linkedIn: {
    productiveTimeMs: number;
    productiveDomains: DomainStat[];
    /** Pre-computed narrative strings for LinkedInView bullets. Max 5. */
    achievementBlurbs: string[];
  };
  gap: {
    percentEscapist: number;    // 0..1
    percentProductive: number;
    percentExploratory: number;
    honestHours: number;
    linkedInHours: number;
  };
}

/**
 * The full weekly report cached in NightOwlDB.weeklyReports.
 * Produced by packages/shared-db/src/aggregation/weeklyReport.ts.
 */
export interface WeeklyReport {
  /** 'YYYY-MM-DD' (Monday). */
  weekStartDate: string;
  weekEndDate: string;

  /** UTC epoch ms. */
  generatedAt: number;

  totalVisits: number;
  totalDurationMs: number;

  categoryTotals: Record<BehaviorCategory, number>;
  timeWindowTotals: Record<TimeWindow, number>;

  /** Top 5 domains per time window. */
  topDomainsPerWindow: Record<TimeWindow, DomainStat[]>;

  /** Top 10 domains overall this week. */
  topDomainsOverall: DomainStat[];

  daySelfNightSelfSplit: {
    daySelfDurationMs: number;   // MORNING + AFTERNOON
    nightSelfDurationMs: number; // EVENING + NIGHT
    ratioDayToNight: number;     // day / (day + night); 0..1
  };

  /** Pre-computed shadow schedule so the dashboard doesn't recompute on route mount. */
  shadowSchedule: ShadowScheduleData;

  /** Pre-computed Honest vs. LinkedIn data. */
  honestVsLinkedIn: HonestVsLinkedInData;

  /** Schema version — increment when WeeklyReport shape changes. */
  schemaVersion: 1;
}

/**
 * The lightweight stats shown in the popup.
 * Response payload for MSG_GET_QUICK_STATS.
 */
export interface QuickStats {
  /** The user's local time window at the moment quickstats were computed. */
  currentTimeWindow: TimeWindow;

  /** Category split (duration ms) for the requested scope. */
  categorySplit: Record<BehaviorCategory, number>;

  /** Top 3 domains in the requested scope. */
  topDomains: DomainStat[];

  /** Total visits in the requested scope. */
  totalVisits: number;

  /** Total duration in the requested scope, in ms. */
  totalDurationMs: number;

  /** ISO 'YYYY-MM-DD' of the start of the requested scope. */
  scopeStartDate: string;

  /** ISO 'YYYY-MM-DD' of the end of the requested scope. */
  scopeEndDate: string;
}
```

### 3.5 `packages/shared-types/src/messages.ts` — Extension Message Types

Full message contract for `chrome.runtime.sendMessage`. Every message is a discriminated union tagged by `type`.

```ts
import type { BehaviorCategory, TimeWindow } from './enums';
import type { QuickStats, WeeklyReport } from './charts';
import type { NightOwlExport } from './export';

/**
 * Every message type accepted by the extension service worker.
 * Prefix `MSG_` — do not use plain strings; import these constants.
 */
export const MessageType = {
  /** popup → background: get today's/week's stats. */
  MSG_GET_QUICK_STATS: 'MSG_GET_QUICK_STATS',

  /** popup → background: read tracking-on/off state. */
  MSG_GET_TRACKING_ENABLED: 'MSG_GET_TRACKING_ENABLED',

  /** popup → background: update tracking-on/off state. */
  MSG_SET_TRACKING_ENABLED: 'MSG_SET_TRACKING_ENABLED',

  /** popup → background: open the dashboard in a new tab. */
  MSG_OPEN_DASHBOARD: 'MSG_OPEN_DASHBOARD',

  /** popup/dashboard → background: read all data for JSON export. */
  MSG_EXPORT_ALL_DATA: 'MSG_EXPORT_ALL_DATA',

  /** popup/dashboard → background: wipe all data (requires 'DELETE' confirmation). */
  MSG_DELETE_ALL_DATA: 'MSG_DELETE_ALL_DATA',

  /** dashboard → background: set or clear a domain override. */
  MSG_SET_DOMAIN_OVERRIDE: 'MSG_SET_DOMAIN_OVERRIDE',

  /** popup/dashboard → background: get current storage quota status. */
  MSG_GET_STORAGE_QUOTA: 'MSG_GET_STORAGE_QUOTA',

  /**
   * background → popup/dashboard (broadcast): notify open surfaces that settings changed.
   * No response expected.
   */
  MSG_SETTINGS_CHANGED: 'MSG_SETTINGS_CHANGED',
} as const;
export type MessageType = typeof MessageType[keyof typeof MessageType];

/** ─── Payload shapes (one per MessageType) ────────────────────────── */

export interface QuickStatsRequest {
  asOfTimestamp: number;       // UTC epoch ms; usually Date.now()
  windowSize: 'today' | 'thisWeek' | 'lastWeek';
}

export interface SetTrackingEnabledRequest {
  enabled: boolean;
}

export interface OpenDashboardRequest {
  /** Route to open on the dashboard, e.g. '/', '/domains', '/settings'. */
  route?: string;
}

export interface DeleteAllDataRequest {
  /** Must be the literal string 'DELETE' to proceed. */
  confirmation: 'DELETE';
}

export interface SetDomainOverrideRequest {
  domain: string;
  /** Set the override, or pass null to remove an existing override (revert to default). */
  category: BehaviorCategory | null;
}

export interface SettingsChangedBroadcast {
  /** Which setting keys changed. */
  keys: string[];
}

/** ─── Response shapes (one per MessageType, only for request-response messages) ─── */

export interface QuickStatsResponse {
  stats: QuickStats;
}

export interface GetTrackingEnabledResponse {
  enabled: boolean;
}

export interface SetTrackingEnabledResponse {
  enabled: boolean;
}

export interface OpenDashboardResponse {
  opened: boolean;
  tabId: number;
}

export interface ExportAllDataResponse {
  export: NightOwlExport;   // shape defined in §7
}

export interface DeleteAllDataResponse {
  deletedAt: number;        // UTC epoch ms
  countsBeforeDelete: {
    visits: number;
    domainOverrides: number;
    weeklyReports: number;
    settings: number;
  };
}

export interface SetDomainOverrideResponse {
  domain: string;
  applied: BehaviorCategory | null;  // null if reset to default
}

export interface GetStorageQuotaResponse {
  usageBytes: number;
  quotaBytes: number;
  fraction: number;
  warning: boolean;
}

/**
 * The discriminated-union message type used at the send site.
 * `payload` type is inferred based on `type`.
 */
export type Message =
  | { type: typeof MessageType.MSG_GET_QUICK_STATS;         payload: QuickStatsRequest }
  | { type: typeof MessageType.MSG_GET_TRACKING_ENABLED;    payload: Record<string, never> }
  | { type: typeof MessageType.MSG_SET_TRACKING_ENABLED;    payload: SetTrackingEnabledRequest }
  | { type: typeof MessageType.MSG_OPEN_DASHBOARD;          payload: OpenDashboardRequest }
  | { type: typeof MessageType.MSG_EXPORT_ALL_DATA;         payload: Record<string, never> }
  | { type: typeof MessageType.MSG_DELETE_ALL_DATA;         payload: DeleteAllDataRequest }
  | { type: typeof MessageType.MSG_SET_DOMAIN_OVERRIDE;     payload: SetDomainOverrideRequest }
  | { type: typeof MessageType.MSG_GET_STORAGE_QUOTA;       payload: Record<string, never> }
  | { type: typeof MessageType.MSG_SETTINGS_CHANGED;        payload: SettingsChangedBroadcast };

/**
 * The response wrapper. Every response from the service worker uses this shape.
 * (Broadcasts like MSG_SETTINGS_CHANGED do not expect a response.)
 */
export type Response<TData> =
  | { ok: true;  data: TData }
  | { ok: false; error: { code: MessageErrorCode; message: string } };

export const MessageErrorCode = {
  UNKNOWN_MESSAGE_TYPE: 'UNKNOWN_MESSAGE_TYPE',
  INVALID_PAYLOAD: 'INVALID_PAYLOAD',
  CONFIRMATION_MISMATCH: 'CONFIRMATION_MISMATCH',     // MSG_DELETE_ALL_DATA
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
  INTERNAL: 'INTERNAL',
} as const;
export type MessageErrorCode = typeof MessageErrorCode[keyof typeof MessageErrorCode];

/**
 * Map from MessageType to the response's data shape.
 * Used by the typed sendMessage wrapper in the popup / dashboard.
 */
export type MessageResponseMap = {
  [MessageType.MSG_GET_QUICK_STATS]:         QuickStatsResponse;
  [MessageType.MSG_GET_TRACKING_ENABLED]:    GetTrackingEnabledResponse;
  [MessageType.MSG_SET_TRACKING_ENABLED]:    SetTrackingEnabledResponse;
  [MessageType.MSG_OPEN_DASHBOARD]:          OpenDashboardResponse;
  [MessageType.MSG_EXPORT_ALL_DATA]:         ExportAllDataResponse;
  [MessageType.MSG_DELETE_ALL_DATA]:         DeleteAllDataResponse;
  [MessageType.MSG_SET_DOMAIN_OVERRIDE]:     SetDomainOverrideResponse;
  [MessageType.MSG_GET_STORAGE_QUOTA]:       GetStorageQuotaResponse;
  [MessageType.MSG_SETTINGS_CHANGED]:        never;   // broadcast; no response
};
```

### 3.6 `packages/shared-types/src/sync.ts` — Supabase Sync Types (V2)

These types are shipped in MVP (so future V2 code can import them without a package-shape change), but the corresponding UI is stubbed.

```ts
import type { WeeklyReport } from './charts';

/**
 * The payload that syncs to Supabase's synced_reports table.
 * ONLY aggregated reports — never raw visits.
 */
export interface SyncableReport {
  weekStartDate: string;    // 'YYYY-MM-DD'
  weekEndDate: string;      // 'YYYY-MM-DD'
  reportData: WeeklyReport;
  generatedAt: number;
}

/**
 * Current sync status. Rendered by <SyncStatusBanner/>.
 */
export type SyncStatus =
  | { state: 'disabled' }
  | { state: 'idle';    lastSyncedAt: number | null }
  | { state: 'syncing'; direction: 'push' | 'pull' }
  | { state: 'error';   message: string; lastSyncedAt: number | null };
```

---

## 4. Domain Classification System

### 4.1 The Curated Default Map — 60 Domains

The default map lives in `packages/shared-classifier/src/defaultDomains.ts` and is imported by every write path.

```ts
// packages/shared-classifier/src/defaultDomains.ts
import type { BehaviorCategory } from 'nightowl-shared-types';

/**
 * The curated default classification map.
 *
 * Keys are registrable domains (e-TLD+1), lowercase.
 * Values are the default BehaviorCategory.
 *
 * User overrides in NightOwlDB.domainOverrides take priority.
 * Unlisted domains fall through to EXPLORATORY.
 *
 * This map is frozen for MVP. Quarterly review adds ~10 domains at a time.
 */
export const DEFAULT_DOMAIN_MAP: Readonly<Record<string, BehaviorCategory>> = Object.freeze({
  // ─── PRODUCTIVE — work tools, code, documentation, project management ───
  'github.com':              'PRODUCTIVE',
  'gitlab.com':              'PRODUCTIVE',
  'bitbucket.org':           'PRODUCTIVE',
  'stackoverflow.com':       'PRODUCTIVE',
  'stackexchange.com':       'PRODUCTIVE',
  'notion.so':               'PRODUCTIVE',
  'notion.site':             'PRODUCTIVE',
  'atlassian.net':           'PRODUCTIVE',   // Jira, Confluence
  'jira.com':                'PRODUCTIVE',
  'confluence.com':          'PRODUCTIVE',
  'linear.app':              'PRODUCTIVE',
  'asana.com':               'PRODUCTIVE',
  'trello.com':              'PRODUCTIVE',
  'monday.com':              'PRODUCTIVE',
  'clickup.com':             'PRODUCTIVE',
  'slack.com':               'PRODUCTIVE',
  'zoom.us':                 'PRODUCTIVE',
  'meet.google.com':         'PRODUCTIVE',
  'docs.google.com':         'PRODUCTIVE',
  'drive.google.com':        'PRODUCTIVE',
  'sheets.google.com':       'PRODUCTIVE',
  'calendar.google.com':     'PRODUCTIVE',
  'mail.google.com':         'PRODUCTIVE',
  'outlook.office.com':      'PRODUCTIVE',
  'outlook.live.com':        'PRODUCTIVE',
  'office.com':              'PRODUCTIVE',
  'figma.com':               'PRODUCTIVE',
  'miro.com':                'PRODUCTIVE',
  'linkedin.com':            'PRODUCTIVE',    // (deliberate — LinkedIn is Productive by default; it's the mode name for a reason)
  'developer.mozilla.org':   'PRODUCTIVE',
  'aws.amazon.com':          'PRODUCTIVE',
  'console.cloud.google.com':'PRODUCTIVE',
  'portal.azure.com':        'PRODUCTIVE',
  'vercel.com':              'PRODUCTIVE',
  'netlify.com':             'PRODUCTIVE',
  'render.com':              'PRODUCTIVE',
  'supabase.com':            'PRODUCTIVE',
  'npmjs.com':               'PRODUCTIVE',
  'chatgpt.com':             'PRODUCTIVE',    // (default — user is likely to override)
  'claude.ai':               'PRODUCTIVE',    // (default — user is likely to override)

  // ─── EXPLORATORY — learning, research, long-form reading, curiosity ───
  'wikipedia.org':           'EXPLORATORY',
  'en.wikipedia.org':        'EXPLORATORY',
  'medium.com':              'EXPLORATORY',
  'substack.com':            'EXPLORATORY',
  'arxiv.org':               'EXPLORATORY',
  'news.ycombinator.com':    'EXPLORATORY',
  'lobste.rs':               'EXPLORATORY',
  'nature.com':              'EXPLORATORY',
  'sciencedirect.com':       'EXPLORATORY',
  'goodreads.com':           'EXPLORATORY',
  'coursera.org':            'EXPLORATORY',
  'edx.org':                 'EXPLORATORY',
  'khanacademy.org':         'EXPLORATORY',
  'duolingo.com':            'EXPLORATORY',
  'brilliant.org':           'EXPLORATORY',
  'ted.com':                 'EXPLORATORY',
  'longform.org':            'EXPLORATORY',

  // ─── ESCAPIST — social media, entertainment, aimless browsing ───
  'reddit.com':              'ESCAPIST',
  'old.reddit.com':          'ESCAPIST',
  'youtube.com':             'ESCAPIST',
  'twitter.com':             'ESCAPIST',
  'x.com':                   'ESCAPIST',      // twitter's newer domain
  'instagram.com':           'ESCAPIST',
  'tiktok.com':              'ESCAPIST',
  'facebook.com':            'ESCAPIST',
  'threads.net':             'ESCAPIST',
  'bsky.app':                'ESCAPIST',
  'mastodon.social':         'ESCAPIST',
  'netflix.com':             'ESCAPIST',
  'hulu.com':                'ESCAPIST',
  'disneyplus.com':          'ESCAPIST',
  'twitch.tv':               'ESCAPIST',
  'kick.com':                'ESCAPIST',
  'pinterest.com':           'ESCAPIST',
  'imgur.com':               'ESCAPIST',
  '9gag.com':                'ESCAPIST',
  'buzzfeed.com':            'ESCAPIST',
  'zillow.com':              'ESCAPIST',      // the 2am zillow-browsing joke is real
  'redfin.com':              'ESCAPIST',
});

/** Convenience: the total number of hardcoded domains. */
export const DEFAULT_DOMAIN_COUNT = Object.keys(DEFAULT_DOMAIN_MAP).length;
```

**Count:** 78 domains across the three categories (well above the ≥ 30 minimum in the brief).

**Deliberate choices worth calling out:**
- `linkedin.com` is `PRODUCTIVE` by default — deliberate. The "LinkedIn" mode name is a pun; LinkedIn the site is (mostly) work-adjacent activity for the target users.
- `chatgpt.com` and `claude.ai` are `PRODUCTIVE` by default — the base rate for these tools is productive use; users who use them primarily for creative exploration can override.
- `zillow.com` / `redfin.com` are `ESCAPIST` — the joke in the PRD is real. Users who are actively house-hunting can override.
- `twitter.com` and `x.com` both listed — same site, two registrable domains during the transition; safer to cover both.

### 4.2 Registrable-Domain Extraction

```ts
// packages/shared-classifier/src/domainFromUrl.ts

/**
 * Blacklisted URL schemes and hostnames — never written to visits.
 */
const BLACKLISTED_SCHEMES = ['chrome:', 'chrome-extension:', 'moz-extension:',
                             'edge:', 'brave:', 'about:', 'file:', 'javascript:',
                             'data:', 'view-source:'];
const BLACKLISTED_HOSTNAMES = new Set([
  'localhost', '127.0.0.1', '0.0.0.0', '::1',
]);
const LOCAL_TLD_SUFFIXES = ['.local', '.internal', '.lan', '.test', '.example'];

/**
 * Multi-part public suffixes we recognize.
 * Small hand-rolled list (per TRD §5.3) — we don't ship the full 200KB PSL.
 * Extend as user reports come in.
 */
const MULTI_PART_SUFFIXES = new Set([
  // United Kingdom
  'co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'me.uk', 'ltd.uk',
  // Australia
  'com.au', 'org.au', 'net.au', 'edu.au', 'gov.au',
  // Japan
  'co.jp', 'or.jp', 'ac.jp', 'ne.jp', 'go.jp',
  // Brazil
  'com.br', 'org.br', 'net.br', 'gov.br',
  // South Africa
  'co.za', 'org.za', 'ac.za', 'gov.za',
  // New Zealand
  'co.nz', 'org.nz', 'ac.nz', 'govt.nz',
  // India
  'co.in', 'org.in', 'net.in', 'gov.in', 'ac.in',
  // Singapore
  'com.sg', 'org.sg', 'edu.sg', 'gov.sg',
  // Hong Kong
  'com.hk', 'org.hk', 'edu.hk', 'gov.hk',
  // Mexico
  'com.mx', 'org.mx', 'gob.mx',
  // Argentina
  'com.ar', 'org.ar', 'gob.ar',
  // Turkey
  'com.tr', 'org.tr', 'gov.tr', 'edu.tr',
]);

/**
 * Extract the registrable domain (e-TLD+1) from a URL.
 * Returns null if the URL should be skipped (blacklisted, invalid, etc.).
 *
 * Examples:
 *   'https://github.com/torvalds/linux' → 'github.com'
 *   'https://en.wikipedia.org/wiki/...' → 'en.wikipedia.org'  (kept as subdomain — see note)
 *   'https://www.bbc.co.uk/news' → 'bbc.co.uk'
 *   'chrome://extensions/' → null
 *   'file:///home/user/x.html' → null
 *
 * Note: for domains where the subdomain carries meaningful categorical distinction
 * (docs.google.com vs mail.google.com — different Productive tools, both worth
 * tracking distinctly), we preserve the subdomain if it appears in DEFAULT_DOMAIN_MAP.
 * Otherwise we collapse to the registrable domain.
 */
export function extractRegistrableDomain(rawUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  // Scheme check
  if (BLACKLISTED_SCHEMES.includes(url.protocol)) return null;
  if (!['http:', 'https:'].includes(url.protocol)) return null;

  const hostname = url.hostname.toLowerCase();

  // Hostname blacklist
  if (BLACKLISTED_HOSTNAMES.has(hostname)) return null;
  if (LOCAL_TLD_SUFFIXES.some(suffix => hostname.endsWith(suffix))) return null;

  // If the full hostname is an explicitly-listed default domain, keep as-is
  // (this preserves docs.google.com vs mail.google.com distinction).
  // We import lazily to avoid a circular dep.
  const { DEFAULT_DOMAIN_MAP } = require('./defaultDomains');
  if (DEFAULT_DOMAIN_MAP[hostname]) return hostname;

  // Otherwise, collapse to registrable domain (last two labels, or three for multi-part suffixes).
  const parts = hostname.split('.');
  if (parts.length < 2) return null;

  // Check for multi-part public suffix.
  if (parts.length >= 3) {
    const lastTwo = parts.slice(-2).join('.');
    if (MULTI_PART_SUFFIXES.has(lastTwo)) {
      return parts.slice(-3).join('.');
    }
  }

  return parts.slice(-2).join('.');
}
```

### 4.3 The Classifier Function

```ts
// packages/shared-classifier/src/classify.ts
import type { BehaviorCategory } from 'nightowl-shared-types';
import { DEFAULT_DOMAIN_MAP } from './defaultDomains';

/**
 * Classify a registrable domain into a BehaviorCategory.
 *
 * Priority:
 *   1. User override (from NightOwlDB.domainOverrides, passed in as `overrides` map)
 *   2. Default map (DEFAULT_DOMAIN_MAP)
 *   3. Fallback: 'EXPLORATORY'
 *
 * The fallback rationale: unlisted domains are typically hobby forums, niche
 * blogs, docs sites, or personal sites — genuinely closer to exploration than
 * to escape. This bias is documented and can be overridden per-domain.
 */
export function classifyDomain(
  domain: string,
  overrides: Record<string, BehaviorCategory>,
): { category: BehaviorCategory; isOverridden: boolean } {
  if (overrides[domain]) {
    return { category: overrides[domain], isOverridden: true };
  }
  if (DEFAULT_DOMAIN_MAP[domain]) {
    return { category: DEFAULT_DOMAIN_MAP[domain], isOverridden: false };
  }
  return { category: 'EXPLORATORY', isOverridden: false };
}
```

### 4.4 Time-of-Day Bucketing

```ts
// packages/shared-classifier/src/timeWindow.ts
import type { TimeWindow } from 'nightowl-shared-types';

/**
 * Bucket a UTC epoch timestamp into a TimeWindow based on the given IANA timezone.
 *
 * Boundaries (inclusive-lower, exclusive-upper), local time:
 *   06:00 – 11:59:59.999 → MORNING
 *   12:00 – 17:59:59.999 → AFTERNOON
 *   18:00 – 23:59:59.999 → EVENING
 *   00:00 – 05:59:59.999 → NIGHT
 *
 * Uses Intl.DateTimeFormat for correct DST handling.
 */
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

  if (hour >= 6  && hour < 12) return 'MORNING';
  if (hour >= 12 && hour < 18) return 'AFTERNOON';
  if (hour >= 18 && hour < 24) return 'EVENING';
  return 'NIGHT'; // 0..5
}

/**
 * Get the ISO week start date (Monday) for a given UTC timestamp in a given timezone.
 * Returns 'YYYY-MM-DD'.
 */
export function getIsoWeekStart(
  utcMs: number,
  timeZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): string {
  const local = new Date(new Date(utcMs).toLocaleString('en-US', { timeZone }));
  const day = local.getDay();               // 0 = Sunday, 1 = Monday, ...
  const diff = day === 0 ? -6 : 1 - day;    // shift to Monday
  const monday = new Date(local);
  monday.setDate(local.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  return monday.toISOString().slice(0, 10);
}

/** Get the ISO day-of-week (0 = Monday, 6 = Sunday). */
export function getIsoDayOfWeek(
  utcMs: number,
  timeZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  const local = new Date(new Date(utcMs).toLocaleString('en-US', { timeZone }));
  const jsDay = local.getDay();             // 0 = Sunday
  return ((jsDay + 6) % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

/** Get the hour-of-day (0..23) in the given timezone. */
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
```

### 4.5 Override Storage & Lookup

- **Read:** All read paths that consume visits (weekly-report aggregation, quick-stats aggregation, domain-list rendering) fetch `NightOwlDB.domainOverrides.toArray()` once, convert to a `Record<string, BehaviorCategory>` map, and pass it to `classifyDomain()` per row. The stored `visit.category` is thus superseded at read time.
- **Write:** `MSG_SET_DOMAIN_OVERRIDE` handler writes to `domainOverrides` and invalidates `weeklyReports.clear()` (all weeks affected).
- **Read-time reclassification pattern** used everywhere:

```ts
// packages/shared-db/src/queries/visitsQueries.ts
export async function getVisitsInRangeReclassified(
  startMs: number,
  endMs: number,
): Promise<Visit[]> {
  const [visits, overrides] = await Promise.all([
    db.visits.where('timestamp').between(startMs, endMs).toArray(),
    db.domainOverrides.toArray(),
  ]);
  const overridesMap = Object.fromEntries(
    overrides.map((o) => [o.domain, o.customCategory]),
  );
  return visits.map((v) => {
    const { category, isOverridden } = classifyDomain(v.domain, overridesMap);
    return { ...v, category, isOverridden };
  });
}
```

---

## 5. Weekly Report Generation Schema

### 5.1 Aggregation Logic

The `buildWeeklyReport` function in `packages/shared-db/src/aggregation/weeklyReport.ts` takes an array of `Visit` rows (already reclassified) and produces a full `WeeklyReport`.

```ts
// packages/shared-db/src/aggregation/weeklyReport.ts
import type {
  Visit, WeeklyReport, DomainStat, HeatmapMatrix, HeatmapCell,
  HonestVsLinkedInData, ShadowScheduleData,
  BehaviorCategory, TimeWindow, IsoDayOfWeek,
} from 'nightowl-shared-types';
import {
  bucketTimestamp, getHourOfDay, getIsoDayOfWeek,
  DAY_SELF_WINDOWS, NIGHT_SELF_WINDOWS,
  DAY_SELF_HOURS, NIGHT_SELF_HOURS,
  CATEGORIES_IN_ORDER, TIME_WINDOWS_IN_ORDER,
} from 'nightowl-shared-classifier';

const DOMINANT_CATEGORY_THRESHOLD = 0.60;   // per UI/UX Doc §2.4
const TOP_DOMAINS_OVERALL_LIMIT = 10;
const TOP_DOMAINS_PER_WINDOW_LIMIT = 5;
const TOP_DOMAINS_PER_CELL_LIMIT = 3;

export function buildWeeklyReport(
  visits: Visit[],
  weekStartDate: string,
  weekEndDate: string,
  timeZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): WeeklyReport {
  // ─── 1. Roll-up totals ─────────────────────────────────────────────
  const categoryTotals: Record<BehaviorCategory, number> = {
    PRODUCTIVE: 0, EXPLORATORY: 0, ESCAPIST: 0,
  };
  const timeWindowTotals: Record<TimeWindow, number> = {
    MORNING: 0, AFTERNOON: 0, EVENING: 0, NIGHT: 0,
  };
  const domainAggregate = new Map<string, { durationMs: number; visitCount: number; category: BehaviorCategory; isOverridden: boolean }>();
  const perWindowDomainAgg: Record<TimeWindow, Map<string, DomainStat>> = {
    MORNING: new Map(), AFTERNOON: new Map(), EVENING: new Map(), NIGHT: new Map(),
  };

  let totalDurationMs = 0;

  for (const v of visits) {
    const tw = bucketTimestamp(v.timestamp, timeZone); // re-derived, always current tz
    categoryTotals[v.category] += v.duration;
    timeWindowTotals[tw] += v.duration;
    totalDurationMs += v.duration;

    // Overall domain aggregate
    const agg = domainAggregate.get(v.domain);
    if (agg) {
      agg.durationMs += v.duration;
      agg.visitCount += 1;
    } else {
      domainAggregate.set(v.domain, {
        durationMs: v.duration, visitCount: 1,
        category: v.category, isOverridden: v.isOverridden,
      });
    }

    // Per-window domain aggregate
    const perAgg = perWindowDomainAgg[tw].get(v.domain);
    if (perAgg) {
      perAgg.durationMs += v.duration;
      perAgg.visitCount += 1;
    } else {
      perWindowDomainAgg[tw].set(v.domain, {
        domain: v.domain,
        durationMs: v.duration, visitCount: 1,
        category: v.category, isOverridden: v.isOverridden,
      });
    }
  }

  // Top domains overall
  const topDomainsOverall: DomainStat[] = Array.from(domainAggregate.entries())
    .map(([domain, a]) => ({ domain, ...a }))
    .sort((a, b) => b.durationMs - a.durationMs)
    .slice(0, TOP_DOMAINS_OVERALL_LIMIT);

  // Top domains per window
  const topDomainsPerWindow: Record<TimeWindow, DomainStat[]> =
    TIME_WINDOWS_IN_ORDER.reduce((acc, tw) => {
      acc[tw] = Array.from(perWindowDomainAgg[tw].values())
        .sort((a, b) => b.durationMs - a.durationMs)
        .slice(0, TOP_DOMAINS_PER_WINDOW_LIMIT);
      return acc;
    }, {} as Record<TimeWindow, DomainStat[]>);

  // ─── 2. Day/Night split ────────────────────────────────────────────
  const daySelfDurationMs = DAY_SELF_WINDOWS.reduce((s, w) => s + timeWindowTotals[w], 0);
  const nightSelfDurationMs = NIGHT_SELF_WINDOWS.reduce((s, w) => s + timeWindowTotals[w], 0);
  const dayNightTotal = daySelfDurationMs + nightSelfDurationMs;
  const ratioDayToNight = dayNightTotal > 0 ? daySelfDurationMs / dayNightTotal : 0.5;

  // ─── 3. Shadow schedule (heatmaps) ─────────────────────────────────
  const shadowSchedule: ShadowScheduleData = {
    weekStartDate, weekEndDate,
    daySelf: buildHeatmapMatrix(visits, DAY_SELF_HOURS, timeZone),
    nightSelf: buildHeatmapMatrix(visits, NIGHT_SELF_HOURS, timeZone),
  };

  // ─── 4. Honest vs LinkedIn ─────────────────────────────────────────
  const honestVsLinkedIn = buildHonestVsLinkedIn(topDomainsOverall, categoryTotals, totalDurationMs);

  return {
    weekStartDate, weekEndDate,
    generatedAt: Date.now(),
    totalVisits: visits.length,
    totalDurationMs,
    categoryTotals,
    timeWindowTotals,
    topDomainsPerWindow,
    topDomainsOverall,
    daySelfNightSelfSplit: { daySelfDurationMs, nightSelfDurationMs, ratioDayToNight },
    shadowSchedule,
    honestVsLinkedIn,
    schemaVersion: 1,
  };
}

function buildHeatmapMatrix(
  visits: Visit[],
  hoursInScope: readonly number[],
  timeZone: string,
): HeatmapMatrix {
  // 7 days × N hours
  const cellMap = new Map<string, {
    dayOfWeek: IsoDayOfWeek; hourOfDay: number;
    totalDurationMs: number; visitCount: number;
    categorySplit: Record<BehaviorCategory, number>;
    domainAggregate: Map<string, DomainStat>;
  }>();

  // Initialize all cells with zero (so empty cells still render)
  for (let d = 0 as IsoDayOfWeek; d < 7; d = (d + 1) as IsoDayOfWeek) {
    for (const h of hoursInScope) {
      const key = `${d}:${h}`;
      cellMap.set(key, {
        dayOfWeek: d, hourOfDay: h,
        totalDurationMs: 0, visitCount: 0,
        categorySplit: { PRODUCTIVE: 0, EXPLORATORY: 0, ESCAPIST: 0 },
        domainAggregate: new Map(),
      });
    }
  }

  for (const v of visits) {
    const hour = getHourOfDay(v.timestamp, timeZone);
    if (!hoursInScope.includes(hour)) continue;
    const day = getIsoDayOfWeek(v.timestamp, timeZone);
    const key = `${day}:${hour}`;
    const cell = cellMap.get(key)!;
    cell.totalDurationMs += v.duration;
    cell.visitCount += 1;
    cell.categorySplit[v.category] += v.duration;

    const d = cell.domainAggregate.get(v.domain);
    if (d) {
      d.durationMs += v.duration;
      d.visitCount += 1;
    } else {
      cell.domainAggregate.set(v.domain, {
        domain: v.domain,
        durationMs: v.duration, visitCount: 1,
        category: v.category, isOverridden: v.isOverridden,
      });
    }
  }

  const cells: HeatmapCell[] = Array.from(cellMap.values()).map((c) => {
    // Determine dominant category
    let dominantCategory: BehaviorCategory | null = null;
    if (c.totalDurationMs > 0) {
      const maxCat = CATEGORIES_IN_ORDER.reduce(
        (best, cat) => c.categorySplit[cat] > c.categorySplit[best] ? cat : best,
        CATEGORIES_IN_ORDER[0]
      );
      if (c.categorySplit[maxCat] / c.totalDurationMs >= DOMINANT_CATEGORY_THRESHOLD) {
        dominantCategory = maxCat;
      }
    }

    return {
      dayOfWeek: c.dayOfWeek,
      hourOfDay: c.hourOfDay,
      totalDurationMs: c.totalDurationMs,
      visitCount: c.visitCount,
      dominantCategory,
      categorySplit: c.categorySplit,
      topDomainsInCell: Array.from(c.domainAggregate.values())
        .sort((a, b) => b.durationMs - a.durationMs)
        .slice(0, TOP_DOMAINS_PER_CELL_LIMIT),
    };
  });

  // Matrix-level totals
  const categoryTotals: Record<BehaviorCategory, number> = {
    PRODUCTIVE: 0, EXPLORATORY: 0, ESCAPIST: 0,
  };
  const matrixDomainAgg = new Map<string, DomainStat>();
  for (const c of cells) {
    for (const cat of CATEGORIES_IN_ORDER) {
      categoryTotals[cat] += c.categorySplit[cat];
    }
    for (const d of c.topDomainsInCell) {
      const existing = matrixDomainAgg.get(d.domain);
      if (existing) {
        existing.durationMs += d.durationMs;
        existing.visitCount += d.visitCount;
      } else {
        matrixDomainAgg.set(d.domain, { ...d });
      }
    }
  }
  const topDomains = Array.from(matrixDomainAgg.values())
    .sort((a, b) => b.durationMs - a.durationMs)
    .slice(0, TOP_DOMAINS_OVERALL_LIMIT);

  return { cells, categoryTotals, topDomains };
}

function buildHonestVsLinkedIn(
  topDomainsOverall: DomainStat[],
  categoryTotals: Record<BehaviorCategory, number>,
  totalTimeMs: number,
): HonestVsLinkedInData {
  const topDomainsByCategory: Record<BehaviorCategory, DomainStat[]> = {
    PRODUCTIVE: [], EXPLORATORY: [], ESCAPIST: [],
  };
  for (const d of topDomainsOverall) {
    if (topDomainsByCategory[d.category].length < 5) {
      topDomainsByCategory[d.category].push(d);
    }
  }

  const productiveDomains = topDomainsByCategory.PRODUCTIVE;
  const productiveTimeMs = categoryTotals.PRODUCTIVE;

  const achievementBlurbs: string[] = productiveDomains.slice(0, 5).map((d) => {
    const h = Math.floor(d.durationMs / (60 * 60 * 1000));
    const m = Math.floor((d.durationMs % (60 * 60 * 1000)) / (60 * 1000));
    const dur = h > 0 ? `${h}h ${m}m` : `${m}m`;
    return `Spent ${dur} on ${d.domain}`;
  });

  const totalOrOne = totalTimeMs || 1;
  return {
    honest: {
      categorySplit: categoryTotals,
      topDomainsByCategory,
      totalTimeMs,
    },
    linkedIn: {
      productiveTimeMs,
      productiveDomains,
      achievementBlurbs,
    },
    gap: {
      percentEscapist: categoryTotals.ESCAPIST / totalOrOne,
      percentProductive: categoryTotals.PRODUCTIVE / totalOrOne,
      percentExploratory: categoryTotals.EXPLORATORY / totalOrOne,
      honestHours: totalTimeMs / (60 * 60 * 1000),
      linkedInHours: productiveTimeMs / (60 * 60 * 1000),
    },
  };
}
```

---

## 6. Chrome Extension Message Passing Schema

Full type-level contract in §3.5. This section documents every message operationally.

### 6.1 Message Direction Table

| Message | Direction | Fired by | Handler | Response? |
|---|---|---|---|---|
| `MSG_GET_QUICK_STATS` | popup → background | `useQuickStats` hook on popup mount + on `MSG_SETTINGS_CHANGED` broadcast | `handlers/getQuickStats.ts` | Yes |
| `MSG_GET_TRACKING_ENABLED` | popup → background | `useTrackingEnabled` hook | `handlers/getTrackingEnabled.ts` | Yes |
| `MSG_SET_TRACKING_ENABLED` | popup → background | User clicks `<TrackingToggle/>` | `handlers/setTrackingEnabled.ts` | Yes |
| `MSG_OPEN_DASHBOARD` | popup → background | User clicks `<OpenDashboardButton/>` or Settings → Open dashboard | `handlers/openDashboard.ts` | Yes |
| `MSG_EXPORT_ALL_DATA` | popup / dashboard → background | User clicks `<ExportButton/>` | `handlers/exportAllData.ts` | Yes |
| `MSG_DELETE_ALL_DATA` | popup / dashboard → background | User confirms in `<DeleteConfirmModal/>` | `handlers/deleteAllData.ts` | Yes |
| `MSG_SET_DOMAIN_OVERRIDE` | dashboard → background | User saves `<CategoryOverrideModal/>` | `handlers/setDomainOverride.ts` | Yes |
| `MSG_GET_STORAGE_QUOTA` | popup / dashboard → background | `useStorageQuota` hook | `handlers/getStorageQuota.ts` | Yes |
| `MSG_SETTINGS_CHANGED` | background → all extension surfaces | Any handler that writes to settings or overrides | Consumed by popup / dashboard subscribers (no response) | No |

### 6.2 Per-Message Behavior

For each message the following is defined: **Zod schema for payload validation**, **the handler's Dexie operations**, **the response payload**, and **the error conditions**.

#### `MSG_GET_QUICK_STATS`

- **Payload:** `{ asOfTimestamp: number > 0, windowSize: 'today' | 'thisWeek' | 'lastWeek' }`
- **Handler behavior:**
  1. Compute scope start/end from `windowSize` and `asOfTimestamp` (using local tz).
  2. `getVisitsInRangeReclassified(startMs, endMs)`.
  3. Compute `QuickStats` (top 3 domains only, category split, total visits, total duration).
  4. Return.
- **Response:** `QuickStatsResponse`.
- **Errors:** `INVALID_PAYLOAD` if Zod fails; `INTERNAL` on Dexie error.

#### `MSG_GET_TRACKING_ENABLED`

- **Payload:** `{}`.
- **Handler behavior:** Read `settings.trackingEnabled` (falling back to `chrome.storage.local.settingsMirror.trackingEnabled` if Dexie not yet open).
- **Response:** `{ enabled: boolean }`.
- **Errors:** none in practice; defaults to `true` if setting missing.

#### `MSG_SET_TRACKING_ENABLED`

- **Payload:** `{ enabled: boolean }`.
- **Handler behavior:**
  1. Write `settings.trackingEnabled = payload.enabled` in Dexie.
  2. Mirror to `chrome.storage.local.set({ settingsMirror: { trackingEnabled: payload.enabled } })`.
  3. If turning ON: no side effect. If turning OFF: close any active dwell (write final duration).
  4. Broadcast `MSG_SETTINGS_CHANGED { keys: ['trackingEnabled'] }`.
- **Response:** `{ enabled: boolean }`.
- **Errors:** `INVALID_PAYLOAD` on non-boolean.

#### `MSG_OPEN_DASHBOARD`

- **Payload:** `{ route?: string }` (default `'/'`).
- **Handler behavior:**
  1. Compute URL: `chrome.runtime.getURL('src/extension-dashboard/index.html') + '#' + (route ?? '/')`.
  2. `const tab = await chrome.tabs.create({ url })`.
- **Response:** `{ opened: true, tabId: tab.id }`.
- **Errors:** `INTERNAL` if `chrome.tabs.create` fails.

#### `MSG_EXPORT_ALL_DATA`

- **Payload:** `{}`.
- **Handler behavior:**
  1. Read all 4 tables in parallel.
  2. Assemble `NightOwlExport` (§7).
  3. Return.
- **Response:** `{ export: NightOwlExport }`.
- **Errors:** `INTERNAL` on Dexie error.

#### `MSG_DELETE_ALL_DATA`

- **Payload:** `{ confirmation: 'DELETE' }`.
- **Handler behavior:** See §8.
- **Response:** `{ deletedAt: number, countsBeforeDelete: {...} }`.
- **Errors:** `CONFIRMATION_MISMATCH` if `confirmation !== 'DELETE'`.

#### `MSG_SET_DOMAIN_OVERRIDE`

- **Payload:** `{ domain: string, category: BehaviorCategory | null }`.
- **Handler behavior:**
  1. Validate `domain` matches the registrable-domain regex (`/^[a-z0-9.-]+\.[a-z]{2,}$/`).
  2. If `category === null`: `db.domainOverrides.delete(domain)`.
  3. Else: `db.domainOverrides.put({ domain, customCategory: category, updatedAt: Date.now() })`.
  4. `db.weeklyReports.clear()` (all reports invalidated).
  5. Broadcast `MSG_SETTINGS_CHANGED { keys: ['domainOverrides'] }`.
- **Response:** `{ domain, applied: category }`.
- **Errors:** `INVALID_PAYLOAD` if domain doesn't match regex.

#### `MSG_GET_STORAGE_QUOTA`

- **Payload:** `{}`.
- **Handler behavior:** Call `getQuotaStatus()`.
- **Response:** `GetStorageQuotaResponse`.
- **Errors:** none — returns zeros if API unavailable.

#### `MSG_SETTINGS_CHANGED`

- **Payload:** `{ keys: string[] }`.
- **Direction:** background → all extension pages (broadcast).
- **Fired via:** `chrome.runtime.sendMessage(msg).catch(() => {})` — the catch is important; "no receiver" is not an error.
- **Consumers:** popup and dashboard `chrome.runtime.onMessage` subscribers. On receipt, they invalidate relevant hooks and refetch.

### 6.3 Zod Validation

Every handler validates its payload with a Zod schema defined in `apps/extension/src/background/messageRouter.ts`:

```ts
// Excerpt
import { z } from 'zod';

export const QuickStatsRequestSchema = z.object({
  asOfTimestamp: z.number().int().positive(),
  windowSize: z.enum(['today', 'thisWeek', 'lastWeek']),
}).strict();

export const SetTrackingEnabledRequestSchema = z.object({
  enabled: z.boolean(),
}).strict();

export const OpenDashboardRequestSchema = z.object({
  route: z.string().startsWith('/').optional(),
}).strict();

export const DeleteAllDataRequestSchema = z.object({
  confirmation: z.literal('DELETE'),
}).strict();

const BehaviorCategorySchema = z.enum(['PRODUCTIVE', 'EXPLORATORY', 'ESCAPIST']);
const DomainSchema = z.string().min(3).max(255).regex(/^[a-z0-9.-]+\.[a-z]{2,}$/);

export const SetDomainOverrideRequestSchema = z.object({
  domain: DomainSchema,
  category: BehaviorCategorySchema.nullable(),
}).strict();
```

The router looks up the schema by `msg.type` and calls `.parse(msg.payload)` before dispatching.

---

## 7. Data Export Schema

### 7.1 The `NightOwlExport` File Structure

```ts
// packages/shared-types/src/export.ts
import type {
  Visit, DomainOverride, WeeklyReportRow, Setting,
} from './domain';

/**
 * The exact shape of the JSON file produced by MSG_EXPORT_ALL_DATA and downloaded
 * by <ExportButton/>.
 *
 * Filename convention: `nightowl-export-YYYY-MM-DD.json`
 *
 * Consumer: <ImportRoute/> in the Vercel-hosted dashboard (HOSTING_MODE === 'vercel').
 * Import validates against this exact schema via Zod.
 */
export interface NightOwlExport {
  /** Always the literal 'nightowl-export'. Used by import for sanity check. */
  format: 'nightowl-export';

  /** Semver of the export schema itself. Bump on breaking changes. */
  formatVersion: 1;

  /** Semver of the extension that produced the export. */
  extensionVersion: string;

  /** UTC epoch ms when the export was generated. */
  exportedAt: number;

  /** Which browser produced this export ('chrome' | 'firefox' | 'unknown'). */
  browser: 'chrome' | 'firefox' | 'unknown';

  /** IANA timezone at export time (informational). */
  timezone: string;

  /** Row counts (informational; must match `data.*.length`). */
  counts: {
    visits: number;
    domainOverrides: number;
    weeklyReports: number;
    settings: number;
  };

  /** The actual data. Every row is included verbatim. */
  data: {
    visits: Visit[];
    domainOverrides: DomainOverride[];
    weeklyReports: WeeklyReportRow[];
    settings: Setting[];
  };
}
```

### 7.2 A Realistic Example Export (abridged)

```json
{
  "format": "nightowl-export",
  "formatVersion": 1,
  "extensionVersion": "1.0.0",
  "exportedAt": 1718899200000,
  "browser": "firefox",
  "timezone": "Europe/London",
  "counts": { "visits": 3247, "domainOverrides": 2, "weeklyReports": 6, "settings": 8 },
  "data": {
    "visits": [
      { "id": 1, "domain": "github.com", "timestamp": 1717855823000, "duration": 240000, "timeWindow": "AFTERNOON", "category": "PRODUCTIVE", "isOverridden": false },
      { "id": 2, "domain": "reddit.com",  "timestamp": 1717856200000, "duration": 900000, "timeWindow": "AFTERNOON", "category": "ESCAPIST",   "isOverridden": false }
      // ... 3245 more rows
    ],
    "domainOverrides": [
      { "domain": "youtube.com", "customCategory": "EXPLORATORY", "updatedAt": 1717600000000 },
      { "domain": "linkedin.com", "customCategory": "ESCAPIST",   "updatedAt": 1717700000000 }
    ],
    "weeklyReports": [
      { "weekStartDate": "2026-06-08", "weekEndDate": "2026-06-14", "reportData": { /* full WeeklyReport */ }, "generatedAt": 1718000000000 }
      // ... 5 more
    ],
    "settings": [
      { "key": "trackingEnabled",    "value": true },
      { "key": "firstInstallDate",   "value": 1712000000000 },
      { "key": "syncEnabled",        "value": false },
      { "key": "quotaWarningShown",  "value": false },
      { "key": "lastKnownTimezone",  "value": "Europe/London" },
      { "key": "lastAutoPurgeAt",    "value": 1718812800000 },
      { "key": "schemaVersion",      "value": 1 },
      { "key": "installedVersion",   "value": "1.0.0" }
    ]
  }
}
```

### 7.3 Export Zod Schema (for validation on import)

```ts
// apps/web-dashboard/src/lib/importJson.ts (excerpt)
import { z } from 'zod';

const BehaviorCategorySchema = z.enum(['PRODUCTIVE', 'EXPLORATORY', 'ESCAPIST']);
const TimeWindowSchema = z.enum(['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT']);

const VisitSchema = z.object({
  id: z.number().int().optional(),
  domain: z.string().min(1),
  timestamp: z.number().int().positive(),
  duration: z.number().int().nonnegative(),
  timeWindow: TimeWindowSchema,
  category: BehaviorCategorySchema,
  isOverridden: z.boolean(),
}).strict();

const DomainOverrideSchema = z.object({
  domain: z.string().min(1),
  customCategory: BehaviorCategorySchema,
  updatedAt: z.number().int().positive(),
}).strict();

const SettingSchema = z.object({
  key: z.string().min(1),
  value: z.unknown(),
}).strict();

const WeeklyReportRowSchema = z.object({
  weekStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weekEndDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reportData: z.any(),   // trust internal shape after top-level validation
  generatedAt: z.number().int().positive(),
}).strict();

export const NightOwlExportSchema = z.object({
  format: z.literal('nightowl-export'),
  formatVersion: z.literal(1),
  extensionVersion: z.string(),
  exportedAt: z.number().int().positive(),
  browser: z.enum(['chrome', 'firefox', 'unknown']),
  timezone: z.string(),
  counts: z.object({
    visits: z.number().int().nonnegative(),
    domainOverrides: z.number().int().nonnegative(),
    weeklyReports: z.number().int().nonnegative(),
    settings: z.number().int().nonnegative(),
  }),
  data: z.object({
    visits: z.array(VisitSchema),
    domainOverrides: z.array(DomainOverrideSchema),
    weeklyReports: z.array(WeeklyReportRowSchema),
    settings: z.array(SettingSchema),
  }),
}).strict()
  .refine((e) => e.data.visits.length === e.counts.visits, { message: "visits count mismatch" })
  .refine((e) => e.data.domainOverrides.length === e.counts.domainOverrides, { message: "overrides count mismatch" })
  .refine((e) => e.data.weeklyReports.length === e.counts.weeklyReports, { message: "reports count mismatch" })
  .refine((e) => e.data.settings.length === e.counts.settings, { message: "settings count mismatch" });
```

### 7.4 Export Behavior (F-12)

Sequence (from `<ExportButton/>` click):

1. Send `MSG_EXPORT_ALL_DATA`.
2. Handler reads all 4 tables in parallel via `Promise.all([db.visits.toArray(), db.domainOverrides.toArray(), db.weeklyReports.toArray(), db.settings.toArray()])`.
3. Handler builds the `NightOwlExport` object.
4. Response returned to caller.
5. Client-side `downloadJson(exportObj, filename)`:
   - `filename = 'nightowl-export-' + new Date().toISOString().slice(0,10) + '.json'`.
   - `const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' })`.
   - `const url = URL.createObjectURL(blob)`.
   - Programmatically click `<a href={url} download={filename}/>`.
   - `setTimeout(() => URL.revokeObjectURL(url), 1000)`.
6. Toast: "Exported N visits to filename.json".

**Size expectations:** at 90-day retention with ~5,000 visits, export size ≈ 300–800 KB. At the theoretical maximum (~45,000 visits), export size ≈ 4–5 MB. Browsers handle this comfortably.

---

## 8. Data Deletion Schema

Per F-13 and TRD §10.5. Full delete is atomic-in-appearance, complete within 2 seconds, and irreversible.

### 8.1 What Gets Cleared, In What Order

The `handlers/deleteAllData.ts` handler executes these operations in sequence. Each step logs a marker for verification.

```ts
// apps/extension/src/background/handlers/deleteAllData.ts
export async function handleDeleteAllData(payload: DeleteAllDataRequest): Promise<DeleteAllDataResponse> {
  if (payload.confirmation !== 'DELETE') {
    throw new AppError('CONFIRMATION_MISMATCH', 'Confirmation string must be exactly "DELETE".');
  }

  // 1. Snapshot pre-delete counts for the response
  const [visitCount, overrideCount, reportCount, settingCount] = await Promise.all([
    db.visits.count(), db.domainOverrides.count(),
    db.weeklyReports.count(), db.settings.count(),
  ]);

  // 2. Drop the entire IndexedDB database
  //    Dexie's db.delete() cleanly closes connections and drops the DB
  await db.delete();

  // 3. Clear chrome.storage.local (mirrored settings, V2 auth session)
  await chrome.storage.local.clear();

  // 4. Clear chrome.storage.session (active dwell state)
  await chrome.storage.session.clear();

  // 5. Clear ALL alarms (including any user-created)
  const alarms = await chrome.alarms.getAll();
  await Promise.all(alarms.map((a) => chrome.alarms.clear(a.name)));

  // 6. Reopen the (now empty) DB (Dexie recreates it)
  await db.open();

  // 7. Reseed default settings
  const now = Date.now();
  await db.settings.bulkPut([
    { key: 'trackingEnabled',    value: true  },
    { key: 'firstInstallDate',   value: now   },  // reset — install date is "now"
    { key: 'syncEnabled',        value: false },
    { key: 'quotaWarningShown',  value: false },
    { key: 'lastKnownTimezone',  value: Intl.DateTimeFormat().resolvedOptions().timeZone },
    { key: 'lastAutoPurgeAt',    value: 0     },
    { key: 'schemaVersion',      value: 1     },
    { key: 'installedVersion',   value: chrome.runtime.getManifest().version },
  ]);

  // 8. Rewrite storage mirror
  await chrome.storage.local.set({ settingsMirror: { trackingEnabled: true } });

  // 9. Re-register alarms
  chrome.alarms.create('ALARM_DWELL_TICK',        { periodInMinutes: 1 });
  chrome.alarms.create('ALARM_DAILY_MAINTENANCE', { periodInMinutes: 24 * 60 });

  // 10. Broadcast settings-changed so open popup / dashboard refetches
  chrome.runtime.sendMessage({
    type: 'MSG_SETTINGS_CHANGED',
    payload: { keys: ['*'] }
  }).catch(() => {});

  return {
    deletedAt: now,
    countsBeforeDelete: {
      visits: visitCount,
      domainOverrides: overrideCount,
      weeklyReports: reportCount,
      settings: settingCount,
    },
  };
}
```

### 8.2 Confirmation Requirements

Enforced at two layers:

- **UI layer:** `<DeleteConfirmModal/>` disables the confirm button unless the user has typed the exact string `DELETE` (case-sensitive) in the confirmation input.
- **Message layer:** `handlers/deleteAllData.ts` throws `CONFIRMATION_MISMATCH` unless `payload.confirmation === 'DELETE'`. This is defense-in-depth; a scripted `sendMessage` call without the right confirmation is rejected.

### 8.3 Post-Delete State

After a successful delete:
- IndexedDB `nightowl` database exists but has empty tables (except `settings`).
- `chrome.storage.local.settingsMirror.trackingEnabled === true`.
- `chrome.storage.session` is empty; next `onTabUpdated` starts a fresh dwell.
- Alarms are registered exactly as they were at first install.
- Popup and dashboard (if open) receive `MSG_SETTINGS_CHANGED { keys: ['*'] }` and re-fetch all state.
- Dashboard route `/` shows the empty state per App Flow §8.2.

### 8.4 Recovery

None. Deletion is irreversible. The pre-delete export (which the UI encourages) is the only recovery path. This is by design — a "recover deleted data" feature would contradict the product's privacy promise.

---

## 9. Supabase Schema (V2 — Optional Sync)

**Not implemented in MVP.** MVP ships the types (`SyncableReport`, `SyncStatus` in §3.6) so V2 code can drop in without a package-shape change. The schema below is the target for V2.

### 9.1 DDL

```sql
-- Supabase migration: 001_init_v2_sync.sql

-- ─── Users (mirror of auth.users) ─────────────────────────────────
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Trigger to auto-create public.users row on Supabase signup
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.users (id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ─── Synced reports (the ONLY thing that syncs) ──────────────────
create table public.synced_reports (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.users(id) on delete cascade,

  -- Week identity
  week_start_date  date not null,
  week_end_date    date not null,

  -- The full WeeklyReport as JSONB (per §3.4)
  report_data      jsonb not null,

  -- Metadata
  generated_at     timestamptz not null,
  synced_at        timestamptz not null default now(),

  -- Device that produced this report (for V2 multi-device merge, F2-02)
  device_label     text,  -- e.g. 'firefox-macos-kavya', user-editable

  unique (user_id, week_start_date, device_label)
);

create index idx_synced_reports_user_week
  on public.synced_reports (user_id, week_start_date desc);

-- ─── RLS ─────────────────────────────────────────────────────────
alter table public.users enable row level security;
alter table public.synced_reports enable row level security;

create policy "users read self"
  on public.users for select using (id = auth.uid());

create policy "synced_reports self all"
  on public.synced_reports for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
```

### 9.2 What Explicitly Never Syncs

Even in V2 sync:
- `visits` table (raw browsing history) — **never**. Not in any form. Not aggregated per-hour. Not per-domain-per-hour. The client-side sync module has *no code path* that reads `db.visits.toArray()` and sends it anywhere. This is enforced at the module boundary: `packages/shared-sync/src/index.ts` exports only `pushWeeklyReport(report: WeeklyReport)` and `pullWeeklyReports()` — there is no `pushVisits()`.
- `settings` table — most keys are personal (installation date, timezone). Only `syncEnabled` and possibly `notificationsEnabled` (V2 F2-04) sync, and only as part of the sync module's own bookkeeping.
- `chrome.storage.session` — never persisted, never synced.
- `activeDwell` — never left the browser.

---

## 10. Numeric Constants

All numeric constants used across the codebase, defined in `packages/shared-tokens/src/constants.ts` and imported where needed. **No magic numbers anywhere else.**

```ts
// packages/shared-tokens/src/constants.ts

// ─── Storage & retention ─────────────────────────────────────────
export const RETENTION_DAYS = 90;                                    // F-14
export const QUOTA_WARN_THRESHOLD = 0.80;                            // F-15
export const MAX_DWELL_MS = 4 * 60 * 60 * 1000;                      // 4h cap per visit
export const MIN_DWELL_MS = 3000;                                    // Below this, visit is transient (not persisted with duration)
export const MIN_INTER_VISIT_MS = 2000;                              // Rapid-fire dedupe
export const DEFAULT_INITIAL_DURATION_MS = 0;                        // Visits start at 0 duration

// ─── Alarms ──────────────────────────────────────────────────────
export const ALARM_DWELL_TICK_MINUTES = 1;
export const ALARM_DAILY_MAINTENANCE_MINUTES = 24 * 60;

// ─── Aggregation limits ──────────────────────────────────────────
export const TOP_DOMAINS_OVERALL_LIMIT = 10;
export const TOP_DOMAINS_PER_WINDOW_LIMIT = 5;
export const TOP_DOMAINS_PER_CELL_LIMIT = 3;
export const TOP_DOMAINS_POPUP_LIMIT = 3;
export const DOMINANT_CATEGORY_THRESHOLD = 0.60;                     // UI/UX §2.4
export const DOMAIN_LIST_PAGE_SIZE = 25;                             // <DomainList/>

// ─── Heatmap ─────────────────────────────────────────────────────
export const HEATMAP_HOURS_PER_MATRIX = 12;
export const HEATMAP_DAYS = 7;
export const HEATMAP_CELL_COUNT = 84;                                // 7 × 12
export const HEATMAP_CELL_WIDTH = 54;                                // px (SVG units)
export const HEATMAP_CELL_HEIGHT = 20;
export const HEATMAP_CELL_GAP = 2;
export const HEATMAP_VIEWBOX_WIDTH = 480;
export const HEATMAP_VIEWBOX_HEIGHT = 360;
export const HEATMAP_CELL_ANIM_STAGGER_MS = 56;                      // per column
export const HEATMAP_CELL_ANIM_DURATION_MS = 500;

// ─── Performance targets (documented; not runtime-enforced) ─────
export const PERF_EXT_HANDLER_BUDGET_MS = 5;                         // F-01 NFR
export const PERF_POPUP_QUICK_STATS_BUDGET_MS = 400;
export const PERF_DASHBOARD_TTI_BUDGET_MS = 2000;                    // F-11 NFR
export const PERF_HEATMAP_RENDER_BUDGET_MS = 500;
export const PERF_TOGGLE_TRANSITION_BUDGET_MS = 100;

// ─── UI ──────────────────────────────────────────────────────────
export const POPUP_WIDTH_PX = 400;
export const POPUP_HEIGHT_PX = 560;
export const TOAST_DURATION_MS = 3000;
export const TOAST_ERROR_DURATION_MS = 5000;
export const CATEGORY_OVERRIDE_MODAL_WIDTH_PX = 480;
export const DELETE_CONFIRM_MODAL_WIDTH_PX = 560;

// ─── Time windows (mirror of enums, for arithmetic use) ─────────
export const MORNING_HOUR_START = 6;    // inclusive
export const MORNING_HOUR_END = 12;     // exclusive
export const AFTERNOON_HOUR_START = 12;
export const AFTERNOON_HOUR_END = 18;
export const EVENING_HOUR_START = 18;
export const EVENING_HOUR_END = 24;
export const NIGHT_HOUR_START = 0;
export const NIGHT_HOUR_END = 6;
```

---

## 11. Cross-Document Anchor Index

Names frozen by this document, referenced verbatim in Doc 6:

- **Database name:** `nightowl`.
- **Dexie class:** `NightOwlDB`.
- **Tables:** `visits`, `domainOverrides`, `weeklyReports`, `settings`.
- **Enums:** `TimeWindow` (`MORNING`, `AFTERNOON`, `EVENING`, `NIGHT`), `BehaviorCategory` (`PRODUCTIVE`, `EXPLORATORY`, `ESCAPIST`), `HonestLinkedInMode` (`HONEST`, `LINKEDIN`), `HostingMode` (`extension`, `vercel`).
- **Time-window arrays:** `TIME_WINDOWS_IN_ORDER`, `DAY_SELF_WINDOWS`, `NIGHT_SELF_WINDOWS`, `DAY_SELF_HOURS`, `NIGHT_SELF_HOURS`, `CATEGORIES_IN_ORDER`.
- **Core interfaces:** `Visit`, `DomainOverride`, `WeeklyReportRow`, `Setting`, `DomainStat`, `HeatmapCell`, `HeatmapMatrix`, `ShadowScheduleData`, `HonestVsLinkedInData`, `WeeklyReport`, `QuickStats`.
- **Sync interfaces:** `SyncableReport`, `SyncStatus`.
- **Export interface:** `NightOwlExport`.
- **Message types:** all `MSG_*` constants in §3.5.
- **Message error codes:** `UNKNOWN_MESSAGE_TYPE`, `INVALID_PAYLOAD`, `CONFIRMATION_MISMATCH`, `QUOTA_EXCEEDED`, `INTERNAL`.
- **Zod schemas** (in `messageRouter.ts` and `importJson.ts`): all `*Schema` names in §6.3 and §7.3.
- **The classification map** const: `DEFAULT_DOMAIN_MAP`.
- **The classification function:** `classifyDomain(domain, overrides)`.
- **The domain extractor:** `extractRegistrableDomain(rawUrl)`.
- **Time helpers:** `bucketTimestamp`, `getIsoWeekStart`, `getIsoDayOfWeek`, `getHourOfDay`.
- **Aggregation functions:** `buildWeeklyReport`, `buildHeatmapMatrix`, `buildHonestVsLinkedIn`.
- **Storage functions:** `getQuotaStatus`, `purgeOldVisits`.
- **All numeric constants in §10.**
- **Chrome storage keys:** `activeDwell` (session), `settingsMirror` (local).
- **Alarm names:** `ALARM_DWELL_TICK`, `ALARM_DAILY_MAINTENANCE`.
- **Deletion side effects (§8.1):** the 10-step sequence.

---

