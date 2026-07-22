# DOCUMENT 2 — Technical Requirements Document (TRD)

**Project Name:** NightOwl
**Document Version:** 1.0
**Document Type:** Technical Requirements Document (TRD)
**Status:** Approved for Implementation
**Last Updated:** 2026-06-20
**References:** PRD (Doc 1) — F-01..F-15, personas Kavya/Diego/Wren, constraints C-01..C-19, three build contexts (`extension-background`, `extension-popup`, `web-dashboard`), IndexedDB table names, TimeWindow / BehaviorCategory enums.

---

## 1. Three-Context Architecture Overview

NightOwl is a single product built as **three deliberately separated runtime contexts** sharing a common IndexedDB schema and a common type system. The three contexts are the same set frozen in PRD §5:

| Context | Runtime | UI | Primary responsibility |
|---|---|---|---|
| **`extension-background`** | Chrome/Firefox MV3 service worker | none | Capture navigation events, classify domain, write to IndexedDB, run maintenance alarms |
| **`extension-popup`** | Popup window rendered from toolbar icon | React 18 (fixed 400×560 px) | Show today's quick stats, toggle tracking, open dashboard, expose export/delete |
| **`web-dashboard`** | Standard browser tab (two hosting modes: `chrome-extension://…/dashboard.html` OR `nightowl.vercel.app`) | React 18 + D3.js | Render Shadow Schedule, Honest vs. LinkedIn toggle, weekly reports, domain drilldowns |

The three contexts **share**:

1. **`packages/shared-types/`** — TypeScript interfaces, enums, `MessageType` unions. Consumed by all three contexts.
2. **`packages/shared-db/`** — a single Dexie.js database class definition (`NightOwlDB`) that all three contexts import and instantiate. Each context gets its own connection to the *same* IndexedDB database when running in the extension origin. The Vercel-hosted dashboard instantiates the same class against its own empty IndexedDB and only populates it via JSON import.
3. **`packages/shared-classifier/`** — the deterministic domain-classification map and lookup function.

The three contexts **do not share**:

- **The React component tree** — popup and dashboard are separate React apps with separate `main.tsx` entry points and separate design surfaces (popup is minimal, dashboard is dense).
- **The build pipeline** — extension bundle (background SW + popup + extension-dashboard HTML) is built with `vite-plugin-web-extension`; Vercel dashboard is built with plain Vite.
- **Runtime environment** — service worker has no DOM; popup has DOM but no page context; dashboard has DOM and full page context.

### 1.1 Topology Diagram

```
                    ┌────────────────────────────────────────────────────────────┐
                    │                    USER'S BROWSER                          │
                    │                                                            │
                    │  ┌──────────────────────────────────────────────────────┐  │
                    │  │            NightOwl Extension (installed)            │  │
                    │  │                                                      │  │
                    │  │  ┌────────────────────────────────────────────────┐  │  │
                    │  │  │  extension-background (service worker)         │  │  │
                    │  │  │  - chrome.tabs.onUpdated listener              │  │  │
                    │  │  │  - chrome.alarms handler (5-min wake, purge)   │  │  │
                    │  │  │  - chrome.runtime.onMessage handler            │  │  │
                    │  │  │  - Dexie writes to NightOwlDB                  │  │  │
                    │  │  └───────────┬────────────────────────────────────┘  │  │
                    │  │              │                                        │  │
                    │  │              │ Dexie / IndexedDB                       │  │
                    │  │              ▼                                        │  │
                    │  │  ┌────────────────────────────────────────────────┐  │  │
                    │  │  │  IndexedDB @ chrome-extension://<id>/           │  │  │
                    │  │  │  Database: NightOwlDB                          │  │  │
                    │  │  │  Tables: visits, domainOverrides,              │  │  │
                    │  │  │          weeklyReports, settings               │  │  │
                    │  │  └───────────▲────────────────────────────────────┘  │  │
                    │  │              │                                        │  │
                    │  │              │ (same origin, direct Dexie access)     │  │
                    │  │  ┌───────────┴────────────────┐  ┌──────────────────┐│  │
                    │  │  │  extension-popup (React)   │  │ extension-dashboard│ │
                    │  │  │  chrome-extension://<id>/  │  │  (bundled build of  │ │
                    │  │  │      popup.html            │  │   web-dashboard)   │ │
                    │  │  │  - Quick stats             │  │  chrome-extension:// │
                    │  │  │  - Toggle, open dashboard  │  │   <id>/dashboard.html│
                    │  │  │  - Uses chrome.runtime     │  │  - Full D3 charts   │ │
                    │  │  │    .sendMessage for actions│  │  - Reads NightOwlDB │ │
                    │  │  └────────────────────────────┘  └──────────────────┘ │  │
                    │  └──────────────────────────────────────────────────────┘  │
                    │                                                            │
                    │  ┌──────────────────────────────────────────────────────┐  │
                    │  │  Vercel-hosted mirror (nightowl.vercel.app)          │  │
                    │  │  Same web-dashboard React build, DEMO MODE:          │  │
                    │  │  - Empty IndexedDB in vercel.app origin              │  │
                    │  │  - "Import JSON" button loads user's exported data   │  │
                    │  │  - No access to the extension's IndexedDB (diff. origin)│
                    │  └──────────────────────────────────────────────────────┘  │
                    └────────────────────────────────────────────────────────────┘
```

### 1.2 Authoritative State Boundaries

| State | Source of truth | Where it also appears |
|---|---|---|
| Individual visit rows (`visits`) | `NightOwlDB.visits` (IndexedDB, extension origin) | Nowhere. Never leaves the browser. Never syncs. (C-02) |
| Category overrides (`domainOverrides`) | `NightOwlDB.domainOverrides` | Sync-eligible in V2 (aggregated as part of `WeeklyReport`, not raw). |
| Aggregated weekly report (`weeklyReports`) | `NightOwlDB.weeklyReports` | Only table eligible for Supabase sync in V2. |
| Settings (tracking on/off, first-install date, sync opt-in) | `NightOwlDB.settings` | Mirrored to `chrome.storage.session` for fast SW startup reads. |
| **Popup ephemeral UI state** (which tab is active, hover) | React component state in popup | Nowhere. |
| **Dashboard ephemeral UI state** (selected week, toggle position, filters) | React component state + URL query params | URL enables shareable dashboard-view links (within same install). |

### 1.3 Extension-Bundled Dashboard vs Vercel Dashboard

Per PRD §9.2 (C-18, C-19), there are two hosting modes for the *same* React dashboard build:

| Mode | URL | Data source | Use |
|---|---|---|---|
| **Primary** — extension-bundled | `chrome-extension://<extension-id>/dashboard.html` | Direct Dexie access to `NightOwlDB` (same-origin as extension) | Every real user opens this. Linked from popup's "Open Dashboard" button. |
| **Demo** — Vercel-hosted | `https://nightowl.vercel.app` | Empty IndexedDB in `vercel.app` origin. Populated only via JSON import (the same JSON produced by F-12 export). | Public marketing site; try-before-you-install; share-a-week demo. |

The React build is **byte-identical** in both modes. Mode detection at runtime:

```ts
// packages/web-dashboard/src/lib/hostingMode.ts
export const HOSTING_MODE: 'extension' | 'vercel' =
  window.location.protocol === 'chrome-extension:' || window.location.protocol === 'moz-extension:'
    ? 'extension'
    : 'vercel';
```

Mode gates a small set of behaviors:
- **extension mode:** dashboard reads live from `NightOwlDB`; export button reads live DB and produces JSON; delete button clears live DB.
- **vercel mode:** dashboard shows an "Import JSON" placeholder on first load; export and delete apply only to the imported in-memory copy stored in `nightowl.vercel.app`'s own IndexedDB. A persistent banner reads *"Demo mode — install the extension to track your real browsing."*

---

## 2. Repository Structure Decision

**Decision: Monorepo, pnpm workspaces.**

