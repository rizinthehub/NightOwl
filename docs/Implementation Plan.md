# DOCUMENT 6 — Implementation Plan

**Project Name:** NightOwl
**Document Version:** 1.0
**Document Type:** Implementation Plan
**Status:** Approved for Execution
**Last Updated:** 2026-06-20
**References:** PRD (Doc 1) — F-01..F-15, personas, three build contexts, WDRR metric; TRD (Doc 2) — monorepo structure, MV3 lifecycle, manifest.json, message routing, hosting modes; App Flow (Doc 3) — three journeys, component tree, 25 edge cases; UI/UX (Doc 4) — Night Ledger aesthetic, color tokens, heatmap spec, microcopy; Data & Storage (Doc 5) — Dexie schema, TypeScript types, 78-domain classifier, message contract, export/delete sequences

---

## 1. How to Use This Document

This is the **execution layer** that stitches Documents 1–5 into a build order. It is organized as **7 sequential phases**, each with an explicit goal, ordered tasks, exact file paths, and acceptance criteria drawn from the source documents.

Every task specifies:

- **ID** — e.g. `P3-T04`. Referenced by the QA checklist (§11).
- **Title**
- **Build context** — one of `extension-background`, `extension-popup`, `web-dashboard`, `packages/*`, or `monorepo` (root-level).
- **Satisfies** — the exact `F-XX` feature ID(s), `EC-XX` edge case(s), or infrastructure need.
- **Cross-refs** — pointers into Docs 1–5.
- **Files** — every file to create or modify (paths from TRD §2.1).
- **Acceptance criteria** — checkable, drawn from the source documents.
- **Estimate** — hours, single developer.

### Phase Summary

| Phase | Goal | Build contexts | Tasks | Est. |
|---|---|---|---|---|
| **P1** — Extension Foundation | Monorepo up; MV3 service worker records visits to IndexedDB | monorepo, `extension-background`, `packages/*` | 12 | 12–15 h |
| **P2** — Extension Popup | Popup React UI shows live quick stats; tracking toggle works | `extension-popup` | 8 | 8–10 h |
| **P3** — Domain Classification | 78-domain default map, override system, timezone-aware bucketing | `packages/shared-classifier`, `extension-background` | 5 | 5–7 h |
| **P4** — Web Dashboard Foundation | Dashboard SPA up in both hosting modes; routing; DB access | `web-dashboard`, `packages/*` | 10 | 10–12 h |
| **P5** — D3 Visualizations | Shadow Schedule heatmaps, Honest vs. LinkedIn, Weekly Report | `web-dashboard` | 9 | 12–16 h |
| **P6** — Data Management | JSON export, delete with confirmation, quota warning, 90-day purge | `web-dashboard`, `extension-background` | 6 | 6–8 h |
| **P7** — Polish + Deploy | Accessibility, animations, AMO submission, Vercel deploy, demo video | all contexts | 8 | 8–12 h |
| **Total** | | | **58** | **61–80 h** |

A focused solo developer can ship MVP in **9–12 working days**. AI-assisted execution (Cursor/Bolt/Lovable with all 6 documents loaded) should compress this to **4–6 days**.

---

## 2. Environment Setup (Day 1)

### 2.1 Prerequisites

| Tool | Version | Verify with |
|---|---|---|
| Node.js | **20.11.0** | `node -v` |
| pnpm | **9.x** (≥ 9.0.0) | `pnpm -v` |
| Git | any modern | `git --version` |
| Chrome | latest stable (for dev + Chrome sideload testing) | `chrome://version` |
| Firefox | latest stable (for AMO submission + dev) | `about:support` |
| A code editor | VS Code recommended (Cursor works too) | — |

```bash
# Install / verify Node 20
nvm install 20.11.0
nvm alias default 20.11.0
nvm use 20.11.0

# Enable pnpm via corepack (Node 20's built-in)
corepack enable
corepack prepare pnpm@9 --activate

# Verify
node -v   # v20.11.0
pnpm -v   # 9.x.x
```

### 2.2 External Accounts (all free tiers)

| Service | Why | Sign up |
|---|---|---|
| **GitHub** | Repo hosting + Actions CI + Releases (extension `.zip` distribution) | github.com |
| **Vercel** | Hosts the demo-mode dashboard | vercel.com |
| **Firefox Developer Hub (AMO)** | Publish the extension to Firefox users | addons.mozilla.org/developers |
| **Supabase** (V2 only) | Optional cloud sync for aggregated reports | supabase.com — skip in MVP |

No paid accounts required. **Chrome Web Store is deliberately deferred to V2 (F2-06)** — the $5 developer fee and stricter review are not worth it for MVP; Firefox AMO + Chrome sideload cover the target audience.

### 2.3 Monorepo Bootstrap

```bash
# Create workspace root
mkdir -p ~/code && cd ~/code
mkdir nightowl && cd nightowl

# Initialize git + Node
git init
echo "20.11.0" > .nvmrc
echo "engine-strict=true" > .npmrc
echo "node_modules/\ndist/\n.env.local\n*.zip\n.DS_Store" > .gitignore

# Initialize root package.json (P1-T01 fills in the details)
pnpm init

# Create workspace file
cat > pnpm-workspace.yaml <<'EOF'
packages:
  - 'apps/*'
  - 'packages/*'
EOF

# Create the directory skeleton (matches TRD §2.1)
mkdir -p apps/extension/{src/{background,popup,extension-dashboard,shared-ext},public/icons,tests/{unit,integration}}
mkdir -p apps/extension/src/background/handlers
mkdir -p apps/extension/src/popup/{components,hooks,lib}
mkdir -p apps/web-dashboard/{src/{routes,components,charts,state,hooks,lib,styles,types},public,tests/{unit,integration,e2e}}
mkdir -p apps/web-dashboard/src/components/{layout,shadow,honest,report,domains,data,filters,sync,feedback,ui}
mkdir -p apps/web-dashboard/src/charts/{d3,hooks,transforms}
mkdir -p packages/shared-types/src
mkdir -p packages/shared-db/src/{queries,aggregation,retention,storage}
mkdir -p packages/shared-classifier/src
mkdir -p packages/shared-tokens/src
mkdir -p tools
mkdir -p docs
mkdir -p .github/workflows

# Placeholder files so git tracks empty dirs
find apps packages tests -type d -empty -exec touch {}/.gitkeep \;

# Copy the 6 docs into /docs (assumes you have them locally)
# cp ~/path/to/*.md docs/

# First commit
git add -A
git commit -m "chore: initialize NightOwl monorepo skeleton"
```

### 2.4 Root `package.json` (created by P1-T01)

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
    "format": "prettier --write \"**/*.{ts,tsx,json,md}\"",
    "test": "pnpm -r test",
    "test:e2e": "pnpm --filter nightowl-web-dashboard test:e2e",
    "seed": "tsx tools/seed-fixture-data.ts",
    "verify:manifest": "tsx tools/verify-manifest.ts"
  },
  "devDependencies": {
    "@types/node": "^20.11.0",
    "prettier": "^3.2.0",
    "tsx": "^4.7.0",
    "typescript": "^5.4.0"
  }
}
```

### 2.5 Loading the Extension for Development

**Chrome:**
1. Build once: `pnpm build:extension` (produces `apps/extension/dist/`).
2. Open `chrome://extensions`.
3. Toggle **Developer mode** (top-right).
4. Click **Load unpacked**.
5. Select `apps/extension/dist/`.
6. The NightOwl icon appears in the toolbar. Click it → popup opens.
7. During dev: run `pnpm dev:extension` in a terminal for HMR; click the extension's **Reload** button on `chrome://extensions` when the service worker needs a refresh.

**Firefox:**
1. `pnpm build:extension` (same build).
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on**.
4. Select `apps/extension/dist/manifest.json`.
5. The NightOwl icon appears. Temporary loads survive until Firefox restarts (fine for development).

### 2.6 Running Both Apps Simultaneously (Local Dev)

Two terminal tabs:

```bash
# Terminal 1 — extension (auto-rebuilds on change)
pnpm dev:extension

# Terminal 2 — dashboard (Vercel-mode preview at localhost:5173)
pnpm dev:dashboard
```

Open:
- Extension popup: click the NightOwl icon in the browser toolbar.
- Extension-mode dashboard: click "Open Dashboard" in the popup.
- Vercel-mode dashboard: visit `http://localhost:5173`.

### 2.7 Simulating Different Times of Day for Testing

Because time-of-day bucketing (§5.1 F-03) depends on the local clock, testing needs a way to fake "now." Two options, both documented in `docs/DEV_TESTING.md`:

**Option A — Real machine time change (integration testing):**
- macOS: System Settings → General → Date & Time → toggle off auto-set → change manually.
- Restart the browser (service worker picks up new time).

**Option B — Injected clock (unit/integration tests):**

```ts
// tests/helpers/mockClock.ts
export function mockDateNow(iso: string) {
  const t = new Date(iso).getTime();
  vi.spyOn(Date, 'now').mockReturnValue(t);
  vi.setSystemTime(t);
}
```

Used in tests to verify `bucketTimestamp('2026-06-15T02:47:00Z', 'Europe/London')` → `NIGHT` etc.

---

## 3. Dependency Map

```
P1 (Foundation)                    [must complete before all others]
  ↓
  ├─ P2 (Popup)         ←── depends on P1: needs SW + IndexedDB writes to have data to display
  ├─ P3 (Classification) ←── depends on P1: needs SW; classifier used by P2, P5
  └─ P4 (Dashboard shell) ←── depends on P1: needs shared-db package; can start in parallel with P2

P3 (Classification)
  ↓
  └─ P5 (Visualizations) ←── depends on P3: cell coloring requires categorized data
  └─ P2 popup category displays require P3 too

P4 (Dashboard foundation)
  ↓
  └─ P5 (Visualizations) ←── depends on P4: routes + AppShell must exist

P5 (Visualizations)
  ↓
  └─ P6 (Data management) ←── partial dep: Export/Delete UI lives in dashboard settings

P6 (Data management)
  ↓
  └─ P7 (Polish + Deploy)

Recommended execution order (single developer):
  P1 → P2 (partial: skeleton) → P3 → complete P2 → P4 → P5 → P6 → P7

For 2+ developers:
  Dev A: P1 → P3 → P5 → P6 → P7
  Dev B: (after P1) → P2 → P4 → P5 assist → P7 assist
```

**Critical path:** P1 → P3 → P4 → P5 → P7. Anything off this path (P2 popup polish, P6 export/delete UI) can be parallelized or deferred to the final week.

---

## 4. PHASE 1 — Extension Foundation

**Goal:** Monorepo bootstrapped; extension loads in Chrome and Firefox; MV3 service worker registers listeners; visiting a URL writes a `Visit` row to IndexedDB; extension icon appears in toolbar; popup shows a placeholder "hello" view.

**Build contexts:** monorepo, `packages/*`, `extension-background`, (skeleton) `extension-popup`.

**Satisfies:** F-01 (silent background tracking), F-02 (local IndexedDB persistence), F-08 (incognito exclusion) — partial; §2 (repo structure); TRD §3 (MV3 architecture).

### P1-T01 — Root config, package.json, workspaces (monorepo, ~1h)