**Justification:** The three build contexts share types, DB schema, and the classifier. Duplicating these across three repos would guarantee drift (and does, in every project we've seen where this was tried). pnpm workspaces give us:

- Single `pnpm install` bootstraps everything.
- `packages/shared-*` consumed by all apps via workspace protocol (`"nightowl-shared-types": "workspace:*"`).
- Each app has its own `package.json` and its own build/lint/test scripts.
- CI runs `pnpm -r build` to build everything, and per-app tests in parallel.

The monorepo lives in a single GitHub repository: **`nightowl`**.

### 2.1 Full Folder & File Structure

```
nightowl/                                        # Monorepo root
├── .github/
│   └── workflows/
│       └── ci.yml                               # pnpm install → typecheck → lint → test → build all
├── .gitignore
├── .nvmrc                                       # 20.11.0
├── .prettierrc
├── .eslintrc.cjs                                # Root ESLint (TS + React)
├── package.json                                 # Root: workspace config, shared devDeps, root scripts
├── pnpm-workspace.yaml                          # workspaces: apps/*, packages/*
├── pnpm-lock.yaml
├── README.md                                    # Monorepo overview, quickstart, links to Docs 1-6
├── LICENSE                                      # MIT
│
├── docs/                                        # The 6 documents (this repo IS the source of truth)
│   ├── 01-prd.md
│   ├── 02-trd.md
│   ├── 03-app-flow.md
│   ├── 04-ui-ux.md
│   ├── 05-data-schema.md
│   └── 06-implementation-plan.md
│
├── packages/                                    # Shared code — no build output on its own; consumed as source
│   │
│   ├── shared-types/
│   │   ├── package.json                         # name: "nightowl-shared-types"
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts                         # Barrel export
│   │       ├── domain.ts                        # Visit, DomainOverride, WeeklyReport, Settings
│   │       ├── enums.ts                         # TimeWindow, BehaviorCategory, MessageType
│   │       ├── messages.ts                      # MessagePayload discriminated union
│   │       ├── charts.ts                        # HeatmapCell, ShadowScheduleData, ChartDataPoint
│   │       └── sync.ts                          # SyncableReport, SyncStatus (V2 stubs)
│   │
│   ├── shared-db/
│   │   ├── package.json                         # name: "nightowl-shared-db", deps: dexie
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts                         # Barrel export
│   │       ├── database.ts                      # class NightOwlDB extends Dexie
│   │       ├── migrations.ts                    # Version bumps, schema evolution
│   │       ├── queries/
│   │       │   ├── visitsQueries.ts             # getVisitsInRange, getTopDomains, etc.
│   │       │   ├── overridesQueries.ts          # getOverride, setOverride, listOverrides
│   │       │   ├── reportsQueries.ts            # getWeeklyReport, saveWeeklyReport, invalidateWeek
│   │       │   └── settingsQueries.ts           # getSetting, setSetting
│   │       ├── aggregation/
│   │       │   ├── weeklyReport.ts              # buildWeeklyReport(visits) → WeeklyReport
│   │       │   ├── shadowSchedule.ts            # buildShadowScheduleData(visits) → ShadowScheduleData
│   │       │   └── honestVsLinkedIn.ts          # buildHonestData, buildLinkedInData
│   │       ├── retention/
│   │       │   └── autoPurge.ts                 # deleteVisitsOlderThan(days)
│   │       └── storage/
│   │           └── quota.ts                     # navigator.storage.estimate() + warning threshold
│   │
│   ├── shared-classifier/
│   │   ├── package.json                         # name: "nightowl-shared-classifier"
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts
│   │       ├── defaultDomains.ts                # Frozen curated map (30+ domains) — Data Doc §5
│   │       ├── classify.ts                      # classifyDomain(domain, overrides) → BehaviorCategory
│   │       ├── timeWindow.ts                    # bucketTimestamp(ts, tz) → TimeWindow
│   │       └── domainFromUrl.ts                 # extractRegistrableDomain(url) → string
│   │
│   └── shared-tokens/
│       ├── package.json                         # name: "nightowl-shared-tokens"
│       └── src/
│           ├── colors.ts                        # Hex constants (referenced by UI/UX Doc §2)
│           ├── typography.ts                    # Font stacks, scale
│           └── index.ts
│
├── apps/                                        # The three build contexts
│   │
│   ├── extension/                               # The extension bundle (background + popup + bundled dashboard)
│   │   ├── package.json                         # name: "nightowl-extension"
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts                       # Uses vite-plugin-web-extension
│   │   ├── manifest.config.ts                   # Generates manifest.json (see §3.1)
│   │   ├── postcss.config.cjs
│   │   ├── tailwind.config.ts
│   │   ├── public/
│   │   │   ├── icons/
│   │   │   │   ├── icon-16.png
│   │   │   │   ├── icon-32.png
│   │   │   │   ├── icon-48.png
│   │   │   │   └── icon-128.png                 # NightOwl mark
│   │   │   └── (no static HTML; Vite generates)
│   │   ├── src/
│   │   │   ├── background/                      # ─── extension-background context ───
│   │   │   │   ├── index.ts                     # Service worker entry — registers listeners
│   │   │   │   ├── tabTracker.ts                # chrome.tabs.onUpdated / onActivated logic
│   │   │   │   ├── visitWriter.ts               # Debounced writer to NightOwlDB.visits
│   │   │   │   ├── dwellTracker.ts              # Tracks time-on-tab; called by alarm + tab switch
│   │   │   │   ├── alarmHandler.ts              # chrome.alarms.onAlarm (purge, dwell tick, quota check)
│   │   │   │   ├── messageRouter.ts             # chrome.runtime.onMessage — dispatch to handlers
│   │   │   │   ├── incognitoGuard.ts            # Skip tabs where tab.incognito === true
│   │   │   │   ├── sessionState.ts              # chrome.storage.session helpers for SW-warm state
│   │   │   │   ├── handlers/
│   │   │   │   │   ├── getQuickStats.ts         # MSG_GET_QUICK_STATS handler
│   │   │   │   │   ├── setTrackingEnabled.ts    # MSG_SET_TRACKING_ENABLED handler
│   │   │   │   │   ├── openDashboard.ts         # MSG_OPEN_DASHBOARD handler
│   │   │   │   │   ├── exportAllData.ts         # MSG_EXPORT_ALL_DATA handler (F-12)
│   │   │   │   │   ├── deleteAllData.ts         # MSG_DELETE_ALL_DATA handler (F-13)
│   │   │   │   │   └── setDomainOverride.ts     # MSG_SET_DOMAIN_OVERRIDE handler (F-05)
│   │   │   │   └── bootstrap.ts                 # First-install setup (settings row, alarms)
│   │   │   │
│   │   │   ├── popup/                           # ─── extension-popup context ───
│   │   │   │   ├── index.html                   # Vite entry HTML for popup
│   │   │   │   ├── main.tsx                     # React root
│   │   │   │   ├── PopupApp.tsx                 # Top-level component
│   │   │   │   ├── styles.css                   # Tailwind directives
│   │   │   │   ├── components/
│   │   │   │   │   ├── PopupHeader.tsx          # Logo + tracking status dot
│   │   │   │   │   ├── QuickStats.tsx           # Today's top domains, current window
│   │   │   │   │   ├── TrackingToggle.tsx       # On/off switch (F-07)
│   │   │   │   │   ├── OpenDashboardButton.tsx  # Sends MSG_OPEN_DASHBOARD
│   │   │   │   │   ├── WeekSelector.tsx         # Quick this-week / last-week toggle
│   │   │   │   │   ├── PopupFooter.tsx          # Export + Delete + Settings gear
│   │   │   │   │   └── QuotaWarningBanner.tsx   # F-15 warning
│   │   │   │   ├── hooks/
│   │   │   │   │   ├── useQuickStats.ts         # Wraps sendMessage(MSG_GET_QUICK_STATS)
│   │   │   │   │   ├── useTrackingEnabled.ts    # Read/write tracking state
│   │   │   │   │   └── useStorageQuota.ts       # Watches quota; drives QuotaWarningBanner
│   │   │   │   └── lib/
│   │   │   │       └── sendMessage.ts           # Typed chrome.runtime.sendMessage wrapper
│   │   │   │
│   │   │   ├── extension-dashboard/             # ─── web-dashboard bundled INTO extension ───
│   │   │   │   ├── index.html                   # Vite entry — imports @/dashboard/main.tsx
│   │   │   │   └── main.tsx                     # Same as apps/web-dashboard entry
│   │   │   │                                    # (points at ../../packages/web-dashboard-src via alias)
│   │   │   │
│   │   │   └── shared-ext/
│   │   │       ├── constants.ts                 # ALARM_NAMES, STORAGE_KEYS, DEBOUNCE_MS
│   │   │       └── types.ts                     # Extension-only types (SessionState, etc.)
│   │   │
│   │   └── tests/
│   │       ├── unit/
│   │       │   ├── tabTracker.test.ts           # Vitest — mocks chrome.*
│   │       │   ├── visitWriter.test.ts          # Vitest — mocks Dexie
│   │       │   ├── incognitoGuard.test.ts
│   │       │   └── messageRouter.test.ts
│   │       └── integration/
│   │           └── end-to-end-track.test.ts     # Simulates onUpdated event → verifies DB write
│   │
│   ├── web-dashboard/                           # ─── web-dashboard context (Vercel build) ───
│   │   ├── package.json                         # name: "nightowl-web-dashboard"
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts                       # Standard Vite + React
│   │   ├── postcss.config.cjs
│   │   ├── tailwind.config.ts
│   │   ├── vercel.json                          # SPA rewrite → index.html
│   │   ├── index.html
│   │   ├── public/
│   │   │   ├── favicon.svg
│   │   │   ├── og-image.png
│   │   │   └── robots.txt
│   │   ├── src/
│   │   │   ├── main.tsx                         # React root (also imported by extension-dashboard)
│   │   │   ├── DashboardApp.tsx                 # Top-level with router
│   │   │   ├── index.css                        # Tailwind + tokens (imports from shared-tokens)
│   │   │   ├── routes/
│   │   │   │   ├── ShadowScheduleRoute.tsx      # '/' (default)
│   │   │   │   ├── WeekReportRoute.tsx          # '/week/:weekId'
│   │   │   │   ├── DomainsRoute.tsx             # '/domains'
│   │   │   │   ├── SettingsRoute.tsx            # '/settings'
│   │   │   │   ├── ImportRoute.tsx              # '/import' (vercel mode only)
│   │   │   │   └── NotFoundRoute.tsx
│   │   │   ├── components/
│   │   │   │   ├── layout/
│   │   │   │   │   ├── AppShell.tsx
│   │   │   │   │   ├── TopBar.tsx
│   │   │   │   │   ├── Sidebar.tsx              # (Only on lg+ screens)
│   │   │   │   │   └── VercelDemoBanner.tsx     # Only in HOSTING_MODE === 'vercel'
│   │   │   │   ├── shadow/
│   │   │   │   │   ├── ShadowSchedule.tsx       # Orchestrator (side-by-side wrapper)
│   │   │   │   │   ├── HeatmapDay.tsx           # D3 heatmap — Day Self
│   │   │   │   │   ├── HeatmapNight.tsx         # D3 heatmap — Night Self
│   │   │   │   │   ├── HeatmapCell.tsx          # Individual cell (React, styled via D3 scales)
│   │   │   │   │   ├── HeatmapTooltip.tsx       # Hover tooltip (domain list, category split)
│   │   │   │   │   └── HeatmapLegend.tsx        # Category color legend
│   │   │   │   ├── honest/
│   │   │   │   │   ├── HonestLinkedInToggle.tsx # The signature toggle
│   │   │   │   │   ├── LinkedInView.tsx         # Resume-shaped Productive-only summary
│   │   │   │   │   └── HonestView.tsx           # Full split
│   │   │   │   ├── report/
│   │   │   │   │   ├── WeeklyReport.tsx         # Aggregates card
│   │   │   │   │   ├── CategorySplitCard.tsx    # % Productive/Exploratory/Escapist
│   │   │   │   │   ├── TopDomainsCard.tsx
│   │   │   │   │   └── TimeWindowCard.tsx       # Time-per-window mini-chart
│   │   │   │   ├── domains/
│   │   │   │   │   ├── DomainList.tsx           # Paginated + sortable
│   │   │   │   │   ├── DomainRow.tsx
│   │   │   │   │   ├── DomainCategoryBadge.tsx  # Pill; clickable → CategoryOverrideModal
│   │   │   │   │   └── CategoryOverrideModal.tsx # F-05 override UI
│   │   │   │   ├── data/
│   │   │   │   │   ├── ExportButton.tsx         # F-12
│   │   │   │   │   ├── DeleteDataButton.tsx     # F-13
│   │   │   │   │   └── DeleteConfirmModal.tsx   # Type "DELETE"
│   │   │   │   ├── filters/
│   │   │   │   │   ├── WeekPicker.tsx
│   │   │   │   │   └── TimeWindowFilter.tsx
│   │   │   │   ├── sync/
│   │   │   │   │   └── SyncStatusBanner.tsx     # V2 — placeholder in MVP
│   │   │   │   ├── feedback/
│   │   │   │   │   ├── LoadingState.tsx
│   │   │   │   │   ├── EmptyState.tsx           # "No data yet — browse some sites first"
│   │   │   │   │   ├── ErrorState.tsx
│   │   │   │   │   └── QuotaWarningBanner.tsx
│   │   │   │   └── ui/                          # Design-system primitives
│   │   │   │       ├── Button.tsx
│   │   │   │       ├── IconButton.tsx
│   │   │   │       ├── Card.tsx
│   │   │   │       ├── Badge.tsx
│   │   │   │       ├── Modal.tsx
│   │   │   │       ├── Toggle.tsx
│   │   │   │       ├── Input.tsx
│   │   │   │       ├── Spinner.tsx
│   │   │   │       ├── Icon.tsx                 # Lucide wrapper
│   │   │   │       └── Tooltip.tsx
│   │   │   ├── charts/
│   │   │   │   ├── d3/
│   │   │   │   │   ├── heatmapScales.ts         # scaleBand, scaleLinear, colorScale
│   │   │   │   │   ├── heatmapAxes.ts           # Axis renderers
│   │   │   │   │   ├── colorMap.ts              # Category→color, TimeWindow→color
│   │   │   │   │   └── buildHeatmap.ts          # Pure fn: cells + scales → SVG mutation
│   │   │   │   ├── hooks/
│   │   │   │   │   └── useHeatmapDimensions.ts  # Responsive sizing
│   │   │   │   └── transforms/
│   │   │   │       ├── toHeatmapCells.ts        # Visit[] → HeatmapCell[]
│   │   │   │       └── toHonestLinkedInData.ts  # WeeklyReport → 2 views
│   │   │   ├── state/
│   │   │   │   ├── DashboardStateContext.tsx    # Current week, toggle, filters
│   │   │   │   ├── reducer.ts
│   │   │   │   └── useDashboardState.ts
│   │   │   ├── hooks/
│   │   │   │   ├── useCurrentWeekReport.ts      # Fetches from DB, invalidates on visit
│   │   │   │   ├── useShadowScheduleData.ts
│   │   │   │   ├── useDomains.ts
│   │   │   │   ├── useHostingMode.ts            # Reads HOSTING_MODE constant
│   │   │   │   ├── useIsExtensionOrigin.ts
│   │   │   │   └── useMediaQuery.ts
│   │   │   ├── lib/
│   │   │   │   ├── hostingMode.ts               # See §1.3
│   │   │   │   ├── downloadJson.ts              # F-12 blob-download helper
│   │   │   │   ├── importJson.ts                # Vercel-mode JSON reader
│   │   │   │   ├── copy.ts                      # All UI microcopy (UI/UX Doc §12)
│   │   │   │   ├── env.ts                       # Zod-validated import.meta.env
│   │   │   │   ├── utils.ts                     # cn(), clamp, formatDate, etc.
│   │   │   │   └── constants.ts                 # Mirrors shared constants needed at UI
│   │   │   ├── styles/
│   │   │   │   ├── tokens.css                   # CSS custom properties (UI/UX §2)
│   │   │   │   └── animations.css
│   │   │   └── types/                           # Re-exports from shared-types
│   │   │       └── index.ts
│   │   └── tests/
│   │       ├── unit/
│   │       │   ├── transforms.test.ts
│   │       │   ├── colorMap.test.ts
│   │       │   └── reducer.test.ts
│   │       ├── integration/
│   │       │   └── dashboard-render.test.ts     # Full component tree w/ mocked DB
│   │       └── e2e/
│   │           ├── shadow-schedule.spec.ts      # Playwright, vercel-mode with imported JSON
│   │           ├── export.spec.ts
│   │           └── delete.spec.ts
│   │
│   └── docs-site/                               # (Empty in MVP — reserved for future landing page)
│       └── .gitkeep
│
└── tools/                                       # Root-level scripts
    ├── seed-fixture-data.ts                     # Generate a sample JSON export for demos/tests
    ├── build-extension-zip.ts                   # Post-build: package apps/extension/dist → nightowl-<ver>.zip
    └── verify-manifest.ts                       # Sanity check the generated manifest.json
```

### 2.2 Package Dependency Graph

```
apps/extension                    apps/web-dashboard
       │                                  │
       ├──▶ nightowl-shared-types ◀──────┤
       ├──▶ nightowl-shared-db    ◀──────┤
       ├──▶ nightowl-shared-classifier ◀─┤
       └──▶ nightowl-shared-tokens  ◀────┘
```

All shared packages are **source-consumed** (not published to npm; not pre-built). Each app's Vite/tsconfig resolves them via workspace paths. This means:

- No `dist/` in `packages/*` — TypeScript is compiled once by the consuming app.
- Type checking runs at the app level; each app's `tsc --noEmit` covers the transitive shared code.
- Faster local development — a change in `packages/shared-types/` is instantly visible in both apps' Vite dev servers.

### 2.3 Root `package.json` Scripts

```json
{
  "name": "nightowl",
  "private": true,
  "packageManager": "pnpm@9.0.0",
  "engines": { "node": ">=20.11.0" },
  "scripts": {
    "dev:extension": "pnpm --filter nightowl-extension dev",
    "dev:dashboard": "pnpm --filter nightowl-web-dashboard dev",
    "build:extension": "pnpm --filter nightowl-extension build && node tools/build-extension-zip.ts",
    "build:dashboard": "pnpm --filter nightowl-web-dashboard build",
    "build:all": "pnpm -r build && node tools/build-extension-zip.ts",
    "typecheck": "pnpm -r typecheck",
    "lint": "pnpm -r lint",
    "test": "pnpm -r test",
    "test:e2e": "pnpm --filter nightowl-web-dashboard test:e2e",
    "seed": "tsx tools/seed-fixture-data.ts"
  }
}
```

---

## 3. Manifest V3 Architecture Deep Dive

### 3.1 `manifest.json` Structure

Generated at build time by `apps/extension/manifest.config.ts` (Vite plugin injects it). The canonical shape:

```json
{
  "manifest_version": 3,
  "name": "NightOwl",
  "short_name": "NightOwl",
  "version": "1.0.0",
  "description": "A private mirror for the two people who share your browser. Tracks browsing patterns locally. No data ever leaves your device.",

  "permissions": [
    "tabs",
    "storage",
    "alarms",
    "unlimitedStorage"
  ],
  "host_permissions": [],

  "background": {
    "service_worker": "src/background/index.ts",
    "type": "module"
  },

  "action": {
    "default_title": "NightOwl",
    "default_popup": "src/popup/index.html",
    "default_icon": {
      "16": "icons/icon-16.png",
      "32": "icons/icon-32.png",
      "48": "icons/icon-48.png"
    }
  },

  "icons": {
    "16": "icons/icon-16.png",
    "32": "icons/icon-32.png",
    "48": "icons/icon-48.png",
    "128": "icons/icon-128.png"
  },

  "web_accessible_resources": [
    {
      "resources": ["src/extension-dashboard/index.html", "assets/*"],
      "matches": ["<all_urls>"]
    }
  ],

  "content_security_policy": {
    "extension_pages": "script-src 'self'; object-src 'self'; base-uri 'self'; frame-ancestors 'none';"
  },

  "browser_specific_settings": {
    "gecko": {
      "id": "nightowl@nightowl.local",
      "strict_min_version": "115.0"
    }
  }
}
```

**Permission justifications** (for AMO submission, Doc 6 §9):

| Permission | Why we need it |
|---|---|
| `tabs` | Read `tab.url` on `chrome.tabs.onUpdated` to derive the registrable domain. We do not use `activeTab` because that only exposes URLs when the user clicks the extension. |
| `storage` | Persist `settings` row in `chrome.storage.local` (mirror of `NightOwlDB.settings` for fast SW-boot reads) and `chrome.storage.session` (SW warm state). |
| `alarms` | Fire every 5 minutes to (a) capture long-dwell tabs, (b) run daily auto-purge (F-14), (c) check quota (F-15). |
| `unlimitedStorage` | IndexedDB visits data can accumulate; without this flag, Chrome caps origin at ~10% of free disk. Doesn't grant new *powers*, just removes the cap. |

**Notably absent:**
- No `host_permissions`. We don't need to inject scripts or read cross-origin resources.
- No `activeTab`.
- No `webNavigation`. `chrome.tabs.onUpdated` is sufficient and lower-privilege.
- No `history`. We build our own history in IndexedDB.
- No `identity`, `webRequest`, `cookies`, `bookmarks`, `downloads`, `notifications`.

### 3.2 Service Worker Lifecycle (the whole R-01 story)

Per PRD R-01 and C-13: MV3 service workers are terminated after ~30 s of inactivity. Every architectural decision below flows from this.

**Rule 1: Everything is event-driven, no in-memory state that matters.**

The service worker registers exactly these listeners at top-level:

```ts
// apps/extension/src/background/index.ts
import { onTabUpdated, onTabActivated, onTabRemoved } from './tabTracker';
import { onAlarm } from './alarmHandler';
import { onMessage } from './messageRouter';
import { onInstalled } from './bootstrap';

// Registrations MUST be at top-level so they persist across SW wake cycles.
chrome.runtime.onInstalled.addListener(onInstalled);
chrome.tabs.onUpdated.addListener(onTabUpdated);
chrome.tabs.onActivated.addListener(onTabActivated);
chrome.tabs.onRemoved.addListener(onTabRemoved);
chrome.alarms.onAlarm.addListener(onAlarm);
chrome.runtime.onMessage.addListener(onMessage);
```

Every handler is **self-contained**:
1. Re-read any needed state from persistent storage (`chrome.storage.session` or IndexedDB).
2. Do its work.
3. Write results to IndexedDB / `chrome.storage.session`.
4. Return.

**Rule 2: Long-running state is persisted, not held.**

The only state we need across events is:
- The currently-active tab's URL + start-of-dwell timestamp — kept in `chrome.storage.session` (survives SW restart within the browser session; cleared on browser restart).
- Tracking enabled/disabled — kept in `chrome.storage.local` AND `NightOwlDB.settings`; read at every write.

```ts
// apps/extension/src/background/sessionState.ts
interface ActiveDwellState {
  tabId: number;
  domain: string;
  fullUrl: string;      // Kept only in session storage, never persisted to IndexedDB per C-06
  windowId: number;
  startedAt: number;    // Epoch ms
  isIncognito: boolean;
}
const KEY = 'activeDwell';

export async function getActiveDwell(): Promise<ActiveDwellState | null> {
  const res = await chrome.storage.session.get(KEY);
  return res[KEY] ?? null;
}
export async function setActiveDwell(state: ActiveDwellState | null): Promise<void> {
  if (state === null) await chrome.storage.session.remove(KEY);
  else await chrome.storage.session.set({ [KEY]: state });
}
```

Note: `fullUrl` in `ActiveDwellState` is a live in-session value only. It's used by the popup's "Currently on: <domain>" display via a message. It is **never** written to the `visits` table — only the registrable domain reaches persistent storage.

**Rule 3: Alarms compensate for silence.**

Register two alarms in the `onInstalled` handler:

| Alarm name | Period | Purpose |
|---|---|---|
| `ALARM_DWELL_TICK` | 1 minute | Wake SW; if there's an active dwell in session state, write a partial dwell record and reset the timer. Prevents losing 30+ min of dwell on a single tab. |
| `ALARM_DAILY_MAINTENANCE` | 24 hours (fires at ~03:00 local) | Run F-14 auto-purge; run F-15 quota check; regenerate any dirty weekly reports. |

```ts
// apps/extension/src/background/bootstrap.ts
export function onInstalled(): void {
  chrome.alarms.create('ALARM_DWELL_TICK', { periodInMinutes: 1 });
  chrome.alarms.create('ALARM_DAILY_MAINTENANCE', { periodInMinutes: 24 * 60 });
  // First-install: seed settings row
  seedFirstInstallSettings();
}
```

### 3.3 URL Tracking Pipeline

**Entry points** (in order of ideal signal quality):

1. `chrome.tabs.onUpdated(tabId, changeInfo, tab)` when `changeInfo.status === 'complete'` and `changeInfo.url` is set — the primary trigger. Fired when navigation completes.
2. `chrome.tabs.onActivated({tabId, windowId})` — user switches tabs. We close the previous dwell (if any) and open a new one.
3. `chrome.tabs.onRemoved(tabId)` — tab closed. Close any active dwell.
4. `chrome.alarms.onAlarm(ALARM_DWELL_TICK)` — periodic tick; if active dwell exceeds 1 minute since last write, emit a partial record.

**The pipeline** (per event):

```
onTabUpdated(tabId, changeInfo, tab)
  │
  ├─ if changeInfo.status !== 'complete' OR !changeInfo.url  →  return
  ├─ if tab.incognito === true                                →  return (C-07, F-08)
  ├─ if !isTrackingEnabled()                                  →  return (F-07)
  │
  ├─ Close any existing dwell for this tabId
  │     (write partial visit record if dwell > MIN_DWELL_MS)
  │
  ├─ domain = extractRegistrableDomain(tab.url)
  ├─ if domain is blacklisted (chrome://, about:, moz-ext://) →  return
  │
  ├─ Open new dwell:
  │     setActiveDwell({ tabId, domain, fullUrl: tab.url, windowId, startedAt: now, isIncognito: false })
  │
  └─ Write immediate arrival record:
        NightOwlDB.visits.add({
          domain,
          timestamp: now,
          duration: 0,          // Updated on close
          timeWindow: bucketTimestamp(now, localTz),
          category: classifyDomain(domain, overrides),
          isOverridden: !!overrides[domain]
        })
```

**Debouncing:** `onTabUpdated` can fire multiple times per navigation (loading → complete). We only act when `changeInfo.status === 'complete'` AND `changeInfo.url` is present, which conservatively fires once per real navigation. No debouncing needed.

**Rapid-fire protection:** If the same tab emits the same domain within `MIN_INTER_VISIT_MS = 2000`, the second event is dropped (protects against SPA redirect chains that fire multiple `onUpdated` events for the same effective page).

### 3.4 Content Scripts — Why We Don't Use Them

**We deliberately do not ship any content scripts in MVP.** Per C-05, our tracking granularity is domain + timestamp + dwell — all obtainable via `chrome.tabs.*` events without ever touching page DOM.

Consequences of this decision (all positive):

- **Zero permission scope** on page content. `host_permissions: []`. This is a huge signal in permission-dialog trust.
- **No content-script injection latency** on every page load.
- **No CSP conflicts** with target pages.
- **Trivial to prove privacy** in listing copy: "NightOwl never reads the content of any page you visit."

If V2 needs richer signals (e.g., page-title-based classification), we'd add a narrowly-scoped `activeTab`-permission content script that runs on user click only.

### 3.5 Extension Popup Constraints

- **Fixed dimensions:** 400 px width × 560 px height. Set via `body { width: 400px; height: 560px; }` in `popup/styles.css`. Chrome/Firefox render popups at declared size.
- **Popup lifecycle:** Popup React tree mounts on toolbar-icon click, unmounts on close (click outside or Esc). All state is ephemeral. Any state that must persist is written to IndexedDB or `chrome.storage.local`.
- **No React Router in popup.** A single `<PopupApp/>` with local view state is sufficient. Popups are single-purpose.
- **Popup can't directly access `chrome.tabs.*`** in some cases without extra permission, but since we already have `tabs`, we can. The popup uses this only to display "Currently on: <domain>".
- **Popup ↔ Background messaging:** All heavy operations (export, delete, get quick stats) are `chrome.runtime.sendMessage`-driven so the popup does not directly write to IndexedDB. This keeps the popup a thin view layer.
- **Note on Dexie in popup:** For read-only queries where the SW-round-trip is overkill (e.g., subscribing to the tracking-toggle state), the popup can open its own Dexie connection to `NightOwlDB` — Dexie handles concurrent connections cleanly (IndexedDB is multi-connection safe). We use this only for reads. All writes go through the background via messages.

### 3.6 Popup ↔ Background ↔ Dashboard Communication

Three communication channels exist:

| Channel | Direction | Mechanism |
|---|---|---|
| **A** — Popup → Background | `chrome.runtime.sendMessage(msg)` → async `Promise<Response>` | Handled by `messageRouter.ts` |
| **B** — Dashboard → Background | Same as A (extension-bundled dashboard has same-origin access to `chrome.runtime`) | Same handler |
| **C** — Background → Popup / Dashboard | `chrome.runtime.sendMessage(msg)` from SW → any open extension surface with a listener | Rare; used for "settings changed" broadcasts |

**Vercel-hosted dashboard has no channels available** — it lives in a different origin. It reads only its own IndexedDB (populated by JSON import).

All messages use a strictly-typed discriminated union. See Data Doc §6 for the full `MessageType` enum and `MessagePayload` union definition. Every message has:

```ts
interface Message<T extends MessageType> {
  type: T;
  payload: MessagePayloadMap[T];
}
interface Response<T extends MessageType> {
  ok: boolean;
  data?: MessageResponseMap[T];
  error?: { code: string; message: string };
}
```

The handler contract (from the service worker):

```ts
// apps/extension/src/background/messageRouter.ts
export function onMessage(msg: unknown, _sender: chrome.runtime.MessageSender, sendResponse: (r: unknown) => void): boolean {
  handleAsync(msg).then(sendResponse).catch(err =>
    sendResponse({ ok: false, error: { code: 'INTERNAL', message: String(err) } })
  );
  return true;  // Keep the message channel open for async response
}
```

---

## 4. IndexedDB Schema (Reference)

The complete Dexie.js class definition with tables, indexes, versioning, and all queries lives in **Data Doc §1 & §2**. This TRD references tables by name; it does not duplicate the schema.

Summary for TRD context:

| Table | Rows | Primary key | Notable indexes |
|---|---|---|---|
| `visits` | one per navigation completion + one per dwell tick | `++id` (auto-inc) | `timestamp`, `domain`, `[domain+timestamp]`, `timeWindow`, `category` |
| `domainOverrides` | one per user override | `domain` | none needed |
| `weeklyReports` | one per ISO week per user | `weekStartDate` (YYYY-MM-DD string) | none needed |
| `settings` | one row per setting | `key` (string) | none needed |

Retention: `visits` older than 90 days deleted by `ALARM_DAILY_MAINTENANCE`. `weeklyReports` retained indefinitely.

---

## 5. Domain Classification System

Full curated 30+ domain list and the exact `classifyDomain` function live in **Data Doc §5**. This TRD specifies the *system architecture* around it:

### 5.1 Classification Sources (priority order)

1. **User override** (`NightOwlDB.domainOverrides[domain]`) — highest priority.
2. **Default map** (`packages/shared-classifier/src/defaultDomains.ts`) — hardcoded, curated.
3. **Fallback:** `EXPLORATORY` for any domain not in override or default map.

### 5.2 The Classifier Function

```ts
// packages/shared-classifier/src/classify.ts
import type { BehaviorCategory } from 'nightowl-shared-types';
import { DEFAULT_DOMAIN_MAP } from './defaultDomains';

export function classifyDomain(
  domain: string,
  overrides: Record<string, BehaviorCategory>
): { category: BehaviorCategory; isOverridden: boolean } {
  if (overrides[domain]) return { category: overrides[domain], isOverridden: true };
  if (DEFAULT_DOMAIN_MAP[domain]) return { category: DEFAULT_DOMAIN_MAP[domain], isOverridden: false };
  return { category: 'EXPLORATORY', isOverridden: false };
}
```

### 5.3 Registrable-Domain Extraction

We store only the **registrable domain** (e-TLD+1), per C-06.

```ts
// packages/shared-classifier/src/domainFromUrl.ts
export function extractRegistrableDomain(url: string): string | null {
  try {
    const u = new URL(url);
    if (!['http:', 'https:'].includes(u.protocol)) return null;
    // Simple heuristic: last two labels for most cases; special-case UK/JP/etc. via a static list.
    return normalizeRegistrable(u.hostname);
  } catch { return null; }
}
```

For MVP simplicity we ship a **small hand-rolled e-TLD list** (`~200 entries`) covering the top ccTLDs (`.co.uk`, `.com.au`, `.co.jp`, `.com.br`, etc.). We do **not** ship the full Public Suffix List (~200 KB) because bundle size matters (C-15). If a user reports a domain that misclassifies to the wrong label, we can add the e-TLD in a patch release.

Blacklisted URL schemes / prefixes (never written to `visits`):

- `chrome://*`, `chrome-extension://*`, `about:*`, `moz-extension://*`, `edge://*`, `brave://*`
- `file://*`
- Localhost hostnames: `localhost`, `127.0.0.1`, `0.0.0.0`, `*.local`, `*.internal`

### 5.4 Override UI Contract

- User clicks a `DomainCategoryBadge` in the dashboard → `CategoryOverrideModal` opens with three radio options + "Reset to default".
- On save, dashboard sends `MSG_SET_DOMAIN_OVERRIDE` to background.
- Background writes to `domainOverrides` table.
- Background sends `MSG_SETTINGS_CHANGED` broadcast; open dashboards re-invalidate current-week report.
- Note: existing `visits` rows are **not rewritten**. Instead, all read queries in `packages/shared-db/src/queries/*` call `classifyDomain(row.domain, overrides)` at read time, so the override applies retroactively without a data migration.

---

## 6. D3.js Visualization Specifications

D3 is used **only** in `web-dashboard` (not popup — C-15 bundle size). The dashboard imports specific D3 modules (`d3-scale`, `d3-axis`, `d3-selection`, `d3-array`, `d3-time`) rather than the monolithic `d3` package. Tree-shaken bundle target: < 30 KB gzipped.

### 6.1 The Shadow Schedule (F-09)

**Data shape** (produced by `buildShadowScheduleData` in `packages/shared-db/src/aggregation/shadowSchedule.ts`):

```ts
export interface ShadowScheduleData {
  weekStartDate: string;    // 'YYYY-MM-DD' (Monday)
  weekEndDate: string;
  daySelf: HeatmapMatrix;   // Morning + Afternoon visits aggregated
  nightSelf: HeatmapMatrix; // Evening + Night visits aggregated
}

export interface HeatmapMatrix {
  cells: HeatmapCell[];     // 7 days × 12 hours = 84 cells for daySelf; same for nightSelf
  categoryTotals: Record<BehaviorCategory, number>;
  topDomains: DomainStat[];
}

export interface HeatmapCell {
  dayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6;   // 0 = Monday (ISO)
  hourOfDay: number;                       // 6..17 for daySelf, 18..23 + 0..5 for nightSelf
  totalDurationMs: number;
  visitCount: number;
  dominantCategory: BehaviorCategory | null;   // null if 0 visits
  categorySplit: Record<BehaviorCategory, number>;   // Duration in ms per category
  topDomainsInCell: DomainStat[];          // Top 3
}

export interface DomainStat {
  domain: string;
  durationMs: number;
  visitCount: number;
  category: BehaviorCategory;
}
```

**Chart layout** (spec in UI/UX Doc §5.6):
- Two side-by-side SVGs, `<HeatmapDay/>` and `<HeatmapNight/>`.
- Each SVG: viewBox `0 0 480 320`.
- Grid: 7 columns (days) × 12 rows (hours for day: 6–17; for night: 18–23 then 0–5).
- Cell size: 60 × 22 px with 2 px padding.
- Color scale: `d3.scaleSequential(d3.interpolateInferno)` mapped to `totalDurationMs` OR category color when `dominantCategory` is strong (`>= 60%` of cell's duration).
- Axes: day labels (M T W T F S S) on the x; hour labels on the y (every 3 hours).
- Tooltip on hover: shows `topDomainsInCell` (top 3), `categorySplit` as a mini bar, total duration formatted as "1h 12m".

### 6.2 Honest vs. LinkedIn Toggle (F-10)

**Data shape:**

```ts
export interface HonestVsLinkedInData {
  honest: {
    categorySplit: Record<BehaviorCategory, number>;    // Duration ms per category
    topDomainsByCategory: Record<BehaviorCategory, DomainStat[]>;
    totalTimeMs: number;
  };
  linkedIn: {
    // Only Productive visits, framed as achievements
    productiveTimeMs: number;
    productiveDomains: DomainStat[];
    // A short narrative-string list ready for display
    achievementBlurbs: string[];   // e.g., "Spent 4h 20m on github.com", "Deep-dived stackoverflow.com"
  };
  gap: {
    // Computed contrast
    percentEscapist: number;       // % of total time spent on Escapist
    percentProductive: number;
    percentExploratory: number;
    honestHours: number;
    linkedInHours: number;
  };
}
```

**UI transformation on toggle** (per UI/UX Doc §5.7):
- **LinkedIn view:** Renders `<LinkedInView/>` — a resume-styled card layout with `achievementBlurbs` as bullet points. Only Productive domains and time are visible. Muted color palette (grayscale + one accent).
- **Honest view:** Renders `<HonestView/>` — three columns (Productive / Exploratory / Escapist) with bar-length proportional to category time; top domains listed per column with realistic time totals. Full category color palette.
- Transition: 300 ms opacity crossfade + 8 px translateY per Framer Motion.

### 6.3 Weekly Report Card (F-11)

**Data shape:**

```ts
export interface WeeklyReport {
  id?: number;
  weekStartDate: string;         // 'YYYY-MM-DD' (Monday)
  weekEndDate: string;           // 'YYYY-MM-DD' (Sunday)
  generatedAt: number;           // Epoch ms
  totalVisits: number;
  totalDurationMs: number;
  categoryTotals: Record<BehaviorCategory, number>;      // Duration ms per category
  timeWindowTotals: Record<TimeWindow, number>;          // Duration ms per window
  topDomainsPerWindow: Record<TimeWindow, DomainStat[]>; // Top 5 per window
  topDomainsOverall: DomainStat[];                        // Top 10
  daySelfNightSelfSplit: {
    daySelfDurationMs: number;    // Morning + Afternoon
    nightSelfDurationMs: number;  // Evening + Night
    ratioDayToNight: number;      // day / (day + night)
  };
  honestVsLinkedIn: HonestVsLinkedInData;
}
```

Cached in `weeklyReports` table. Regeneration is dirty-flag driven: on every `visits.add()`, the current week's report is marked stale by clearing that week's row.

### 6.4 Performance Budget

| Operation | Target |
|---|---|
| `buildWeeklyReport(visits)` — pure aggregation on ~5,000 visits | ≤ 200 ms on M1 |
| First D3 render of Shadow Schedule | ≤ 500 ms |
| Toggle Honest ↔ LinkedIn | ≤ 100 ms transition + re-render |
| Full dashboard TTI on cached report | ≤ 2 s (PRD F-11 NFR) |

---

## 7. Supabase Optional Sync (V2)

**Not implemented in MVP.** MVP ships with the sync UI stubbed (`<SyncStatusBanner/>` displays "Sync unavailable in this version" if a user opens `/settings`). V2 architecture spec here for completeness so the MVP schema doesn't paint us into a corner.

### 7.1 Auth Flow

- Supabase Auth: email/password + Google OAuth.
- Auth state stored in `chrome.storage.local` (encrypted at rest by browser).
- Sync toggle is off by default. Users opt in from Settings.

### 7.2 What Syncs (and What Never Does)

| Data | Syncs? | Rationale |
|---|---|---|
| `visits` (raw) | **Never** | C-01, C-02 — non-negotiable |
| `domainOverrides` | Yes (V2) | Small; portable across devices |
| `weeklyReports` | Yes (V2) | Aggregated; primary sync content |
| `settings` (except auth) | Yes (V2) | Small |
| Auth session | Local only | Standard Supabase pattern |

### 7.3 Sync Trigger

- **Manual push:** User clicks "Sync now" in Settings. Uploads all local `weeklyReports` newer than `lastSyncedAt`.
- **Manual pull:** User clicks "Refresh from cloud." Downloads all reports newer than local; merges by `weekStartDate` (server wins on ties).
- **No automatic background sync in V2.** Auto-sync would require the SW to make network requests, which reintroduces the surveillance concern MVP is designed against.

### 7.4 Supabase Schema (V2)

```sql
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.synced_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  week_start_date date not null,
  week_end_date date not null,
  report_data jsonb not null,        -- WeeklyReport minus PII; validated by check constraint
  generated_at timestamptz not null,
  synced_at timestamptz not null default now(),
  unique (user_id, week_start_date)
);

alter table public.synced_reports enable row level security;
create policy "Users can read their own reports"
  on public.synced_reports for select using (auth.uid() = user_id);
create policy "Users can insert their own reports"
  on public.synced_reports for insert with check (auth.uid() = user_id);
create policy "Users can update their own reports"
  on public.synced_reports for update using (auth.uid() = user_id);
create policy "Users can delete their own reports"
  on public.synced_reports for delete using (auth.uid() = user_id);
```

Type shape:

```ts
// packages/shared-types/src/sync.ts
export interface SyncableReport {
  weekStartDate: string;
  weekEndDate: string;
  reportData: WeeklyReport;
  generatedAt: number;
}
export type SyncStatus =
  | { state: 'disabled' }
  | { state: 'idle'; lastSyncedAt: number | null }
  | { state: 'syncing'; direction: 'push' | 'pull' }
  | { state: 'error'; message: string; lastSyncedAt: number | null };
```

### 7.5 Local-only vs Synced Mode Detection

```ts
// packages/web-dashboard/src/hooks/useSyncStatus.ts
const settings = useSettings();
const isSyncEnabled = settings.syncEnabled === true && settings.supabaseSessionExists === true;
// Dashboard shows the SyncStatusBanner only if isSyncEnabled === true.
```

Sync is fully MVP-invisible: a user who never touches Settings has no sign that Supabase exists.

---

## 8. Environment Variables

### 8.1 `apps/extension/` — none in MVP

The extension has no environment variables. Everything (default classifier map, alarm periods, retention days) is compile-time constant. This is important: an extension with runtime env vars is harder to review and audit.

### 8.2 `apps/web-dashboard/` (MVP)

```
# .env.example (committed)
VITE_PUBLIC_APP_URL=https://nightowl.vercel.app
```

| Variable | Required | Where to obtain | Purpose |
|---|---|---|---|
| `VITE_PUBLIC_APP_URL` | yes | Prod: your Vercel URL. Dev: `http://localhost:5173` | Used for OG meta tags and (in Vercel demo mode) canonical URL. |

### 8.3 `apps/web-dashboard/` (V2, when Supabase sync ships)

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

MVP does not read these; if unset the sync UI shows "Sync unavailable."

### 8.4 Env validation

```ts
// apps/web-dashboard/src/lib/env.ts
import { z } from 'zod';
const Schema = z.object({
  VITE_PUBLIC_APP_URL: z.string().url(),
  VITE_SUPABASE_URL: z.string().url().optional(),
  VITE_SUPABASE_ANON_KEY: z.string().min(1).optional(),
});
export const env = Schema.parse(import.meta.env);
```

---

## 9. Performance Requirements

Per PRD C-11 and F-11:

| Operation | Target | Notes |
|---|---|---|
| **Extension-added latency per page load** | **< 5 ms** | `onTabUpdated` handler completes in < 5 ms including Dexie write. Verified via `performance.now()` bracketing. |
| Service worker cold-start on `onTabUpdated` | < 50 ms | Includes SW wake + code load + first Dexie op. Not user-visible. |
| Popup open → first paint | < 250 ms | Loads deferred data async after paint. |
| Popup quick stats render | < 400 ms | Includes 1 message roundtrip to SW + Dexie query. |
| Dashboard TTI (cached report) | < 2 s | PRD F-11 NFR. |
| Dashboard TTI (uncached — needs `buildWeeklyReport`) | < 3 s | Aggregation ≤ 200 ms + D3 render ≤ 500 ms + hydration. |
| Toggle Honest ↔ LinkedIn | < 100 ms + fade | React state change + Framer transition. |
| Category override → re-render | < 500 ms | Includes SW message roundtrip + report invalidation + re-fetch. |
| JSON export (F-12) — 90 days data | < 3 s | Includes Dexie full-table read + JSON serialize + blob download trigger. |
| Full delete (F-13) — 90 days data | < 2 s | Dexie `db.delete()` + confirmation. |

### 9.1 Bundle Size Budget

| Artifact | Target (gzipped) |
|---|---|
| Extension `.zip` total | < 2 MB |
| `background/index.ts` bundled | < 80 KB |
| `popup/main.tsx` bundled (excluding Tailwind CSS) | < 120 KB |
| `extension-dashboard/main.tsx` bundled | < 250 KB |
| Vercel dashboard bundled | < 250 KB |
| D3 modules used | < 30 KB (via per-module imports) |
| Dexie.js | ~24 KB (unavoidable) |
| React 18 + ReactDOM | ~45 KB (unavoidable) |

### 9.2 Performance Practices (mandatory)

1. **No D3 in popup.** Popup uses simple CSS bars/badges only. D3 is dashboard-exclusive.
2. **Per-module D3 imports.** `import { scaleBand } from 'd3-scale'`, never `import * as d3 from 'd3'`.
3. **Memoize aggregations.** `buildWeeklyReport` is only called on cache miss.
4. **Dexie live queries** for the popup's stats view — auto-refreshes when writes happen, no polling.
5. **Debounce SW writes.** If the user is navigating rapidly (form submits, redirects), `visitWriter.ts` collapses writes within `MIN_INTER_VISIT_MS = 2000` for the same domain.
6. **Chart rendering uses `<canvas>` fallback** for extremely dense heatmaps (V2 — not needed for MVP grid of 7×12).

---

## 10. Security & Privacy Architecture

### 10.1 Threat Model

| Actor | Attack | Mitigation |
|---|---|---|
| **A malicious website** | Attempts to read NightOwl's IndexedDB via cross-origin JavaScript | Impossible. IndexedDB is same-origin. The extension's data lives at the `chrome-extension://<id>/` origin. No web page can access it. |
| **A malicious extension** | Attempts to read NightOwl's storage | MV3 isolates extensions from each other. There is no cross-extension IndexedDB or storage read API. |
| **A malicious npm dependency** | Attempts to exfiltrate visits data via injected fetch | (a) Zero runtime deps that make network calls in the extension bundle. (b) MV3 CSP forbids inline scripts and `eval`. (c) `host_permissions: []` means even a malicious dep can't fetch to arbitrary origins from the SW without an explicit permission upgrade (which would break the AMO review). (d) Lockfile-based dependency review pre-release. |
| **A curious sysadmin** on the user's machine | Opens the browser profile and reads IndexedDB files | This is not in scope for NightOwl to defend against — if someone has file access to your browser profile, they have your cookies, history, passwords. NightOwl is not more sensitive than what already exists. We document this in the privacy page. |
| **The user themselves** | Wants to prove NightOwl isn't secretly transmitting data | (a) Extension is open source. (b) `manifest.json` shows zero `host_permissions`. (c) DevTools Network tab on any extension page shows zero requests. (d) Privacy page in popup links to a Wireshark-style write-up. |

### 10.2 CSP Enforcement

MV3 sets a strict default CSP on extension pages:

```
script-src 'self'; object-src 'self'; base-uri 'self'; frame-ancestors 'none';
```

Consequences:
- No inline `<script>` in popup or dashboard HTML.
- No `eval`, no `new Function`, no `setTimeout("string")`.
- No third-party CDN scripts.
- No remote font loading in extension pages (all fonts self-hosted).
- Dashboard-in-vercel mode uses same CSP practice (via `vercel.json` headers) even though it's not required, for consistency.

### 10.3 IndexedDB Encryption

**Decision: no application-level encryption in MVP.** Rationale:

- IndexedDB is same-origin isolated; encrypting inside our own storage buys us nothing against browser-based attackers.
- Encryption would require a user-supplied passphrase (bad UX for a privacy tool that promises to be silent) or a browser-generated key (which lives in the same origin as the data — no security gain).
- Users concerned about at-rest encryption of their browser profile should use full-disk encryption at the OS level (FileVault, BitLocker), which is the right layer for that concern.

Documented in the privacy page.

### 10.4 What Data Exists Where

| Data | Lives in | Ever transmitted? |
|---|---|---|
| Domain of each visit | `NightOwlDB.visits.domain` (IndexedDB in extension origin) | **Never** in MVP. V2: only as part of aggregated `WeeklyReport` if user opts into Supabase sync. |
| Full URL of active tab | `chrome.storage.session` (in-memory across SW wakes; cleared on browser restart) | **Never**. Not persisted, never in a message that leaves the extension. |
| Timestamp of visits | IndexedDB `visits.timestamp` | Never in MVP; aggregated only in V2. |
| Weekly reports | IndexedDB `weeklyReports.reportData` | Never in MVP; user-opt-in-only in V2. |
| Settings | IndexedDB `settings` + mirror in `chrome.storage.local` | Never. |
| Auth session (V2) | `chrome.storage.local` (Supabase SDK) | Only auth handshake with Supabase; no NightOwl data. |

### 10.5 Data Deletion Guarantees (F-13)

On "Delete All My Data":
1. `NightOwlDB.delete()` — drops the entire IndexedDB database.
2. `chrome.storage.local.clear()` — clears mirrored settings + auth.
3. `chrome.storage.session.clear()` — clears active dwell state.
4. `chrome.alarms.clearAll()` then re-create post-delete alarms — cleans slate.
5. Rewrite fresh `settings` row with defaults.
6. Toast: "All data deleted. NightOwl is fresh again."

All five steps complete within `< 2 s` (F-13 NFR). Deletion is atomic-in-appearance: the popup UI blocks with a spinner during the operation.

---

## 11. Testing Strategy

### 11.1 Test Layers

| Layer | Tool | Contexts | Notes |
|---|---|---|---|
| Unit | Vitest | all three | Pure functions: `classifyDomain`, `bucketTimestamp`, `buildWeeklyReport`, reducers |
| Integration | Vitest + `fake-indexeddb` + `chrome-extension-mocks` | extension-background, extension-popup | Mock `chrome.*` APIs and IndexedDB; verify end-to-end write pipeline |
| E2E | Playwright | web-dashboard (Vercel mode with imported JSON) | Full user flows on the dashboard |
| Manual | Chrome + Firefox | all | Full install + browse + verify (Doc 6 §10 QA checklist) |

### 11.2 Mocking Strategy

- **Chrome APIs:** `@types/chrome` provides types; runtime mocked via a lightweight `chrome-mock.ts` fixture. Alternative: `sinon-chrome` package.
- **IndexedDB:** `fake-indexeddb` npm package. Dexie works transparently against it.
- **Time-of-day tests:** Vitest fake timers + `vi.setSystemTime()`. Verifies `bucketTimestamp` correctly buckets at boundaries (05:59 → Night, 06:00 → Morning).
- **Timezone tests:** override `Intl.DateTimeFormat().resolvedOptions().timeZone` via a mock.

### 11.3 Critical Tests (block release)

| Test | Ensures |
|---|---|
| `tabTracker.test.ts` | Every navigation completion writes exactly one visit row (given tracking on, non-incognito). |
| `incognitoGuard.test.ts` | Incognito tab events never reach the writer. |
| `messageRouter.test.ts` | All `MessageType` handlers registered; unknown types return `{ok:false, error: 'UNKNOWN_MESSAGE_TYPE'}`. |
| `classify.test.ts` | Every domain in `DEFAULT_DOMAIN_MAP` classifies correctly; overrides win; unlisted → `EXPLORATORY`. |
| `weeklyReport.test.ts` | Aggregation math correct on a fixture of 500 visits spanning 2 weeks in 2 categories. |
| `autoPurge.test.ts` | Rows with `timestamp < (now - 90d)` are deleted; newer rows survive. |
| `end-to-end-track.test.ts` (integration) | Fired `chrome.tabs.onUpdated` → within 100 ms a visit row exists in IndexedDB. |
| `export.spec.ts` (E2E) | Dashboard export button downloads a valid JSON matching the schema in Data Doc §7. |
| `delete.spec.ts` (E2E) | Typing DELETE + confirming empties the database entirely. |

### 11.4 Manual Extension Test Instructions

Fully specified in Doc 6 §7. Summary: load unpacked in Chrome, load-temporary-add-on in Firefox, browse, open popup, open dashboard, verify.

### 11.5 CI

`.github/workflows/ci.yml` runs on every PR:

```yaml
name: CI
on: [pull_request, push]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: '20.11.0', cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - run: pnpm typecheck
      - run: pnpm lint
      - run: pnpm test
      - run: pnpm build:all
      - name: Upload extension zip
        if: github.ref == 'refs/heads/main'
        uses: actions/upload-artifact@v4
        with:
          name: nightowl-extension
          path: apps/extension/dist/nightowl-*.zip
```

---

## 12. Cross-Document Anchors

Names frozen by this TRD, referenced verbatim by Docs 3–6:

- **Repo name:** `nightowl` (monorepo).
- **App package names:** `nightowl-extension`, `nightowl-web-dashboard`.
- **Shared package names:** `nightowl-shared-types`, `nightowl-shared-db`, `nightowl-shared-classifier`, `nightowl-shared-tokens`.
- **The three contexts:** `extension-background`, `extension-popup`, `web-dashboard`.
- **Service worker entry:** `apps/extension/src/background/index.ts`.
- **Popup entry:** `apps/extension/src/popup/main.tsx`.
- **Extension-dashboard entry:** `apps/extension/src/extension-dashboard/main.tsx` (imports from `apps/web-dashboard/src/main.tsx`).
- **Vercel dashboard entry:** `apps/web-dashboard/src/main.tsx`.
- **Dexie DB class:** `NightOwlDB` (in `packages/shared-db/src/database.ts`).
- **IndexedDB table names:** `visits`, `domainOverrides`, `weeklyReports`, `settings`.
- **Alarm names:** `ALARM_DWELL_TICK`, `ALARM_DAILY_MAINTENANCE`.
- **Chrome storage keys:** `activeDwell` (session), `settingsMirror` (local).
- **Message type prefix:** `MSG_` (e.g., `MSG_GET_QUICK_STATS`, `MSG_SET_TRACKING_ENABLED`).
- **Classification: default map location:** `packages/shared-classifier/src/defaultDomains.ts` (full contents in Data Doc §5).
- **Hosting mode enum values:** `'extension'` | `'vercel'`.
- **Numeric constants:** `MIN_INTER_VISIT_MS = 2000`, `MIN_DWELL_MS = 3000`, `DWELL_TICK_MINUTES = 1`, `MAINTENANCE_HOURS = 24`, `RETENTION_DAYS = 90`, `QUOTA_WARN_THRESHOLD = 0.80`.
- **Bundle size targets:** §9.1.
- **Performance targets:** §9.
- **Aesthetic codename** (referenced by UI/UX Doc): **"Night Ledger"** (from PRD §11).

---