- **Files:** `package.json` (root), `pnpm-workspace.yaml`, `.gitignore`, `.nvmrc`, `.prettierrc`, `.eslintrc.cjs`, `tsconfig.base.json` (shared TS options), `README.md` (stub referencing the 6 docs).
- **Steps:**
  1. Paste root `package.json` from §2.4.
  2. `pnpm-workspace.yaml`: `packages: ['apps/*', 'packages/*']`.
  3. `.prettierrc`: `{ "semi": true, "singleQuote": true, "trailingComma": "all", "printWidth": 100 }`.
  4. `.eslintrc.cjs`: root config extending `eslint:recommended`, `@typescript-eslint/recommended`, and (for React apps) `plugin:react/recommended`. Per-app configs extend this.
  5. `tsconfig.base.json`: strict TS options (`strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, `noFallthroughCasesInSwitch: true`, `noImplicitReturns: true`, `moduleResolution: "bundler"`, `target: "ES2022"`, `lib: ["ES2022", "DOM", "DOM.Iterable", "WebWorker"]`).
- **Acceptance:**
  - [ ] `pnpm install` runs cleanly from root.
  - [ ] `pnpm typecheck` runs (may find no files yet — that's fine).
  - [ ] `.prettierrc` and `.eslintrc.cjs` are picked up (test with `pnpm format` on a stray file).

### P1-T02 — Shared types package (`packages/shared-types`, ~1.5h)

- **Satisfies:** Data Doc §3 — every TypeScript type defined once.
- **Files:**
  - `packages/shared-types/package.json` (name: `nightowl-shared-types`, main: `src/index.ts`, no build step)
  - `packages/shared-types/tsconfig.json` (extends `tsconfig.base.json`)
  - `packages/shared-types/src/index.ts` (barrel)
  - `packages/shared-types/src/enums.ts` — paste Data Doc §3.2 verbatim
  - `packages/shared-types/src/domain.ts` — paste Data Doc §3.3 verbatim
  - `packages/shared-types/src/charts.ts` — paste Data Doc §3.4 verbatim
  - `packages/shared-types/src/messages.ts` — paste Data Doc §3.5 verbatim
  - `packages/shared-types/src/sync.ts` — paste Data Doc §3.6 verbatim
  - `packages/shared-types/src/export.ts` — paste Data Doc §7.1 verbatim
- **Acceptance:**
  - [ ] `import { Visit, TimeWindow, MessageType } from 'nightowl-shared-types'` resolves in a scratch file.
  - [ ] `pnpm --filter nightowl-shared-types typecheck` passes.

### P1-T03 — Shared tokens package (`packages/shared-tokens`, ~0.5h)

- **Satisfies:** UI/UX Doc §2, §7, Data Doc §10.
- **Files:**
  - `packages/shared-tokens/package.json` (name: `nightowl-shared-tokens`)
  - `packages/shared-tokens/tsconfig.json`
  - `packages/shared-tokens/src/index.ts` (barrel)
  - `packages/shared-tokens/src/colors.ts` — export every hex from UI/UX Doc §2.1 as named constants
  - `packages/shared-tokens/src/typography.ts` — export the scale
  - `packages/shared-tokens/src/animations.ts` — export the easing curves from UI/UX Doc §7.1
  - `packages/shared-tokens/src/constants.ts` — paste Data Doc §10 verbatim
- **Acceptance:**
  - [ ] `import { RETENTION_DAYS, POPUP_WIDTH_PX } from 'nightowl-shared-tokens'` resolves.

### P1-T04 — Shared classifier package (`packages/shared-classifier`, ~1h)

- **Satisfies:** Data Doc §4. Also unblocks P3 partially.
- **Files:**
  - `packages/shared-classifier/package.json` (name: `nightowl-shared-classifier`, deps: `nightowl-shared-types`)
  - `packages/shared-classifier/tsconfig.json`
  - `packages/shared-classifier/src/index.ts` (barrel)
  - `packages/shared-classifier/src/defaultDomains.ts` — paste Data Doc §4.1 verbatim (all 78 domains)
  - `packages/shared-classifier/src/classify.ts` — paste Data Doc §4.3 verbatim
  - `packages/shared-classifier/src/domainFromUrl.ts` — paste Data Doc §4.2 verbatim
  - `packages/shared-classifier/src/timeWindow.ts` — paste Data Doc §4.4 verbatim
- **Acceptance:**
  - [ ] `import { classifyDomain, extractRegistrableDomain, bucketTimestamp, DEFAULT_DOMAIN_MAP } from 'nightowl-shared-classifier'` resolves.
  - [ ] `Object.keys(DEFAULT_DOMAIN_MAP).length >= 30` (actually 78).

### P1-T05 — Shared DB package (`packages/shared-db`, ~2h)

- **Satisfies:** Data Doc §2, §5 (aggregation stubs).
- **Files:**
  - `packages/shared-db/package.json` (name: `nightowl-shared-db`, deps: `dexie`, `nightowl-shared-types`, `nightowl-shared-classifier`, `nightowl-shared-tokens`)
  - `packages/shared-db/tsconfig.json`
  - `packages/shared-db/src/index.ts` (barrel)
  - `packages/shared-db/src/database.ts` — paste Data Doc §2.1 verbatim (the Dexie class definition)
  - `packages/shared-db/src/migrations.ts` — empty for v1, comment explaining V2 pattern
  - `packages/shared-db/src/queries/visitsQueries.ts` — implement `getVisitsInRangeReclassified` (Data Doc §4.5), plus `getVisitCount`, `getVisitsForToday`
  - `packages/shared-db/src/queries/overridesQueries.ts` — `getOverride`, `setOverride`, `deleteOverride`, `listOverrides`, `getOverridesMap`
  - `packages/shared-db/src/queries/reportsQueries.ts` — `getWeeklyReport(weekStart)`, `saveWeeklyReport`, `invalidateWeek`, `invalidateAllReports`
  - `packages/shared-db/src/queries/settingsQueries.ts` — `getSetting(key)`, `setSetting(key, value)`, `getAllSettings`
  - `packages/shared-db/src/aggregation/weeklyReport.ts` — stub: `export function buildWeeklyReport(...)` throws "Not implemented in Phase 1" (filled in P5)
  - `packages/shared-db/src/aggregation/shadowSchedule.ts` — stub
  - `packages/shared-db/src/aggregation/honestVsLinkedIn.ts` — stub
  - `packages/shared-db/src/retention/autoPurge.ts` — paste Data Doc §2.4 `purgeOldVisits` verbatim
  - `packages/shared-db/src/storage/quota.ts` — paste Data Doc §2.4 `getQuotaStatus` verbatim
- **Steps:**
  1. `pnpm --filter nightowl-shared-db add dexie` (Dexie v4.x).
  2. Paste all files as above.
- **Acceptance:**
  - [ ] `import { db, purgeOldVisits, getQuotaStatus, getSetting } from 'nightowl-shared-db'` resolves.
  - [ ] Simple integration smoke test: in a scratch script, `await db.settings.put({key: 'x', value: 1})` then `await db.settings.get('x')` returns the row (test using `fake-indexeddb`).

### P1-T06 — Extension app scaffold with `vite-plugin-web-extension` (~1.5h)

- **Files:**
  - `apps/extension/package.json` (name: `nightowl-extension`, deps: `react`, `react-dom`, `nightowl-shared-*`, `zod`; devDeps: `vite`, `vite-plugin-web-extension`, `@vitejs/plugin-react`, `@types/chrome`, `tailwindcss`, `postcss`, `autoprefixer`, `typescript`, `vitest`, `fake-indexeddb`)
  - `apps/extension/tsconfig.json` (extends base; add `types: ["chrome", "vite/client"]`)
  - `apps/extension/vite.config.ts`:
    ```ts
    import { defineConfig } from 'vite';
    import react from '@vitejs/plugin-react';
    import webExtension from 'vite-plugin-web-extension';
    import manifest from './manifest.config';

    export default defineConfig({
      plugins: [
        react(),
        webExtension({
          manifest: () => manifest,
          additionalInputs: {
            html: [
              'src/popup/index.html',
              'src/extension-dashboard/index.html',
            ],
          },
          browser: process.env.TARGET === 'firefox' ? 'firefox' : 'chrome',
        }),
      ],
      build: {
        outDir: 'dist',
        emptyOutDir: true,
        sourcemap: false,
      },
    });
    ```
  - `apps/extension/manifest.config.ts` — paste TRD §3.1 verbatim as a TypeScript export
  - `apps/extension/tailwind.config.ts` — paste UI/UX Doc §2.5 verbatim (used for popup + extension-dashboard)
  - `apps/extension/postcss.config.cjs` — standard `{ plugins: { tailwindcss: {}, autoprefixer: {} } }`
  - `apps/extension/public/icons/icon-{16,32,48,128}.png` — placeholder PNGs (real icons in P7)
  - `apps/extension/src/background/index.ts` — minimal skeleton:
    ```ts
    console.log('[NightOwl] SW registering listeners');
    chrome.runtime.onInstalled.addListener(() => console.log('[NightOwl] installed'));
    ```
  - `apps/extension/src/popup/index.html` — minimal Vite entry
  - `apps/extension/src/popup/main.tsx` — `ReactDOM.createRoot(...).render(<div>NightOwl popup — Phase 1</div>)`
  - `apps/extension/src/popup/styles.css` — Tailwind directives
  - `apps/extension/src/extension-dashboard/index.html` — placeholder
  - `apps/extension/src/extension-dashboard/main.tsx` — placeholder
  - Add `scripts` to `apps/extension/package.json`:
    ```json
    "scripts": {
      "dev": "vite",
      "build": "vite build",
      "build:firefox": "TARGET=firefox vite build",
      "typecheck": "tsc --noEmit",
      "lint": "eslint src --ext .ts,.tsx",
      "test": "vitest run"
    }
    ```
- **Acceptance:**
  - [ ] `pnpm build:extension` succeeds; `apps/extension/dist/` contains `manifest.json`, `background.js`, `popup/index.html`, etc.
  - [ ] Load unpacked in Chrome per §2.5 — extension appears in toolbar.
  - [ ] Click icon — popup opens showing "NightOwl popup — Phase 1".
  - [ ] Open `chrome://extensions` → Inspect views: **service worker** → console shows "SW registering listeners" + "installed".

### P1-T07 — Session state helper (~0.5h)

- **Satisfies:** TRD §3.2 (SW warm state), EC-04.
- **Files:** `apps/extension/src/background/sessionState.ts` — paste TRD §3.2 verbatim (`getActiveDwell`, `setActiveDwell`, `ActiveDwellState` interface — note `visitRowId` also on the interface).
- **Acceptance:**
  - [ ] `import { getActiveDwell, setActiveDwell } from './sessionState'` resolves.

### P1-T08 — Constants + shared extension utils (~0.5h)

- **Files:**
  - `apps/extension/src/shared-ext/constants.ts`:
    ```ts
    export const ALARM_NAMES = {
      DWELL_TICK: 'ALARM_DWELL_TICK',
      DAILY_MAINTENANCE: 'ALARM_DAILY_MAINTENANCE',
    } as const;
    export const STORAGE_KEYS = {
      SESSION_ACTIVE_DWELL: 'activeDwell',
      LOCAL_SETTINGS_MIRROR: 'settingsMirror',
    } as const;
    ```
  - `apps/extension/src/shared-ext/types.ts` — extension-only types (`ActiveDwellState` re-exported from `sessionState`)
  - `apps/extension/src/shared-ext/isTrackingEnabled.ts`:
    ```ts
    // Fast-path read: chrome.storage.local mirror first; falls back to Dexie
    export async function isTrackingEnabled(): Promise<boolean> {
      const res = await chrome.storage.local.get('settingsMirror');
      if (res.settingsMirror?.trackingEnabled !== undefined) {
        return res.settingsMirror.trackingEnabled === true;
      }
      const { getSetting } = await import('nightowl-shared-db');
      const v = await getSetting('trackingEnabled');
      return v !== false;  // default true
    }
    ```
- **Acceptance:** File compiles. Actual usage covered in P1-T10.

### P1-T09 — Incognito guard (~0.25h)

- **Satisfies:** F-08 (incognito exclusion), EC-01, EC-09, EC-23.
- **Files:** `apps/extension/src/background/incognitoGuard.ts`:
  ```ts
  /** Returns true if this tab should be skipped due to incognito. */
  export function shouldSkipForIncognito(tab: chrome.tabs.Tab): boolean {
    return tab.incognito === true;
  }
  ```
- **Acceptance:** trivially compiles; tested in P1-T12.

### P1-T10 — Bootstrap + onInstalled handler (~1h)

- **Satisfies:** Journey A stages 1–2 (App Flow §1.1); F-14 (auto-purge alarm registration).
- **Files:**
  - `apps/extension/src/background/bootstrap.ts`:
    ```ts
    import { db, getSetting } from 'nightowl-shared-db';
    import { ALARM_NAMES, STORAGE_KEYS } from '../shared-ext/constants';
    import { ALARM_DWELL_TICK_MINUTES, ALARM_DAILY_MAINTENANCE_MINUTES } from 'nightowl-shared-tokens';

    export async function onInstalled(details: chrome.runtime.InstalledDetails): Promise<void> {
      if (details.reason === 'install') {
        await seedFirstInstallSettings();
      } else if (details.reason === 'update') {
        await handleUpdate(details.previousVersion ?? 'unknown');
      }
      await registerAlarms();
    }

    async function seedFirstInstallSettings(): Promise<void> {
      const now = Date.now();
      await db.settings.bulkPut([
        { key: 'trackingEnabled',    value: true },
        { key: 'firstInstallDate',   value: now },
        { key: 'syncEnabled',        value: false },
        { key: 'quotaWarningShown',  value: false },
        { key: 'lastKnownTimezone',  value: Intl.DateTimeFormat().resolvedOptions().timeZone },
        { key: 'lastAutoPurgeAt',    value: 0 },
        { key: 'schemaVersion',      value: 1 },
        { key: 'installedVersion',   value: chrome.runtime.getManifest().version },
      ]);
      await chrome.storage.local.set({ [STORAGE_KEYS.LOCAL_SETTINGS_MIRROR]: { trackingEnabled: true } });
    }

    async function handleUpdate(previousVersion: string): Promise<void> {
      // Bump installedVersion; do NOT re-seed other settings
      await db.settings.put({ key: 'installedVersion', value: chrome.runtime.getManifest().version });
    }

    async function registerAlarms(): Promise<void> {
      await chrome.alarms.create(ALARM_NAMES.DWELL_TICK,        { periodInMinutes: ALARM_DWELL_TICK_MINUTES });
      await chrome.alarms.create(ALARM_NAMES.DAILY_MAINTENANCE, { periodInMinutes: ALARM_DAILY_MAINTENANCE_MINUTES });
    }
    ```
  - Update `apps/extension/src/background/index.ts`:
    ```ts
    import { onInstalled } from './bootstrap';
    chrome.runtime.onInstalled.addListener(onInstalled);
    ```
- **Acceptance:**
  - [ ] Fresh install → open service-worker console → verify settings written: `chrome.storage.local.get('settingsMirror')` returns `{trackingEnabled: true}`.
  - [ ] `chrome.alarms.getAll()` returns two alarms with the expected names.
  - [ ] Reload extension → `onInstalled` fires with `reason: 'update'` → `installedVersion` bumps correctly.

### P1-T11 — Tab tracker + visit writer (~2h)

- **Satisfies:** F-01, F-02, F-03 (bucketing at write time), F-04 (classification at write time), F-08.
- **Files:**
  - `apps/extension/src/background/visitWriter.ts`:
    ```ts
    import { db } from 'nightowl-shared-db';
    import { bucketTimestamp, classifyDomain } from 'nightowl-shared-classifier';
    import { getOverridesMap } from 'nightowl-shared-db/queries/overridesQueries';
    import { getIsoWeekStart } from 'nightowl-shared-classifier';
    import { MIN_INTER_VISIT_MS, DEFAULT_INITIAL_DURATION_MS } from 'nightowl-shared-tokens';
    import type { Visit, BehaviorCategory } from 'nightowl-shared-types';

    interface WriteResult {
      written: boolean;
      visitId?: number;
      reason?: 'DEDUPED' | 'QUOTA' | 'ERROR';
    }

    export async function writeVisit(
      domain: string,
      timestamp: number,
    ): Promise<WriteResult> {
      // Rapid-fire dedupe (EC-14)
      const recent = await db.visits
        .where('[domain+timestamp]')
        .between([domain, timestamp - MIN_INTER_VISIT_MS], [domain, timestamp], true, true)
        .count();
      if (recent > 0) return { written: false, reason: 'DEDUPED' };

      const overridesMap = await getOverridesMap();
      const { category, isOverridden } = classifyDomain(domain, overridesMap);
      const timeWindow = bucketTimestamp(timestamp);

      const row: Visit = {
        domain, timestamp,
        duration: DEFAULT_INITIAL_DURATION_MS,
        timeWindow, category, isOverridden,
      };

      try {
        const id = await db.visits.add(row);
        // Invalidate this week's cached report
        await db.weeklyReports.delete(getIsoWeekStart(timestamp));
        return { written: true, visitId: id as number };
      } catch (err) {
        if (err instanceof DOMException && err.name === 'QuotaExceededError') {
          // EC-07: mark warning, purge, retry once
          await db.settings.put({ key: 'quotaWarningShown', value: true });
          const { purgeOldVisits } = await import('nightowl-shared-db');
          await purgeOldVisits();
          try {
            const id = await db.visits.add(row);
            await db.weeklyReports.delete(getIsoWeekStart(timestamp));
            return { written: true, visitId: id as number };
          } catch {
            return { written: false, reason: 'QUOTA' };
          }
        }
        console.error('[NightOwl] Visit write failed:', err);
        return { written: false, reason: 'ERROR' };
      }
    }

    export async function updateVisitDuration(
      visitId: number,
      durationMs: number,
    ): Promise<void> {
      const { MAX_DWELL_MS } = await import('nightowl-shared-tokens');
      const capped = Math.min(durationMs, MAX_DWELL_MS);
      await db.visits.update(visitId, { duration: capped });
    }
    ```
  - `apps/extension/src/background/tabTracker.ts`:
    ```ts
    import { extractRegistrableDomain } from 'nightowl-shared-classifier';
    import { isTrackingEnabled } from '../shared-ext/isTrackingEnabled';
    import { shouldSkipForIncognito } from './incognitoGuard';
    import { getActiveDwell, setActiveDwell } from './sessionState';
    import { writeVisit, updateVisitDuration } from './visitWriter';
    import { MIN_DWELL_MS } from 'nightowl-shared-tokens';

    export async function onTabUpdated(
      tabId: number,
      changeInfo: chrome.tabs.TabChangeInfo,
      tab: chrome.tabs.Tab,
    ): Promise<void> {
      if (changeInfo.status !== 'complete' || !changeInfo.url) return;
      if (shouldSkipForIncognito(tab)) return;
      if (!(await isTrackingEnabled())) return;

      const domain = extractRegistrableDomain(tab.url ?? '');
      if (!domain) return;

      // Close any existing dwell for this tab
      await closeDwellIfAny(tabId);

      // Write new visit
      const now = Date.now();
      const result = await writeVisit(domain, now);
      if (!result.written || !result.visitId) return;

      // Open new dwell
      await setActiveDwell({
        tabId,
        domain,
        fullUrl: tab.url ?? '',
        windowId: tab.windowId,
        startedAt: now,
        isIncognito: false,
        visitRowId: result.visitId,
      });
    }

    export async function onTabActivated(
      info: chrome.tabs.TabActiveInfo,
    ): Promise<void> {
      // When user switches tab, close dwell on the previous tab (if it wasn't the one being activated)
      const dwell = await getActiveDwell();
      if (dwell && dwell.tabId !== info.tabId) {
        await closeDwellIfAny(dwell.tabId);
      }
    }

    export async function onTabRemoved(tabId: number): Promise<void> {
      const dwell = await getActiveDwell();
      if (dwell && dwell.tabId === tabId) {
        await closeDwellIfAny(tabId);
      }
    }

    async function closeDwellIfAny(tabId: number): Promise<void> {
      const dwell = await getActiveDwell();
      if (!dwell || dwell.tabId !== tabId) return;
      const durationMs = Date.now() - dwell.startedAt;
      if (durationMs >= MIN_DWELL_MS && dwell.visitRowId != null) {
        await updateVisitDuration(dwell.visitRowId, durationMs);
      }
      await setActiveDwell(null);
    }
    ```
  - Update `apps/extension/src/background/index.ts`:
    ```ts
    import { onInstalled } from './bootstrap';
    import { onTabUpdated, onTabActivated, onTabRemoved } from './tabTracker';

    chrome.runtime.onInstalled.addListener(onInstalled);
    chrome.tabs.onUpdated.addListener(onTabUpdated);
    chrome.tabs.onActivated.addListener(onTabActivated);
    chrome.tabs.onRemoved.addListener(onTabRemoved);
    ```
- **Acceptance:**
  - [ ] Reload extension → open a new tab → navigate to `github.com` → wait 5s → navigate to `reddit.com`.
  - [ ] Open service-worker DevTools → Application tab → IndexedDB → `nightowl` → `visits` table shows **exactly two rows** with domains `github.com` and `reddit.com`.
  - [ ] Each row has `category` populated (Productive / Escapist), `timeWindow` populated, `isOverridden: false`.
  - [ ] Navigate to `github.com` again within 2 seconds — third row is NOT written (dedupe, EC-14).

### P1-T12 — Alarm handler + dwell tick + daily maintenance (~1h)

- **Satisfies:** F-14 (auto-purge), R-06 (SW dormancy mitigation), F-15 (quota check trigger).
- **Files:**
  - `apps/extension/src/background/dwellTracker.ts`:
    ```ts
    import { getActiveDwell } from './sessionState';
    import { updateVisitDuration } from './visitWriter';
    import { MIN_DWELL_MS } from 'nightowl-shared-tokens';

    export async function tickActiveDwell(): Promise<void> {
      const dwell = await getActiveDwell();
      if (!dwell?.visitRowId) return;
      const durationMs = Date.now() - dwell.startedAt;
      if (durationMs < MIN_DWELL_MS) return;
      await updateVisitDuration(dwell.visitRowId, durationMs);
    }
    ```
  - `apps/extension/src/background/alarmHandler.ts`:
    ```ts
    import { ALARM_NAMES } from '../shared-ext/constants';
    import { tickActiveDwell } from './dwellTracker';
    import { db, purgeOldVisits, getQuotaStatus } from 'nightowl-shared-db';

    export async function onAlarm(alarm: chrome.alarms.Alarm): Promise<void> {
      if (alarm.name === ALARM_NAMES.DWELL_TICK) {
        await tickActiveDwell();
        return;
      }
      if (alarm.name === ALARM_NAMES.DAILY_MAINTENANCE) {
        await runDailyMaintenance();
        return;
      }
    }

    async function runDailyMaintenance(): Promise<void> {
      // Purge old visits (F-14)
      const deleted = await purgeOldVisits();
      console.log(`[NightOwl] Purged ${deleted} old visits`);
      // Invalidate any reports that fell within purged range: safest to clear all
      if (deleted > 0) {
        await db.weeklyReports.clear();
      }
      // Update last-purge timestamp
      await db.settings.put({ key: 'lastAutoPurgeAt', value: Date.now() });
      // Refresh quota-warning setting
      const q = await getQuotaStatus();
      if (!q.warning) {
        // If we've dropped below threshold, clear the shown flag so it can re-trigger later
        await db.settings.put({ key: 'quotaWarningShown', value: false });
      }
    }
    ```
  - Update `apps/extension/src/background/index.ts`:
    ```ts
    import { onAlarm } from './alarmHandler';
    chrome.alarms.onAlarm.addListener(onAlarm);
    ```
- **Acceptance:**
  - [ ] Manually fire the alarm from service-worker console: `chrome.alarms.getAll(a => console.log(a))` shows both. `chrome.alarms.get('ALARM_DAILY_MAINTENANCE', a => chrome.alarms.onAlarm.dispatch(a))` isn't a real API — instead: leave a tab open for 1+ minute → verify a `visits` row's `duration` increased.
  - [ ] Manually invoke `purgeOldVisits()` after inserting a fake old row → row is deleted.

**Phase 1 completion criterion:** Journey A stages 1–3 (App Flow §1.1) work end-to-end. Real browsing produces real IndexedDB rows. Zero network requests emitted by the extension (verify via `chrome://extensions` → NightOwl → service worker → Inspect → Network tab).

---

## 5. PHASE 2 — Extension Popup

**Goal:** Popup renders live quick stats from IndexedDB; tracking toggle works and persists; "Open Dashboard" button opens the (still-placeholder) dashboard in a new tab.

**Build context:** `extension-popup`.

**Satisfies:** F-06 (popup quick stats), F-07 (tracking toggle), and the popup-side of F-12/F-13/F-15.

### P2-T01 — Message router + first three handlers (~1.5h)

- **Files:**
  - `apps/extension/src/background/messageRouter.ts`:
    ```ts
    import { z } from 'zod';
    import { MessageType, type Message, type Response, MessageErrorCode } from 'nightowl-shared-types';
    import { QuickStatsRequestSchema, SetTrackingEnabledRequestSchema, OpenDashboardRequestSchema,
             DeleteAllDataRequestSchema, SetDomainOverrideRequestSchema } from './schemas';
    import { handleGetQuickStats } from './handlers/getQuickStats';
    import { handleGetTrackingEnabled } from './handlers/getTrackingEnabled';
    import { handleSetTrackingEnabled } from './handlers/setTrackingEnabled';
    import { handleOpenDashboard } from './handlers/openDashboard';
    import { handleGetStorageQuota } from './handlers/getStorageQuota';

    export function onMessage(
      msg: unknown,
      _sender: chrome.runtime.MessageSender,
      sendResponse: (r: unknown) => void,
    ): boolean {
      handleAsync(msg)
        .then(sendResponse)
        .catch((err) => {
          console.error('[NightOwl] Handler error:', err);
          sendResponse({ ok: false, error: { code: MessageErrorCode.INTERNAL, message: String(err) } });
        });
      return true;  // keep message channel open for async
    }

    async function handleAsync(msg: unknown): Promise<Response<unknown>> {
      if (typeof msg !== 'object' || msg === null || typeof (msg as any).type !== 'string') {
        return { ok: false, error: { code: MessageErrorCode.UNKNOWN_MESSAGE_TYPE, message: 'Bad message shape' } };
      }
      const type = (msg as any).type as MessageType;
      const payload = (msg as any).payload;

      try {
        switch (type) {
          case MessageType.MSG_GET_QUICK_STATS: {
            const p = QuickStatsRequestSchema.parse(payload);
            const data = await handleGetQuickStats(p);
            return { ok: true, data };
          }
          case MessageType.MSG_GET_TRACKING_ENABLED: {
            const data = await handleGetTrackingEnabled();
            return { ok: true, data };
          }
          case MessageType.MSG_SET_TRACKING_ENABLED: {
            const p = SetTrackingEnabledRequestSchema.parse(payload);
            const data = await handleSetTrackingEnabled(p);
            return { ok: true, data };
          }
          case MessageType.MSG_OPEN_DASHBOARD: {
            const p = OpenDashboardRequestSchema.parse(payload ?? {});
            const data = await handleOpenDashboard(p);
            return { ok: true, data };
          }
          case MessageType.MSG_GET_STORAGE_QUOTA: {
            const data = await handleGetStorageQuota();
            return { ok: true, data };
          }
          // MSG_EXPORT_ALL_DATA, MSG_DELETE_ALL_DATA, MSG_SET_DOMAIN_OVERRIDE added in P3 / P6
          case MessageType.MSG_SETTINGS_CHANGED:
            // Broadcasts — no response
            return { ok: true, data: {} as any };
          default:
            return { ok: false, error: { code: MessageErrorCode.UNKNOWN_MESSAGE_TYPE, message: `Unknown type: ${type}` } };
        }
      } catch (err) {
        if (err instanceof z.ZodError) {
          return { ok: false, error: { code: MessageErrorCode.INVALID_PAYLOAD, message: err.message } };
        }
        throw err;
      }
    }
    ```
  - `apps/extension/src/background/schemas.ts` — paste Data Doc §6.3 verbatim (all Zod schemas)
  - `apps/extension/src/background/handlers/getQuickStats.ts` — implement per Data Doc §6.2 `MSG_GET_QUICK_STATS`
  - `apps/extension/src/background/handlers/getTrackingEnabled.ts` — trivial: reads setting
  - `apps/extension/src/background/handlers/setTrackingEnabled.ts` — writes setting + mirror + broadcasts + closes any dwell if turning off
  - `apps/extension/src/background/handlers/openDashboard.ts`:
    ```ts
    export async function handleOpenDashboard(payload: OpenDashboardRequest) {
      const url = chrome.runtime.getURL('src/extension-dashboard/index.html') + '#' + (payload.route ?? '/');
      const tab = await chrome.tabs.create({ url });
      return { opened: true, tabId: tab.id ?? -1 };
    }
    ```
  - `apps/extension/src/background/handlers/getStorageQuota.ts` — calls `getQuotaStatus`
  - Wire into `apps/extension/src/background/index.ts`:
    ```ts
    import { onMessage } from './messageRouter';
    chrome.runtime.onMessage.addListener(onMessage);
    ```
- **Acceptance:**
  - [ ] From service-worker console: `chrome.runtime.sendMessage({type: 'MSG_GET_TRACKING_ENABLED', payload: {}}, r => console.log(r))` returns `{ok: true, data: {enabled: true}}`.
  - [ ] Same with `MSG_GET_QUICK_STATS`: returns `{ok: true, data: {stats: {...}}}` with `currentTimeWindow` populated.

### P2-T02 — Typed sendMessage wrapper for popup/dashboard (~0.5h)

- **Files:**
  - `apps/extension/src/popup/lib/sendMessage.ts`:
    ```ts
    import type { Message, Response, MessageType, MessageResponseMap } from 'nightowl-shared-types';

    export async function sendMessage<T extends MessageType>(
      msg: Extract<Message, { type: T }>,
    ): Promise<MessageResponseMap[T]> {
      const res = (await chrome.runtime.sendMessage(msg)) as Response<MessageResponseMap[T]>;
      if (!res.ok) throw new Error(`[${res.error.code}] ${res.error.message}`);
      return res.data;
    }
    ```
- **Acceptance:** typechecks; used by hooks in next task.

### P2-T03 — Popup hooks (~1.5h)

- **Files:**
  - `apps/extension/src/popup/hooks/useTrackingEnabled.ts`:
    ```ts
    import { useCallback, useEffect, useState } from 'react';
    import { sendMessage } from '../lib/sendMessage';
    import { MessageType } from 'nightowl-shared-types';

    export function useTrackingEnabled() {
      const [enabled, setEnabled] = useState<boolean>(true);   // optimistic
      const [loading, setLoading] = useState(true);

      useEffect(() => {
        sendMessage({ type: MessageType.MSG_GET_TRACKING_ENABLED, payload: {} })
          .then((d) => setEnabled(d.enabled))
          .finally(() => setLoading(false));

        const onBroadcast = (msg: any) => {
          if (msg?.type === MessageType.MSG_SETTINGS_CHANGED && msg.payload?.keys?.includes('trackingEnabled')) {
            sendMessage({ type: MessageType.MSG_GET_TRACKING_ENABLED, payload: {} })
              .then((d) => setEnabled(d.enabled));
          }
        };
        chrome.runtime.onMessage.addListener(onBroadcast);
        return () => chrome.runtime.onMessage.removeListener(onBroadcast);
      }, []);

      const toggle = useCallback(async (next: boolean) => {
        setEnabled(next);  // optimistic
        try {
          await sendMessage({ type: MessageType.MSG_SET_TRACKING_ENABLED, payload: { enabled: next } });
        } catch {
          setEnabled(!next);  // revert
        }
      }, []);

      return { enabled, loading, toggle };
    }
    ```
  - `apps/extension/src/popup/hooks/useQuickStats.ts` — analogous; supports `scope` param, refetches on `MSG_SETTINGS_CHANGED` broadcast
  - `apps/extension/src/popup/hooks/useStorageQuota.ts` — analogous
- **Acceptance:** hooks compile; used in next task.

### P2-T04 — Popup UI primitives (~1h)

- **Files:**
  - `apps/extension/src/popup/components/PopupHeader.tsx` — spec UI/UX §5.1.1
  - `apps/extension/src/popup/components/CurrentTimeWindowPill.tsx` — spec UI/UX §5.1.6
  - `apps/extension/src/popup/components/CategorySplitBars.tsx` — spec UI/UX §5.1.5
  - `apps/extension/src/popup/components/TopDomainRow.tsx` — spec UI/UX §5.1.7
  - `apps/extension/src/popup/components/WeekSelector.tsx` — spec UI/UX §5.1.3
  - `apps/extension/src/popup/components/TrackingToggle.tsx` — spec UI/UX §5.1.8
  - `apps/extension/src/popup/components/OpenDashboardButton.tsx`:
    ```tsx
    import { sendMessage } from '../lib/sendMessage';
    import { MessageType } from 'nightowl-shared-types';
    export function OpenDashboardButton() {
      return (
        <button
          className="w-full h-8 rounded-md bg-accent text-text-inverse text-sm font-semibold"
          onClick={() => sendMessage({ type: MessageType.MSG_OPEN_DASHBOARD, payload: { route: '/' } })}
        >
          Open Dashboard
        </button>
      );
    }
    ```
  - `apps/extension/src/popup/components/PopupFooter.tsx` — spec UI/UX §5.1.9
  - `apps/extension/src/popup/components/QuotaWarningBanner.tsx` — spec UI/UX §5.1.2
- **Acceptance:** each component renders in isolation (test manually by importing into `PopupApp`).

### P2-T05 — QuickStats orchestrator (~0.75h)

- **Files:** `apps/extension/src/popup/components/QuickStats.tsx`:
  - Uses `useQuickStats(scope)`.
  - Renders skeleton state (loading), empty state (no data), or full stats (per UI/UX §5.1.4).
  - Applies UI/UX Doc §12 microcopy strings verbatim.
- **Acceptance:**
  - [ ] Load extension, browse a few sites, open popup → quick stats visible.
  - [ ] Empty install (delete DB, reload) → popup shows "No data yet" empty state.

### P2-T06 — PopupApp composition + styles (~0.75h)

- **Files:**
  - `apps/extension/src/popup/PopupApp.tsx`:
    ```tsx
    import { useState } from 'react';
    import { useTrackingEnabled } from './hooks/useTrackingEnabled';
    import { useStorageQuota } from './hooks/useStorageQuota';
    import { PopupHeader } from './components/PopupHeader';
    import { QuotaWarningBanner } from './components/QuotaWarningBanner';
    import { WeekSelector } from './components/WeekSelector';
    import { QuickStats } from './components/QuickStats';
    import { TrackingToggle } from './components/TrackingToggle';
    import { PopupFooter } from './components/PopupFooter';

    export function PopupApp() {
      const { enabled, toggle } = useTrackingEnabled();
      const { warning, fraction } = useStorageQuota();
      const [scope, setScope] = useState<'today' | 'thisWeek' | 'lastWeek'>('today');

      return (
        <div className="w-[400px] h-[560px] bg-bg-elevated text-text-primary flex flex-col overflow-hidden font-sans">
          <PopupHeader trackingEnabled={enabled} />
          {warning && <QuotaWarningBanner usageFraction={fraction} />}
          <WeekSelector value={scope} onChange={setScope} />
          <div className="flex-1 overflow-y-auto">
            <QuickStats scope={scope} trackingEnabled={enabled} />
          </div>
          <TrackingToggle enabled={enabled} onToggle={toggle} />
          <PopupFooter />
        </div>
      );
    }
    ```
  - Update `apps/extension/src/popup/main.tsx`:
    ```tsx
    import React from 'react';
    import ReactDOM from 'react-dom/client';
    import { PopupApp } from './PopupApp';
    import './styles.css';

    ReactDOM.createRoot(document.getElementById('root')!).render(
      <React.StrictMode><PopupApp /></React.StrictMode>
    );
    ```
  - `apps/extension/src/popup/index.html`:
    ```html
    <!doctype html>
    <html><head><meta charset="UTF-8"><title>NightOwl</title></head>
    <body><div id="root"></div><script type="module" src="./main.tsx"></script></body></html>
    ```
  - `apps/extension/src/popup/styles.css`:
    ```css
    @import 'nightowl-shared-tokens/dist/tokens.css';   /* If tokens are shipped as CSS — else inline */
    @tailwind base; @tailwind components; @tailwind utilities;
    html, body, #root { margin: 0; padding: 0; }
    ```
- **Acceptance:**
  - [ ] Popup renders full layout at 400×560 px.
  - [ ] All four states (loading / data / no-data / paused) render correctly.
  - [ ] Toggling tracking off closes any active dwell.
  - [ ] Clicking "Open Dashboard" opens a new tab at the extension-dashboard placeholder URL.

### P2-T07 — PopupSettingsMenu (dropdown from gear) (~0.75h)

- **Satisfies:** popup access to Export, Delete, About (F-12, F-13, popup surfaces).
- **Files:** `apps/extension/src/popup/components/PopupSettingsMenu.tsx` per UI/UX §5.1.10. Handlers for Export and Delete are stubbed until P6.
- **Acceptance:** dropdown opens/closes; items are visible with correct icons.

### P2-T08 — Popup toast + inline modal (`PopupDeleteConfirm`) (~0.75h)

- **Files:**
  - `apps/extension/src/popup/components/Toast.tsx` — simple bottom toast per UI/UX §6.10 (popup variant, smaller)
  - `apps/extension/src/popup/components/PopupDeleteConfirm.tsx` — full-popup overlay per UI/UX §5.1.11 (delete action wired in P6)
- **Acceptance:** components render; toast auto-dismisses at 3s/5s.

**Phase 2 completion criterion:** Journey B stages 1–2 (App Flow §1.2) work end-to-end. Popup is a real, live surface displaying real IndexedDB data.

---

## 6. PHASE 3 — Domain Classification System

**Goal:** Classification is wired into every write; overrides work end-to-end; timezone-change detection invalidates cached reports.

**Build context:** `packages/shared-classifier` (already done in P1-T04) + `extension-background` handlers.

**Satisfies:** F-04 (classification), F-05 (override), EC-05 (timezone change).

Most classification code was written in P1-T04. This phase adds the **override write path** and the **timezone-change dashboard hook** (the dashboard hook actually lives in P4, but the invalidation logic ships here).

### P3-T01 — MSG_SET_DOMAIN_OVERRIDE handler (~0.75h)

- **Files:**
  - `apps/extension/src/background/handlers/setDomainOverride.ts`:
    ```ts
    import { db } from 'nightowl-shared-db';
    import { MessageType, type SetDomainOverrideRequest, type SetDomainOverrideResponse } from 'nightowl-shared-types';

    export async function handleSetDomainOverride(
      payload: SetDomainOverrideRequest,
    ): Promise<SetDomainOverrideResponse> {
      if (payload.category === null) {
        await db.domainOverrides.delete(payload.domain);
      } else {
        await db.domainOverrides.put({
          domain: payload.domain,
          customCategory: payload.category,
          updatedAt: Date.now(),
        });
      }
      // Invalidate ALL cached reports (override applies retroactively)
      await db.weeklyReports.clear();
      // Broadcast
      chrome.runtime.sendMessage({
        type: MessageType.MSG_SETTINGS_CHANGED,
        payload: { keys: ['domainOverrides'] },
      }).catch(() => {});   // catch: "no receivers" is not an error

      return { domain: payload.domain, applied: payload.category };
    }
    ```
  - Wire into `messageRouter.ts`.
- **Acceptance:**
  - [ ] From SW console: `chrome.runtime.sendMessage({type:'MSG_SET_DOMAIN_OVERRIDE', payload:{domain:'youtube.com', category:'EXPLORATORY'}}, r => console.log(r))` returns `{ok:true, data:{domain:'youtube.com', applied:'EXPLORATORY'}}`.
  - [ ] `db.domainOverrides.get('youtube.com')` shows the row.
  - [ ] `db.weeklyReports.count()` returns 0 (invalidated).

### P3-T02 — Verify read-time reclassification via `getVisitsInRangeReclassified` (~0.5h)

The function was written in P1-T05; verify end-to-end:

- **Steps:**
  1. Populate a few visits to `youtube.com` (they'll be classified as `ESCAPIST` from the default map).
  2. Fire `MSG_SET_DOMAIN_OVERRIDE` with `{domain:'youtube.com', category:'EXPLORATORY'}`.
  3. Call `getVisitsInRangeReclassified(startOfToday, now)` from SW console.
  4. Verify the returned rows show `category: 'EXPLORATORY'` and `isOverridden: true` — even though the stored rows still have `category: 'ESCAPIST'` and `isOverridden: false`.
- **Acceptance:**
  - [ ] Reclassification is retroactive and correct.

### P3-T03 — Timezone-change detection helper (~0.5h)

- **Files:**
  - `apps/extension/src/background/timezoneCheck.ts`:
    ```ts
    import { db } from 'nightowl-shared-db';

    /** Called opportunistically. Returns true if tz changed and reports were invalidated. */
    export async function detectAndHandleTimezoneChange(): Promise<boolean> {
      const currentTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const stored = await db.settings.get('lastKnownTimezone');
      if (stored?.value !== currentTz) {
        await db.weeklyReports.clear();
        await db.settings.put({ key: 'lastKnownTimezone', value: currentTz });
        return true;
      }
      return false;
    }
    ```
  - Call once on `runDailyMaintenance()` in `alarmHandler.ts`.
  - Also expose via dashboard on mount (done in P4-T04).
- **Acceptance:**
  - [ ] Manually change `lastKnownTimezone` to `'Fake/TZ'`, fire daily maintenance → `weeklyReports.count()` = 0 and setting reset.

### P3-T04 — Classification tests (`tests/unit/classify.test.ts`) (~1h)

- **Files:** `apps/extension/tests/unit/classify.test.ts` (using Vitest + fake-indexeddb via `apps/extension/vitest.config.ts`)
- **Tests:**
  1. Every domain in `DEFAULT_DOMAIN_MAP` classifies correctly.
  2. `youtube.com` with override `{'youtube.com': 'EXPLORATORY'}` → returns `EXPLORATORY, isOverridden: true`.
  3. Unlisted domain `random-blog.xyz` → returns `EXPLORATORY, isOverridden: false`.
  4. `extractRegistrableDomain('https://en.wikipedia.org/wiki/x')` → `'en.wikipedia.org'` (subdomain preserved because in default map).
  5. `extractRegistrableDomain('https://www.bbc.co.uk/news')` → `'bbc.co.uk'` (multi-part suffix).
  6. `extractRegistrableDomain('chrome://extensions/')` → `null`.
  7. `extractRegistrableDomain('file:///x')` → `null`.
- **Acceptance:** `pnpm --filter nightowl-extension test` — all pass.

### P3-T05 — Time-window bucketing tests (~0.75h)

- **Files:** `apps/extension/tests/unit/timeWindow.test.ts`
- **Tests:**
  1. `bucketTimestamp('2026-06-15T07:00:00Z', 'UTC')` → `MORNING`.
  2. `bucketTimestamp('2026-06-15T11:59:59Z', 'UTC')` → `MORNING` (boundary).
  3. `bucketTimestamp('2026-06-15T12:00:00Z', 'UTC')` → `AFTERNOON`.
  4. `bucketTimestamp('2026-06-15T23:59:00Z', 'UTC')` → `EVENING`.
  5. `bucketTimestamp('2026-06-16T00:00:00Z', 'UTC')` → `NIGHT`.
  6. `bucketTimestamp('2026-06-15T02:00:00Z', 'America/Los_Angeles')` → `EVENING` (02:00 UTC = 19:00 previous day PT).
  7. DST test: bucketing across a spring-forward boundary produces expected windows.
  8. `getIsoWeekStart('2026-06-18T00:00:00Z', 'UTC')` → `'2026-06-15'` (Monday).
- **Acceptance:** all pass.

**Phase 3 completion criterion:** Overrides work, are retroactive, and invalidate all cached reports. Timezone-change detection resets the report cache correctly. Unit tests cover the classifier and bucketer.

---

## 7. PHASE 4 — Web Dashboard Foundation

**Goal:** Dashboard SPA up in both `extension` and `vercel` hosting modes; routing works; AppShell with TopBar/Footer renders; hosting-mode-conditional VercelDemoBanner appears; dashboard can read from IndexedDB in extension mode.

**Build context:** `web-dashboard`.

**Satisfies:** groundwork for F-09, F-10, F-11, F-12, F-13; hosting-mode split (TRD §1.3, C-18, C-19).

### P4-T01 — Vite React scaffold (~1h)

- **Files:**
  - `apps/web-dashboard/package.json` (name: `nightowl-web-dashboard`; deps: `react`, `react-dom`, `react-router-dom@6`, `nightowl-shared-*`, `d3-scale`, `d3-axis`, `d3-selection`, `d3-array`, `d3-time`, `framer-motion`, `lucide-react`, `clsx`, `tailwind-merge`, `zod`; devDeps: `vite`, `@vitejs/plugin-react`, `tailwindcss`, `postcss`, `autoprefixer`, `typescript`, `vitest`, `@testing-library/react`, `jsdom`, `fake-indexeddb`, `@playwright/test`)
  - `apps/web-dashboard/vite.config.ts`:
    ```ts
    import { defineConfig } from 'vite';
    import react from '@vitejs/plugin-react';
    export default defineConfig({
      plugins: [react()],
      server: { port: 5173 },
      build: { outDir: 'dist', sourcemap: false },
    });
    ```
  - `apps/web-dashboard/tsconfig.json`, `tailwind.config.ts` (per UI/UX §2.5 with content globs updated), `postcss.config.cjs`
  - `apps/web-dashboard/vercel.json`:
    ```json
    { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
    ```
  - `apps/web-dashboard/index.html` (Vite entry)
  - `apps/web-dashboard/src/main.tsx`:
    ```tsx
    import React from 'react';
    import ReactDOM from 'react-dom/client';
    import { DashboardApp } from './DashboardApp';
    import './index.css';
    ReactDOM.createRoot(document.getElementById('root')!).render(
      <React.StrictMode><DashboardApp /></React.StrictMode>
    );
    ```
  - `apps/web-dashboard/src/index.css` — Tailwind directives + shared token imports
- **Acceptance:**
  - [ ] `pnpm dev:dashboard` starts server at http://localhost:5173.
  - [ ] Blank page renders (no errors in console).

### P4-T02 — Hosting mode detection + env (~0.5h)

- **Files:**
  - `apps/web-dashboard/src/lib/hostingMode.ts` — paste TRD §1.3 verbatim
  - `apps/web-dashboard/src/lib/env.ts`:
    ```ts
    import { z } from 'zod';
    const Schema = z.object({
      VITE_PUBLIC_APP_URL: z.string().url(),
      VITE_SUPABASE_URL: z.string().url().optional(),
      VITE_SUPABASE_ANON_KEY: z.string().min(1).optional(),
    });
    export const env = Schema.parse(import.meta.env);
    ```
  - `apps/web-dashboard/.env.example`:
    ```
    VITE_PUBLIC_APP_URL=http://localhost:5173
    ```
- **Acceptance:** `console.log(HOSTING_MODE)` from a temp file returns `'vercel'` when running `pnpm dev:dashboard`.

### P4-T03 — UI primitives (~2h)

- **Files:** `apps/web-dashboard/src/components/ui/*` — all primitives per UI/UX Doc §6:
  - `Button.tsx`, `IconButton.tsx`, `Card.tsx`, `Badge.tsx`, `Modal.tsx`, `Toggle.tsx`, `Input.tsx`, `Spinner.tsx`, `Icon.tsx` (lucide-react wrapper), `Tooltip.tsx` (native or Radix-based)
  - `cn.ts` utility: `import { clsx, ClassValue } from 'clsx'; import { twMerge } from 'tailwind-merge'; export const cn = (...a: ClassValue[]) => twMerge(clsx(a));`
- **Acceptance:** each primitive renders with all variants specified in UI/UX §6.

### P4-T04 — Layout components + AppShell (~1h)

- **Files:**
  - `apps/web-dashboard/src/components/layout/AppShell.tsx` — per UI/UX §5.2.1
  - `apps/web-dashboard/src/components/layout/TopBar.tsx` + `TopBarLogo` + `NavLinks` — per UI/UX §5.2.2
  - `apps/web-dashboard/src/components/layout/Footer.tsx` — per UI/UX §12 microcopy
  - `apps/web-dashboard/src/components/layout/VercelDemoBanner.tsx` — per UI/UX §5.2.3, conditional on `HOSTING_MODE === 'vercel'`
- **Acceptance:** page has TopBar + Footer; VercelDemoBanner visible at localhost:5173 but not at chrome-extension://.../dashboard.html.

### P4-T05 — Routing + placeholder routes (~1h)

- **Files:**
  - `apps/web-dashboard/src/DashboardApp.tsx`:
    ```tsx
    import { BrowserRouter, HashRouter, Routes, Route } from 'react-router-dom';
    import { HOSTING_MODE } from './lib/hostingMode';
    import { AppShell } from './components/layout/AppShell';
    import { ShadowScheduleRoute } from './routes/ShadowScheduleRoute';
    import { WeekReportRoute } from './routes/WeekReportRoute';
    import { DomainsRoute } from './routes/DomainsRoute';
    import { SettingsRoute } from './routes/SettingsRoute';
    import { ImportRoute } from './routes/ImportRoute';
    import { NotFoundRoute } from './routes/NotFoundRoute';
    import { DashboardStateProvider } from './state/DashboardStateContext';
    import { ToastProvider } from './components/feedback/ToastProvider';

    // HashRouter in extension mode (chrome-extension://... doesn't handle history API cleanly)
    const Router = HOSTING_MODE === 'extension' ? HashRouter : BrowserRouter;

    export function DashboardApp() {
      return (
        <DashboardStateProvider>
          <ToastProvider>
            <Router>
              <AppShell>
                <Routes>
                  <Route path="/" element={<ShadowScheduleRoute />} />
                  <Route path="/week/:weekId" element={<WeekReportRoute />} />
                  <Route path="/domains" element={<DomainsRoute />} />
                  <Route path="/settings" element={<SettingsRoute />} />
                  {HOSTING_MODE === 'vercel' && <Route path="/import" element={<ImportRoute />} />}
                  <Route path="*" element={<NotFoundRoute />} />
                </Routes>
              </AppShell>
            </Router>
          </ToastProvider>
        </DashboardStateProvider>
      );
    }
    ```
  - `apps/web-dashboard/src/routes/*.tsx` — each returns a placeholder `<h1>` with the route name for now.
- **Acceptance:**
  - [ ] `/`, `/domains`, `/settings`, `/nonexistent` all render appropriate placeholder.
  - [ ] `/import` renders in Vercel mode; is a 404 in extension mode.

### P4-T06 — DashboardStateContext (~1h)

- **Files:**
  - `apps/web-dashboard/src/state/reducer.ts`:
    ```ts
    import type { TimeWindow, BehaviorCategory, HonestLinkedInMode } from 'nightowl-shared-types';
    import { getIsoWeekStart } from 'nightowl-shared-classifier';

    export interface DashboardState {
      currentWeekStart: string;                                   // 'YYYY-MM-DD'
      honestLinkedInMode: HonestLinkedInMode;                     // 'HONEST' default
      selectedTimeWindows: TimeWindow[];                          // all 4 default
      selectedCategories: BehaviorCategory[];                     // all 3 default
      domainSearchQuery: string;
      domainSortBy: 'time' | 'visits' | 'name';
      overrideModalState: { open: boolean; domain: string | null };
      deleteConfirmOpen: boolean;
      deleteConfirmInput: string;
      hoveredCell: { dayOfWeek: number; hourOfDay: number } | null;
    }

    export const initialState: DashboardState = {
      currentWeekStart: getIsoWeekStart(Date.now()),
      honestLinkedInMode: 'HONEST',
      selectedTimeWindows: ['MORNING','AFTERNOON','EVENING','NIGHT'],
      selectedCategories: ['PRODUCTIVE','EXPLORATORY','ESCAPIST'],
      domainSearchQuery: '',
      domainSortBy: 'time',
      overrideModalState: { open: false, domain: null },
      deleteConfirmOpen: false,
      deleteConfirmInput: '',
      hoveredCell: null,
    };

    export type Action =
      | { type: 'SET_WEEK'; weekStart: string }
      | { type: 'SET_HONEST_LINKEDIN'; mode: HonestLinkedInMode }
      | { type: 'SET_TIME_WINDOWS'; windows: TimeWindow[] }
      | { type: 'SET_CATEGORIES'; categories: BehaviorCategory[] }
      | { type: 'SET_DOMAIN_SEARCH'; query: string }
      | { type: 'SET_DOMAIN_SORT'; sortBy: DashboardState['domainSortBy'] }
      | { type: 'OPEN_OVERRIDE_MODAL'; domain: string }
      | { type: 'CLOSE_OVERRIDE_MODAL' }
      | { type: 'OPEN_DELETE_CONFIRM' }
      | { type: 'CLOSE_DELETE_CONFIRM' }
      | { type: 'SET_DELETE_INPUT'; value: string }
      | { type: 'SET_HOVERED_CELL'; cell: DashboardState['hoveredCell'] };

    export function reducer(s: DashboardState, a: Action): DashboardState {
      switch (a.type) {
        case 'SET_WEEK': return { ...s, currentWeekStart: a.weekStart };
        case 'SET_HONEST_LINKEDIN': return { ...s, honestLinkedInMode: a.mode };
        // ... (implement each case)
        default: return s;
      }
    }
    ```
  - `apps/web-dashboard/src/state/DashboardStateContext.tsx` — standard React Context + reducer + URL sync per App Flow §6.2 (query params `?week=`, `?mode=`, `?filter=`).
  - `apps/web-dashboard/src/state/useDashboardState.ts` — selector hook.
- **Acceptance:** state changes propagate via context; URL updates on state changes; page reload restores state from URL.

### P4-T07 — Toast + feedback components (~0.75h)

- **Files:**
  - `apps/web-dashboard/src/components/feedback/ToastProvider.tsx`
  - `apps/web-dashboard/src/components/feedback/Toast.tsx`
  - `apps/web-dashboard/src/components/feedback/LoadingState.tsx`
  - `apps/web-dashboard/src/components/feedback/EmptyState.tsx`
  - `apps/web-dashboard/src/components/feedback/ErrorState.tsx`
  - `apps/web-dashboard/src/components/feedback/QuotaWarningBanner.tsx` (dashboard variant per UI/UX §5.6)
- **Acceptance:** `useToast().push({kind:'success', message:'test'})` from a temp button shows a toast.

### P4-T08 — copy.ts microcopy (~0.5h)

- **Files:** `apps/web-dashboard/src/lib/copy.ts` — paste entire UI/UX Doc §12.2 microcopy table verbatim as a typed const object.
- **Acceptance:** `import { copy } from './lib/copy'; console.log(copy.dashboard.shadow.hero)` returns the string.

### P4-T09 — useCurrentWeekReport hook + Dexie liveQuery integration (~1.5h)

- **Files:**
  - `apps/web-dashboard/src/hooks/useCurrentWeekReport.ts`:
    ```ts
    import { useLiveQuery } from 'dexie-react-hooks';
    import { db } from 'nightowl-shared-db';
    import { getIsoWeekStart } from 'nightowl-shared-classifier';
    import { useDashboardState } from '../state/useDashboardState';

    export function useCurrentWeekReport() {
      const { currentWeekStart } = useDashboardState();
      // Live query returns undefined initially, then the value; also re-fires on writes
      return useLiveQuery(async () => {
        const weekStart = currentWeekStart;
        const cached = await db.weeklyReports.get(weekStart);
        if (cached) return cached.reportData;
        // Cache miss: build now (this will work once P5 fills buildWeeklyReport)
        return null;
      }, [currentWeekStart]);
    }
    ```
  - Install `dexie-react-hooks`: `pnpm --filter nightowl-web-dashboard add dexie-react-hooks`.
- **Acceptance:**
  - [ ] In extension mode, hook returns `null` for a fresh week (no data yet).
  - [ ] After P5 wires the build fn, it returns a real `WeeklyReport`.

### P4-T10 — Wire extension-dashboard entry (~0.5h)

- **Files:**
  - `apps/extension/src/extension-dashboard/index.html`:
    ```html
    <!doctype html>
    <html><head><meta charset="UTF-8"><title>NightOwl Dashboard</title></head>
    <body><div id="root"></div><script type="module" src="./main.tsx"></script></body></html>
    ```
  - `apps/extension/src/extension-dashboard/main.tsx`:
    ```tsx
    // Re-uses the web-dashboard React app; Vite alias resolves the import
    import '../../../web-dashboard/src/main';
    ```
  - Update `apps/extension/vite.config.ts` to include `resolve.alias` for the web-dashboard source, OR use pnpm workspace to reference `nightowl-web-dashboard` (recommended — cleaner):
    - Better approach: publish `nightowl-web-dashboard`'s `src/DashboardApp.tsx` as an entry point in its `package.json`'s `exports` field, then `apps/extension/src/extension-dashboard/main.tsx` imports and renders it directly.
- **Acceptance:**
  - [ ] Build extension, load in Chrome, click Open Dashboard in popup → new tab opens at `chrome-extension://.../src/extension-dashboard/index.html` and renders the full dashboard.
  - [ ] `console.log(HOSTING_MODE)` returns `'extension'`.
  - [ ] `VercelDemoBanner` does NOT appear.

**Phase 4 completion criterion:** Dashboard SPA up in both hosting modes; routing works; state management wired; can query IndexedDB (returns empty/null until P5 aggregation lands).

---

## 8. PHASE 5 — D3 Visualizations

**Goal:** All three signature visualizations render with real data — Shadow Schedule heatmaps, Honest vs. LinkedIn toggle, Weekly Report cards.

**Build context:** `web-dashboard`, `packages/shared-db`.

**Satisfies:** F-09, F-10, F-11.

### P5-T01 — Complete `buildWeeklyReport` aggregation (~2h)

- **Files:** `packages/shared-db/src/aggregation/weeklyReport.ts` — paste Data Doc §5.1 verbatim (replaces the P1 stub).
- **Also implement:** `packages/shared-db/src/aggregation/shadowSchedule.ts` (delegates to `buildHeatmapMatrix`) and `honestVsLinkedIn.ts` (delegates to `buildHonestVsLinkedIn`) — both are actually already inside `weeklyReport.ts` per Data Doc §5.1; expose them individually for direct use.
- **Update:** `useCurrentWeekReport` to build on cache miss:
  ```ts
  export function useCurrentWeekReport() {
    const { currentWeekStart } = useDashboardState();
    return useLiveQuery(async () => {
      const cached = await db.weeklyReports.get(currentWeekStart);
      if (cached) return cached.reportData;

      const weekStartMs = new Date(currentWeekStart + 'T00:00:00').getTime();
      const weekEndMs = weekStartMs + 7 * 24 * 60 * 60 * 1000;
      const weekEndDate = new Date(weekEndMs - 1).toISOString().slice(0, 10);

      const visits = await getVisitsInRangeReclassified(weekStartMs, weekEndMs);
      if (visits.length === 0) return null;

      const report = buildWeeklyReport(visits, currentWeekStart, weekEndDate);
      await db.weeklyReports.put({
        weekStartDate: currentWeekStart,
        weekEndDate,
        reportData: report,
        generatedAt: report.generatedAt,
      });
      return report;
    }, [currentWeekStart]);
  }
  ```
- **Acceptance:**
  - [ ] Unit test on 500 fixture visits: `buildWeeklyReport(visits, ...)` returns valid `WeeklyReport` in < 200 ms (per Data Doc §5.1 budget).
  - [ ] Dashboard extension mode: with real browsing data, `useCurrentWeekReport()` returns a real report on second render.

### P5-T02 — D3 chart utilities (~1.5h)

- **Files:**
  - `apps/web-dashboard/src/charts/d3/colorMap.ts`:
    ```ts
    import type { BehaviorCategory, TimeWindow } from 'nightowl-shared-types';

    export const CATEGORY_COLORS: Record<BehaviorCategory, string> = {
      PRODUCTIVE:  'var(--color-category-productive)',
      EXPLORATORY: 'var(--color-category-exploratory)',
      ESCAPIST:    'var(--color-category-escapist)',
    };
    export const WINDOW_COLORS: Record<TimeWindow, string> = {
      MORNING:   'var(--color-window-morning)',
      AFTERNOON: 'var(--color-window-afternoon)',
      EVENING:   'var(--color-window-evening)',
      NIGHT:     'var(--color-window-night)',
    };
    export const HEAT_SCALE = [
      'var(--color-heat-1)', 'var(--color-heat-2)', 'var(--color-heat-3)',
      'var(--color-heat-4)', 'var(--color-heat-5)',
    ];
    ```
  - `apps/web-dashboard/src/charts/d3/heatmapScales.ts` — sets up `scaleBand` for days, `scaleBand` for hours, and duration→opacity `scaleLinear`.
  - `apps/web-dashboard/src/charts/d3/heatmapAxes.ts` — pure fns returning x-axis and y-axis SVG jsx.
- **Acceptance:** utilities importable and testable in isolation.

### P5-T03 — HeatmapDay + HeatmapNight components (~3h)

- **Files:**
  - `apps/web-dashboard/src/components/shadow/HeatmapCell.tsx` — a `<rect>` with hover/click handlers per UI/UX §5.3.3 (color from `dominantCategory` or heat scale; opacity via `scaleLinear`; stroke on hover)
  - `apps/web-dashboard/src/components/shadow/HeatmapTooltip.tsx` — React portal per UI/UX §5.3.4
  - `apps/web-dashboard/src/components/shadow/HeatmapLegend.tsx` — per UI/UX §5.3.5
  - `apps/web-dashboard/src/components/shadow/HeatmapDay.tsx`:
    ```tsx
    import type { HeatmapMatrix } from 'nightowl-shared-types';
    import { DAY_SELF_HOURS, HEATMAP_VIEWBOX_WIDTH, HEATMAP_VIEWBOX_HEIGHT } from 'nightowl-shared-tokens';
    // ... renders SVG with 7×12 grid of HeatmapCells + axes
    export function HeatmapDay({ matrix }: { matrix: HeatmapMatrix }) { /* per UI/UX §5.3 */ }
    ```
  - `apps/web-dashboard/src/components/shadow/HeatmapNight.tsx` — analogous for `NIGHT_SELF_HOURS`
  - `apps/web-dashboard/src/components/shadow/ShadowSchedule.tsx` — two-column wrapper per UI/UX §5.2.5
  - `apps/web-dashboard/src/components/shadow/ShadowScheduleHeader.tsx` — header per UI/UX §5.2.5
  - Draw-in animation: framer-motion with staggered opacity per UI/UX §7.2
- **Acceptance:**
  - [ ] With real data, Shadow Schedule renders in Extension dashboard: Day Self on left, Night Self on right, cells colored per dominant category.
  - [ ] Hovering a cell shows the tooltip with top 3 domains + duration + category split.
  - [ ] Empty cells render at heat-0 (near-invisible).
  - [ ] Cells with < 60% dominant category render in heat-N scale (neutral).

### P5-T04 — Honest vs. LinkedIn toggle + views (~2.5h)

- **Files:**
  - `apps/web-dashboard/src/components/honest/HonestLinkedInToggle.tsx` — per UI/UX §5.4.2
  - `apps/web-dashboard/src/components/honest/HonestView.tsx` — 3-column layout per UI/UX §5.4.3
  - `apps/web-dashboard/src/components/honest/HonestCategoryColumn.tsx` — per column
  - `apps/web-dashboard/src/components/honest/LinkedInView.tsx` — resume-styled per UI/UX §5.4.4
  - `apps/web-dashboard/src/components/honest/LinkedInAchievementList.tsx`
  - `apps/web-dashboard/src/components/honest/HonestLinkedInGapMeta.tsx`
  - Framer-Motion crossfade per UI/UX §5.4.5
- **Acceptance:**
  - [ ] Toggle at top-right of section switches between Honest (default) and LinkedIn views.
  - [ ] Honest shows 3-column breakdown with category colors.
  - [ ] LinkedIn shows resume-styled card in LinkedIn blue with achievement bullets.
  - [ ] Transition is a 300 ms crossfade (not a hard cut).

### P5-T05 — Weekly Report cards (~2h)

- **Files:**
  - `apps/web-dashboard/src/components/report/WeeklyReport.tsx` — grid orchestrator
  - `apps/web-dashboard/src/components/report/CategorySplitCard.tsx` — per UI/UX §5.2.6
  - `apps/web-dashboard/src/components/report/TopDomainsCard.tsx`
  - `apps/web-dashboard/src/components/report/TimeWindowCard.tsx`
  - `apps/web-dashboard/src/components/report/DaySelfNightSelfCard.tsx`
- **Acceptance:** 4-card grid renders on `xl+`; 2-col on `md+`; 1-col on mobile.

### P5-T06 — Wire ShadowScheduleRoute (~1h)

- **Files:** `apps/web-dashboard/src/routes/ShadowScheduleRoute.tsx`:
  ```tsx
  export function ShadowScheduleRoute() {
    const report = useCurrentWeekReport();
    if (report === undefined) return <LoadingState label={copy.dashboard.shadow.loading} />;
    if (report === null) return <EmptyState icon="moon" title={copy.dashboard.shadow.empty.title} body={copy.dashboard.shadow.empty.body} />;
    return (
      <>
        <ShadowScheduleHeader
          weekStart={report.weekStartDate}
          weekEnd={report.weekEndDate}
          totalDurationMs={report.totalDurationMs}
          totalVisits={report.totalVisits}
        />
        <ShadowSchedule data={report.shadowSchedule} />
        <HonestLinkedInSection data={report.honestVsLinkedIn} />
        <WeeklyReport report={report} />
      </>
    );
  }
  ```
- **Acceptance:** full route renders end-to-end.

### P5-T07 — WeekPicker (~1h)

- **Files:** `apps/web-dashboard/src/components/layout/WeekPicker.tsx` per UI/UX §5.2.4. Only rendered on `/` and `/week/*` routes.
- **Acceptance:** dropdown lists last 12 weeks; selecting a week changes `currentWeekStart` in state and triggers re-fetch.

### P5-T08 — WeekReportRoute (~0.5h)

- **Files:** `apps/web-dashboard/src/routes/WeekReportRoute.tsx` — same as ShadowScheduleRoute but with `useParams()` to grab `weekId` from URL.
- **Acceptance:** navigating to `/week/2026-06-08` displays that week.

### P5-T09 — Reduced-motion + accessibility on heatmap (~0.75h)

- **Files:**
  - `apps/web-dashboard/src/hooks/usePrefersReducedMotion.ts` — standard matchMedia hook
  - Update HeatmapDay/Night to skip staggered animation when reduced motion is preferred
  - Add `aria-labelledby` + hidden `<figcaption>` per UI/UX §8.4 (summary text like "Day Self heatmap: 7 days × 12 hours. Highest activity Wednesday 2 PM with 47 minutes on github.com")
  - Each `HeatmapCell` gets `role="button"`, `tabIndex={0}`, `aria-label="Wednesday 2 PM — 47 minutes, mostly Productive"`, keyboard Enter opens tooltip
- **Acceptance:**
  - [ ] With `prefers-reduced-motion: reduce`, cells appear instantly (no staggered fade).
  - [ ] Screen reader (VoiceOver/NVDA) reads the figcaption summary.
  - [ ] Tab-navigating through cells announces the aria-label for each.

**Phase 5 completion criterion:** Journey B stage 3–5 works end-to-end. Journey C stages 1–3 work.

---

## 9. PHASE 6 — Data Management

**Goal:** Export, delete, quota warning, and 90-day purge all work end-to-end. Domain override UI works from the dashboard.

**Build contexts:** `web-dashboard`, `extension-background`.

**Satisfies:** F-12, F-13, F-15, F-14 (purge already partial in P1); F-05 override UI.

### P6-T01 — Export handler + downloadJson (~1h)

- **Files:**
  - `apps/extension/src/background/handlers/exportAllData.ts`:
    ```ts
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
    ```
  - Wire into `messageRouter.ts`.
  - `apps/web-dashboard/src/lib/downloadJson.ts` — per Data Doc §7.4:
    ```ts
    export function downloadJson(obj: unknown, filename: string): void {
      const json = JSON.stringify(obj, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    ```
  - `apps/web-dashboard/src/components/data/ExportButton.tsx`:
    ```tsx
    export function ExportButton() {
      const [state, setState] = useState<'idle' | 'exporting'>('idle');
      const toast = useToast();
      async function onClick() {
        setState('exporting');
        try {
          const res = await sendMessage({ type: MessageType.MSG_EXPORT_ALL_DATA, payload: {} });
          const filename = `nightowl-export-${new Date().toISOString().slice(0,10)}.json`;
          downloadJson(res.export, filename);
          toast.push({ kind: 'success', message: `Exported ${res.export.counts.visits} visits to ${filename}` });
        } catch {
          toast.push({ kind: 'error', message: copy.dashboard.toast.exportError });
        } finally { setState('idle'); }
      }
      return <Button variant="primary" iconLeft={<Icon name="download" />} loading={state === 'exporting'} onClick={onClick}>Export all data</Button>;
    }
    ```
- **Acceptance:**
  - [ ] Click Export in dashboard → JSON downloads with correct filename.
  - [ ] Opening the JSON confirms structure per Data Doc §7.

### P6-T02 — Delete handler + confirmation modal (~1.5h)

- **Files:**
  - `apps/extension/src/background/handlers/deleteAllData.ts` — paste Data Doc §8.1 verbatim
  - Wire into `messageRouter.ts`.
  - `apps/web-dashboard/src/components/data/DeleteDataButton.tsx`
  - `apps/web-dashboard/src/components/data/DeleteConfirmModal.tsx` — per UI/UX §5.6.4
- **Acceptance:**
  - [ ] Click Delete → modal opens showing counts.
  - [ ] Typing "DELETE" enables the destructive button.
  - [ ] Confirming clears the database in < 2 seconds; toast confirms; dashboard route re-navigates to `/` and shows empty state.
  - [ ] Verify in DevTools → IndexedDB → `nightowl` → `visits` table is empty.

### P6-T03 — SettingsRoute layout (~1h)

- **Files:** `apps/web-dashboard/src/routes/SettingsRoute.tsx` — Sections per UI/UX §5.6.1: Data control, Retention, Sync (stubbed), Privacy, About.
- **Acceptance:** all sections render; Export and Delete buttons functional; other sections show correct copy from `copy.ts`.

### P6-T04 — DomainsRoute + CategoryOverrideModal (~2h)

- **Files:**
  - `apps/web-dashboard/src/components/domains/DomainList.tsx`
  - `apps/web-dashboard/src/components/domains/DomainListControls.tsx`
  - `apps/web-dashboard/src/components/domains/DomainRow.tsx`
  - `apps/web-dashboard/src/components/domains/DomainCategoryBadge.tsx` — per UI/UX §5.5.4
  - `apps/web-dashboard/src/components/domains/CategoryOverrideModal.tsx` — per UI/UX §5.5.5
  - `apps/web-dashboard/src/routes/DomainsRoute.tsx` — orchestrates the above
  - Wire override save → sends `MSG_SET_DOMAIN_OVERRIDE` (handler already exists from P3-T01)
- **Acceptance:**
  - [ ] Domain list renders with real data; search + sort work.
  - [ ] Clicking a category badge opens override modal.
  - [ ] Save → live-updates all charts (Dexie liveQuery invalidation).
  - [ ] Reset returns to default categorization.

### P6-T05 — QuotaWarningBanner + Vercel-mode Import (~1h)

- **Files:**
  - Wire `<QuotaWarningBanner/>` in dashboard AppShell — reads via `useStorageQuota` (mirror of the popup hook, calls `MSG_GET_STORAGE_QUOTA`)
  - `apps/web-dashboard/src/routes/ImportRoute.tsx` (vercel-mode only):
    - Drag-drop file zone
    - Parse JSON, validate against `NightOwlExportSchema` (Data Doc §7.3)
    - On success: write all rows into local Vercel-mode IndexedDB via `db.transaction`, then navigate to `/`
    - Show progress bar during parse; error state per App Flow §8.2
- **Acceptance:**
  - [ ] In vercel mode: `/import` accepts a valid JSON export and populates the local IndexedDB; dashboard shows the imported data.
  - [ ] Invalid JSON shows correct error.
  - [ ] Quota banner appears when `fraction >= 0.80` (test by inserting many rows).

### P6-T06 — Purge-related invalidations verified (~0.5h)

- **Steps:** Just verify the P1-T12 code path fully works end-to-end:
  1. Insert visits with timestamps > 91 days old.
  2. Trigger daily maintenance manually.
  3. Verify visits deleted, weekly reports invalidated for those weeks, `lastAutoPurgeAt` updated.

**Phase 6 completion criterion:** Journey C stage 4–6 (App Flow §1.3) works end-to-end. Every data-management flow tested.

---

## 10. PHASE 7 — Polish + Deploy

**Goal:** Extension bundle passes AMO review criteria; Vercel dashboard is live; demo video recorded.

**Build contexts:** all.

### P7-T01 — Real icons + brand SVG (~1h)

- **Files:**
  - Design + export `apps/extension/public/icons/icon-{16,32,48,128}.png` per UI/UX §11.
  - Update `apps/extension/src/popup/components/PopupHeader.tsx` with the inline crescent-moon SVG.
  - Add `apps/web-dashboard/public/favicon.svg` and `og-image.png` (1200×630).
- **Acceptance:** icons visible in browser toolbar, extension listing, and dashboard tab.

### P7-T02 — Full accessibility audit (~1.5h)

- **Steps:**
  1. Install `@axe-core/react` (dashboard) + axe DevTools browser extension.
  2. Tab-navigate every route; verify visible focus indicators everywhere.
  3. Run axe on `/`, `/domains`, `/settings`, `/import` in vercel mode. Fix any WCAG AA violations.
  4. Screen-reader pass with VoiceOver (macOS) or NVDA (Windows) — verify AppShell landmarks, skip link works, chart alt text present, toasts announced.
  5. Reduced-motion pass: turn on OS reduced motion → verify all animations respect it.
- **Acceptance:** 0 axe violations at AA level. Screen reader can navigate the full dashboard.

### P7-T03 — CI workflow (~0.5h)

- **Files:** `.github/workflows/ci.yml` — paste TRD §11.5 verbatim.
- **Acceptance:** first push to a PR triggers green CI (install, typecheck, lint, test, build all).

### P7-T04 — Build extension .zip for Firefox + Chrome sideload (~0.5h)

- **Files:** `tools/build-extension-zip.ts`:
  ```ts
  import { execSync } from 'node:child_process';
  import { readFileSync } from 'node:fs';
  const pkg = JSON.parse(readFileSync('apps/extension/package.json', 'utf-8'));
  const version = pkg.version;
  execSync(`cd apps/extension/dist && zip -r ../nightowl-${version}.zip .`, { stdio: 'inherit' });
  console.log(`✅ Built apps/extension/nightowl-${version}.zip`);
  ```
- **Acceptance:** `pnpm build:extension` produces `apps/extension/nightowl-1.0.0.zip` that Firefox can install (drag onto about:debugging).

### P7-T05 — Vercel dashboard deploy (~0.5h)

- **Steps:**
  1. Push repo to GitHub.
  2. vercel.com → Add New → Import GitHub repo.
  3. Root directory: `apps/web-dashboard`.
  4. Framework: **Vite**.
  5. Build command: (auto-detected `vite build`).
  6. Environment variables:
     | Key | Value |
     |---|---|
     | `VITE_PUBLIC_APP_URL` | `https://nightowl.vercel.app` (or your custom domain) |
  7. Deploy → wait ~90 seconds.
- **Acceptance:**
  - [ ] `https://nightowl.vercel.app` loads.
  - [ ] `<VercelDemoBanner/>` visible.
  - [ ] `/import` route present.
  - [ ] Full route set navigable.

### P7-T06 — Firefox AMO submission (~1h)

- **Steps:**
  1. Register at addons.mozilla.org/developers.
  2. Submit New Add-on.
  3. Upload `nightowl-1.0.0.zip`.
  4. Choose distribution: "On this site" (public AMO listing).
  5. Fill listing per UI/UX §12.3:
     - Name: "NightOwl"
     - Summary (up to 250 chars): use `store.summary` string
     - Description (long form): use `store.description` copy
     - Categories: "Privacy & Security", "Web Development"
     - License: MIT
     - Support URL: link to GitHub issues
     - Screenshots: 5 shots — landing, popup with data, Shadow Schedule, Honest view, LinkedIn view
  6. Permission justifications (per PRD R-04, listed on submission): use `store.permission.*` strings
  7. Submit for review. Typical AMO review: 1–5 days.
- **Acceptance:**
  - [ ] Listing submitted; you receive AMO confirmation email.
  - [ ] Once approved (may be after MVP ship day): install-from-AMO link works.

### P7-T07 — GitHub Release for Chrome sideload (~0.25h)

- **Steps:**
  1. Tag: `git tag v1.0.0 && git push origin v1.0.0`.
  2. GitHub Releases → Draft new release from tag.
  3. Upload `nightowl-1.0.0.zip` as an asset.
  4. Release notes: brief summary + install instructions (drag zip into chrome://extensions with developer mode on).
- **Acceptance:** GitHub Release page shows the zip; download works.

### P7-T08 — Demo video (~2h)

- **Recording checklist:**
  1. **Setup:** Clean Firefox profile with NightOwl installed. Browse `github.com`, `stackoverflow.com`, `reddit.com`, `youtube.com`, `wikipedia.org` for ~5 minutes over the course of a week (script this by manipulating system time, or use seeded fixture data + Vercel-mode).
  2. **Video script (3 minutes):**
     - 00:00–00:20 — Landing: "This is NightOwl. It shows you the split between your work self and your late-night self."
     - 00:20–00:45 — Show popup: quick stats, category split, top domains, tracking toggle.
     - 00:45–01:30 — Open Dashboard: Shadow Schedule side-by-side (Day Self vs Night Self). Hover a cell → tooltip shows domains.
     - 01:30–02:15 — **The signature moment.** Toggle Honest → LinkedIn: watch the resume view populate. Toggle back: watch the full split emerge with 46% Escapist visible. Pause on the frame.
     - 02:15–02:35 — Weekly Report cards.
     - 02:35–02:50 — Settings → Export → open the JSON in a text editor → "This is everything NightOwl has about me."
     - 02:50–03:00 — Delete data → "Gone. That's the deal."
  3. Record with QuickTime (macOS) or OBS (Windows) at 1440×900 or higher.
  4. No music. Optional voice-over.
  5. Upload to YouTube unlisted; link from GitHub README.
- **Acceptance:** video published; link visible on GitHub README and Vercel landing.

**Phase 7 completion criterion:** Extension + dashboard + demo all live. NightOwl ships.

---

## 11. Final QA Checklist

Manually execute every item. Cross-references every feature (`F-XX`), every user story (`US-XX`), every edge case (`EC-XX`) from Docs 1 and 3.

### 11.1 Extension Install & First Run (Journey A)

- [ ] Install extension in Firefox (from AMO or sideload) — icon appears in toolbar (F-01, Journey A stage 1–2).
- [ ] Install extension in Chrome via sideload — icon appears (F-01).
- [ ] `chrome.alarms.getAll()` shows both `ALARM_DWELL_TICK` and `ALARM_DAILY_MAINTENANCE`.
- [ ] `chrome.storage.local.settingsMirror` shows `{trackingEnabled: true}`.
- [ ] Fresh install opens the dashboard at `#/first-run` (optional friendly onboarding).

### 11.2 Silent Tracking (F-01, F-02, F-03, F-04)

- [ ] Navigate to `github.com` — one visit row written to `nightowl.visits` (US-01a).
- [ ] The row has correct `domain`, `timestamp`, `duration: 0`, `timeWindow` (e.g., AFTERNOON), `category: PRODUCTIVE`.
- [ ] Navigate to `reddit.com` — new row with `category: ESCAPIST`.
- [ ] Navigate to a random unlisted domain (e.g., `example.com`) — new row with `category: EXPLORATORY` (fallback).
- [ ] Rapid navigate to `github.com` twice within 2 seconds — only one row (EC-14 dedupe).
- [ ] Extension emits zero network requests during browsing (verify with DevTools → Network tab on any extension page) (C-03).
- [ ] Close browser, reopen, browse more — new rows added continuously (US-01b).

### 11.3 Incognito (F-08, EC-01, EC-09, EC-23)

- [ ] Open incognito window (extension not granted incognito access by default) → no rows written (US-08a).
- [ ] Manually grant incognito access via `about:addons` → open incognito → still no rows (`incognitoGuard` catches).
- [ ] Firefox private-browsing tabs: no rows.

### 11.4 Popup (F-06, F-07, US-06, US-07)

- [ ] Popup opens at 400×560 px (UI/UX §5.1).
- [ ] `<PopupHeader/>` shows tracking status dot + label.
- [ ] Current time-window pill correct for current time (F-03).
- [ ] Category split bars show real percentages summing to ~100%.
- [ ] Top 3 domains listed with mono font, correct durations, category dots.
- [ ] `<WeekSelector/>` switches between Today / This Week / Last Week and stats update.
- [ ] Toggle tracking OFF — dot turns gray, label says "Paused"; navigate to a site → no new row written (F-07).
- [ ] Toggle back ON — dot turns mint, label says "Tracking"; navigate → new row (US-07a).
- [ ] Close browser, reopen → tracking toggle state persists (US-07b).
- [ ] "Open Dashboard" opens dashboard in new tab (Journey B stage 2).
- [ ] Settings gear opens dropdown with Export, Delete, About items.

### 11.5 Empty States

- [ ] Fresh install (or after delete): popup shows "No data yet" empty state (US-06).
- [ ] Dashboard fresh install: `/` shows empty state per UI/UX Doc §5 EmptyState.

### 11.6 Dashboard: Shadow Schedule (F-09, US-09)

- [ ] Open dashboard from popup → new tab loads `chrome-extension://.../dashboard.html`.
- [ ] `HOSTING_MODE === 'extension'` (no VercelDemoBanner) (TRD §1.3).
- [ ] Shadow Schedule renders two side-by-side heatmaps: Day Self and Night Self (US-09a).
- [ ] Cell colors match dominant category when ≥60% (Productive green, Exploratory blue, Escapist rose-pink) (US-09b, UI/UX §2.4).
- [ ] Mixed cells render in heat-N scale (neutral gradient).
- [ ] Empty cells nearly invisible.
- [ ] Hover any populated cell → tooltip shows top 3 domains + duration + category split (US-09c).
- [ ] Keyboard-tab to a cell + Enter → tooltip opens.
- [ ] With `prefers-reduced-motion: reduce`, cells appear instantly (US-030-equivalent).

### 11.7 Dashboard: Honest vs. LinkedIn (F-10, US-10)

- [ ] Toggle defaults to `HONEST` (UI/UX §5.4.2).
- [ ] Honest view shows 3 columns: Productive (green), Exploratory (blue), Escapist (rose-pink) (US-10a).
- [ ] Each column: marquee duration, % of total, category-colored bar, top 5 domains.
- [ ] Toggle to LinkedIn → resume-styled view in LinkedIn blue, only Productive time, achievement bullets (US-10a).
- [ ] Transition is a smooth 300 ms crossfade (US-10b).
- [ ] Toggle back to Honest → 46% Escapist (or whatever the real number is) is now visible.

### 11.8 Dashboard: Weekly Report (F-11, US-11)

- [ ] 4-card grid: Category Split, Top Domains, Time Windows, Day/Night (US-11a).
- [ ] First open: report is computed (Dexie miss). Refresh page → second open uses cached report < 500 ms (US-11b).

### 11.9 Domain Override (F-05, US-05)

- [ ] Navigate to `/domains` — list of every tracked domain with badge + duration + visits.
- [ ] Sort by time / visits / name works.
- [ ] Search filters the list.
- [ ] Click a category badge on `youtube.com` → CategoryOverrideModal opens (US-05a).
- [ ] Select Exploratory → Save → toast confirms; badge updates.
- [ ] Return to `/` — Shadow Schedule reflects new categorization for `youtube.com` retroactively (US-05b).
- [ ] Verify Dexie: `db.domainOverrides.get('youtube.com')` has the row.
- [ ] Reset → override removed; badge returns to default.

### 11.10 Export (F-12, US-12)

- [ ] Click Export in popup Settings → JSON downloads (Journey C stage 4).
- [ ] Click Export in dashboard Settings → same.
- [ ] Filename: `nightowl-export-YYYY-MM-DD.json`.
- [ ] Open JSON in text editor → structure matches Data Doc §7.1 (US-12b).
- [ ] `counts.visits` matches `data.visits.length`.
- [ ] Vercel mode: `/import` accepts this JSON and repopulates dashboard.

### 11.11 Delete (F-13, US-13)

- [ ] Click Delete in dashboard Settings → modal opens showing counts.
- [ ] Buttons: Cancel + destructive Delete (disabled) (US-13b).
- [ ] Type "DELETE" → destructive button enables.
- [ ] Confirm → deletion completes in < 2 s (US-13a).
- [ ] Toast confirms.
- [ ] Dashboard navigates to `/`, shows empty state.
- [ ] Verify Dexie: all 4 tables empty except `settings` (re-seeded with defaults).
- [ ] Popup opens: shows empty state.
- [ ] Browsing again produces new visits (extension re-initialized cleanly).

### 11.12 Auto-Purge (F-14, US-14)

- [ ] Insert a fake visit with `timestamp = Date.now() - 91 * 24 * 60 * 60 * 1000` (91 days ago) via SW console: `db.visits.add({domain:'test.com', timestamp: <old>, duration:0, timeWindow:'AFTERNOON', category:'ESCAPIST', isOverridden:false})`.
- [ ] Manually trigger daily maintenance from SW console (or wait for it).
- [ ] Verify the old row is deleted.
- [ ] Verify `settings.lastAutoPurgeAt` is updated.

### 11.13 Quota Warning (F-15, US-15, EC-07)

- [ ] Simulate high usage: insert 10,000 fake visits.
- [ ] `getQuotaStatus()` returns `fraction > 0.80`.
- [ ] Popup shows QuotaWarningBanner.
- [ ] Dashboard shows QuotaWarningBanner sticky at top.
- [ ] Clicking Export from banner works.

### 11.14 Edge Cases

- [ ] **EC-04**: Force SW termination (via chrome://serviceworker-internals → Stop) → navigate to a new tab → SW wakes up, event still handled correctly (row written).
- [ ] **EC-05**: Change system timezone → open dashboard → cached weekly reports cleared; report rebuilt with new bucketing.
- [ ] **EC-06**: Test on DST spring-forward day: cells for 2–3 AM missing on that Sunday (correct behavior).
- [ ] **EC-11**: Open popup while SW is cold — loading state visible for ~250 ms, then data loads.
- [ ] **EC-13**: Open 3 dashboards simultaneously in 3 tabs; make a change in one → other two update via Dexie live queries within ~50 ms.
- [ ] **EC-15**: Navigate to `about:blank` between real URLs → no visit row for `about:blank`.
- [ ] **EC-16**: Paste `javascript:alert(1)` in address bar → no visit row.
- [ ] **EC-20**: Vercel-mode `/import` with a 30 MB file → warning modal appears; import proceeds if confirmed.
- [ ] **EC-21**: Vercel-mode `/import` with a non-NightOwl JSON → clear error message.
- [ ] **EC-22**: Bump extension version → reload → migration runs (no data lost).
- [ ] **EC-25**: Simulate corrupted IndexedDB (delete via DevTools mid-op) → dashboard shows Dexie open error state.

### 11.15 Cross-Browser

- [ ] Full checklist re-run in Firefox after Chrome.
- [ ] Both browsers: extension icon renders, popup renders, dashboard opens, all core flows work.

### 11.16 Deployment

- [ ] `nightowl.vercel.app` reachable.
- [ ] VercelDemoBanner visible.
- [ ] JSON import works end-to-end.
- [ ] Extension `.zip` on GitHub Releases downloads and installs cleanly (Firefox drag-onto-debugging + Chrome load-unpacked).
- [ ] AMO listing submitted (may not be approved yet).
- [ ] Demo video uploaded and linked from README.

### 11.17 Privacy (C-01..C-08)

- [ ] Zero network requests emitted by the extension during any browsing session (verify with a full DevTools Network capture on the SW).
- [ ] `manifest.json`'s `host_permissions: []` (no host permissions).
- [ ] Source code publicly visible on GitHub.
- [ ] Privacy statement in README + linked from dashboard footer.

---

## 12. Maintenance Plan (Post-Ship)

Documented in `docs/MAINTENANCE.md`:

| Cadence | Task |
|---|---|
| Weekly | Check Firefox AMO reviews for user feedback; triage GitHub issues. |
| Monthly | `pnpm audit --prod`; bump minor deps; retest all flows in Firefox + Chrome. |
| Quarterly | Review `DEFAULT_DOMAIN_MAP` against reported misclassifications; add ~10 new domains. |
| Quarterly | Review Vercel bandwidth usage (dashboard's demo-mode footprint should be tiny). |
| As needed | Sync `manifest_version` and MV3 spec — Chrome and Firefox occasionally tweak the semantics. Watch release notes. |

---

## 13. Cross-Document Trace Matrix

Every PRD MVP feature ↔ implementing tasks:

| Feature | Task(s) |
|---|---|
| F-01 Silent tracking | P1-T11 (tabTracker, visitWriter) |
| F-02 Local IndexedDB | P1-T05 (shared-db package), P1-T11 |
| F-03 Time-of-day bucketing | P1-T04 (bucketTimestamp), P1-T11 |
| F-04 Behavior classification | P1-T04 (classifier), P1-T11 |
| F-05 Category override | P3-T01, P6-T04 |
| F-06 Popup quick stats | P2-T05 (QuickStats), P2-T06 (PopupApp) |
| F-07 Tracking toggle | P2-T01 (handlers), P2-T03 (hook), P2-T04 (component) |
| F-08 Incognito exclusion | P1-T09, P1-T11 |
| F-09 Shadow Schedule | P5-T02, P5-T03, P5-T06 |
| F-10 Honest vs. LinkedIn | P5-T04 |
| F-11 Weekly Report | P5-T01, P5-T05, P5-T06 |
| F-12 JSON export | P6-T01 |
| F-13 One-click delete | P6-T02 |
| F-14 Auto-purge | P1-T12, P6-T06 |
| F-15 Quota warning | P1-T11 (write-side EC-07), P6-T05 (UI) |

Every user story ↔ tested in QA checklist (§11). Every edge case (`EC-01`..`EC-25`) ↔ line item in §11.14 or naturally handled by the flow tests.

---

## 14. Closing Notes

This Implementation Plan, combined with Documents 1–5, is a complete and self-contained spec for building NightOwl from an empty directory to a shipped browser extension + dashboard. The build order is:

1. **Doc 1 (PRD)** — what we're building, who for, why it's unusual.
2. **Doc 2 (TRD)** — the three-context architecture, MV3 service worker lifecycle, monorepo, hosting modes.
3. **Doc 3 (App Flow)** — every journey, every screen, every message, every edge case.
4. **Doc 4 (UI/UX)** — Night Ledger aesthetic, every pixel, every microcopy string.
5. **Doc 5 (Data & Storage)** — the Dexie schema, every TypeScript type, the 78-domain classifier, the message contract, the export format, the delete sequence.
6. **Doc 6 (this)** — 58 ordered tasks across 7 phases, environment setup from zero, QA checklist against every feature, deploy checklist, demo video script.

One monorepo. One IndexedDB. Zero network requests. Two free hosting services. Total operating cost: **$0.00**.

An AI coding assistant (Cursor / Bolt / Lovable) loaded with all six documents should be able to:

1. Read Doc 1 to understand what NightOwl is and refuses to be.
2. Read Doc 2 to understand the three build contexts and the MV3 service worker's behavior.
3. Read Doc 3 to understand every state and every message.
4. Read Doc 4 to render everything with the right pixel decisions.
5. Read Doc 5 to know exactly what to store, in what shape, in what table.
6. Execute this Doc 6 phase by phase, task by task.

The product is silent by design. The extension watches quietly. The dashboard shows you what it saw. What you do with that is your business — which is exactly why the data stays on your device.

Ship it. 🌙

---

