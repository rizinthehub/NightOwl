# DOCUMENT 3 — App Flow Document

**Project Name:** NightOwl
**Document Version:** 1.0
**Document Type:** App Flow Document
**Status:** Approved for Implementation
**Last Updated:** 2026-06-20
**References:** PRD (Doc 1) — F-01..F-15, personas Kavya/Diego/Wren, three build contexts; TRD (Doc 2) — §1 topology, §2 file structure, §3 MV3 architecture, §6 D3 charts

---

## 1. Three User Journey Maps

Every journey below traces exact events, exact messages, exact IndexedDB writes/reads, and exact React re-renders. Component names and message types are the ones frozen in TRD §12.

### 1.1 Journey A — Install → First Browse → Data Appears in Popup

Primary persona: **Kavya** (first-time user on Firefox on her MacBook).

```
═══════════════════════════════════════════════════════════════════
STAGE 1 — INSTALL (t = 0)
═══════════════════════════════════════════════════════════════════

Kavya visits Firefox AMO listing → clicks "Add to Firefox" → confirms permission dialog:
  Permission requested: "Access browser tabs" (chrome.tabs)
  Permission requested: "Store data" (chrome.storage + unlimitedStorage)
  Permission requested: "Manage alarms" (chrome.alarms)
  → She reviews permissions per PRD R-04 mitigation; approves.

Firefox installs the extension.

  Extension unpacks to moz-extension://<uuid>/
  Service worker (background/index.ts) is registered.
  Popup HTML (popup/index.html) is registered against toolbar action.
  extension-dashboard HTML (extension-dashboard/index.html) is registered
    as web_accessible_resources.

═══════════════════════════════════════════════════════════════════
STAGE 2 — SERVICE WORKER FIRST BOOT + onInstalled (t = 0 + ~50ms)
═══════════════════════════════════════════════════════════════════

The service worker wakes for the first time.

  background/index.ts runs top-level side effects:
    chrome.runtime.onInstalled.addListener(onInstalled)
    chrome.tabs.onUpdated.addListener(onTabUpdated)
    chrome.tabs.onActivated.addListener(onTabActivated)
    chrome.tabs.onRemoved.addListener(onTabRemoved)
    chrome.alarms.onAlarm.addListener(onAlarm)
    chrome.runtime.onMessage.addListener(onMessage)

  onInstalled fires (reason: 'install'):
    → seedFirstInstallSettings():
        NightOwlDB.open()  // creates database + tables
        NightOwlDB.settings.bulkPut([
          { key: 'trackingEnabled',   value: true },
          { key: 'firstInstallDate',  value: Date.now() },
          { key: 'syncEnabled',       value: false },
          { key: 'quotaWarningShown', value: false },
          { key: 'schemaVersion',     value: 1 },
        ])
        chrome.storage.local.set({ settingsMirror: { trackingEnabled: true } })
    → registerAlarms():
        chrome.alarms.create('ALARM_DWELL_TICK',        { periodInMinutes: 1 })
        chrome.alarms.create('ALARM_DAILY_MAINTENANCE', { periodInMinutes: 1440 })

  Optional first-run behavior (F-01 friendly onboarding):
    → chrome.tabs.create({ url: chrome.runtime.getURL('src/extension-dashboard/index.html#first-run') })
      Opens the dashboard in a new tab with the "Welcome — no data yet" empty state.

═══════════════════════════════════════════════════════════════════
STAGE 3 — FIRST BROWSING EVENT (t = 0 + ~2min)
═══════════════════════════════════════════════════════════════════

Kavya types "github.com" in her address bar and hits Enter.

  Firefox loads github.com.
  Multiple chrome.tabs.onUpdated events fire on this tab, e.g.:
    - status: 'loading', url: 'https://github.com/'
    - status: 'loading', url: 'https://github.com/'
    - status: 'complete', url: 'https://github.com/'

  onTabUpdated(tabId, changeInfo, tab) runs on each:
    Guard 1: if (changeInfo.status !== 'complete') return.
    Guard 2: if (!changeInfo.url) return.
    Guard 3: if (tab.incognito === true) return.  // F-08
    Guard 4: if (!(await isTrackingEnabled())) return.  // F-07 gate
    Guard 5: extractRegistrableDomain(tab.url):
        → 'github.com' (accepted; not chrome://, not file://)

  Read active dwell for this tabId from chrome.storage.session:
    getActiveDwell()  →  null (no prior dwell for this tabId)

  Anti-flood check:
    Query NightOwlDB.visits.where('[domain+timestamp]')
      .between(['github.com', now - MIN_INTER_VISIT_MS], ['github.com', now])
      → empty. Not a rapid repeat.

  Classify:
    overrides = await NightOwlDB.domainOverrides.toArray() → []
    classifyDomain('github.com', overrides)
      → { category: 'PRODUCTIVE', isOverridden: false }
        (from DEFAULT_DOMAIN_MAP)

  Bucket:
    bucketTimestamp(now, localTz)  →  'AFTERNOON'  (say it's 2:47pm)

  Write visit row:
    await NightOwlDB.visits.add({
      domain: 'github.com',
      timestamp: now,
      duration: 0,                    // updated on close
      timeWindow: 'AFTERNOON',
      category: 'PRODUCTIVE',
      isOverridden: false,
    })

  Open new dwell:
    setActiveDwell({
      tabId, domain: 'github.com', fullUrl: tab.url,
      windowId: tab.windowId, startedAt: now,
      isIncognito: false, visitRowId: <newRowId>,
    })

  Mark this week's report as stale:
    await NightOwlDB.weeklyReports.delete(getIsoWeekStart(now))  // no-op if none exists

  Total handler wall-clock: ~3ms (well under F-01 5ms budget).

═══════════════════════════════════════════════════════════════════
STAGE 4 — KAVYA OPENS THE POPUP (t = 0 + ~3min)
═══════════════════════════════════════════════════════════════════

Kavya clicks the NightOwl toolbar icon.

  Firefox opens popup/index.html in a 400×560 window.
  React root mounts:
    <PopupApp />
      → <PopupHeader />         (renders immediately, no data needed)
      → <QuickStats />          (mounts loading state)
      → <TrackingToggle />      (mounts optimistic state, syncs)
      → <OpenDashboardButton /> (renders immediately)
      → <PopupFooter />         (renders immediately)

  <QuickStats /> mounts:
    useQuickStats() hook fires:
      chrome.runtime.sendMessage({
        type: 'MSG_GET_QUICK_STATS',
        payload: { asOfTimestamp: Date.now(), windowSize: 'today' }
      })

  Service worker wakes (if asleep):
    messageRouter.onMessage(msg, sender, sendResponse):
      handleAsync(msg):
        handlers/getQuickStats.ts:
          startOfToday = getStartOfLocalDay(payload.asOfTimestamp)
          visits = await NightOwlDB.visits
            .where('timestamp').aboveOrEqual(startOfToday).toArray()
          overrides = await NightOwlDB.domainOverrides.toArray()
          overridesMap = Object.fromEntries(overrides.map(o => [o.domain, o.customCategory]))

          // Reclassify at read-time (TRD §5.4)
          for (const v of visits) {
            const c = classifyDomain(v.domain, overridesMap)
            v.category = c.category
            v.isOverridden = c.isOverridden
          }

          quickStats = {
            currentTimeWindow: bucketTimestamp(now, localTz),  // 'AFTERNOON'
            todayCategorySplit: { PRODUCTIVE: <ms>, EXPLORATORY: <ms>, ESCAPIST: <ms> },
            topDomainsToday: [ {domain, durationMs, category, visitCount} × 3 ],
            todayTotalVisits: visits.length,
            todayTotalDurationMs: sum(visits.map(v => v.duration)),
          }
        return { ok: true, data: quickStats }

    Response returned to popup within ~40ms.

  <QuickStats /> re-renders with data:
    Shows: "Currently in AFTERNOON"
           "1 visit today · 3 seconds tracked"  (yes, this is real; Kavya just installed)
           Top domains: github.com (Productive)

  <TrackingToggle /> also messaged during mount:
    useTrackingEnabled() hook →
      chrome.runtime.sendMessage({ type: 'MSG_GET_TRACKING_ENABLED' })
      Response: { ok: true, data: { enabled: true } }
    Toggle renders in the ON position.

═══════════════════════════════════════════════════════════════════
STAGE 5 — KAVYA CLOSES POPUP, RETURNS TO BROWSING (t = 0 + ~4min)
═══════════════════════════════════════════════════════════════════

  Popup React tree unmounts. All popup state discarded.
  Extension state is unchanged: visit row persisted, dwell active in session.

  Kavya continues browsing throughout the afternoon.
  Every navigation follows Stage 3 pipeline.
  ALARM_DWELL_TICK fires every 60s:
    - Reads active dwell.
    - If (now - startedAt) > MIN_DWELL_MS, updates the corresponding
      visit row's duration to (now - startedAt).
    - Does NOT close the dwell — just updates duration for accuracy.

  Eventually she navigates to reddit.com at 23:42 (that night):
    → classified 'ESCAPIST' via DEFAULT_DOMAIN_MAP
    → bucketTimestamp → 'EVENING'
    → visit row written.

  She closes her laptop at 2:15am with an active dwell on reddit.com.
  Service worker terminates soon after.
  Active dwell survives in chrome.storage.session (browser session-scoped).

═══════════════════════════════════════════════════════════════════
STAGE 6 — NEXT MORNING (t = +18h)
═══════════════════════════════════════════════════════════════════

  Kavya opens her laptop, Firefox resumes.
  chrome.storage.session was cleared on browser restart.
  activeDwell is null. The previous dwell's duration was last updated at
  the final ALARM_DWELL_TICK before laptop close — so it captured most
  of the actual dwell duration.

  She opens the popup. QuickStats now shows two days' worth of data.
  Onward, tracking is invisible and continuous.
```

**Total data footprint after Journey A's first browsing session:** ~30 visit rows, ~5 KB in IndexedDB. Zero network requests emitted by the extension.

### 1.2 Journey B — Popup → View Quick Stats → Open Dashboard

Primary persona: **Diego** (returning user, ~10 days of data collected).

```
═══════════════════════════════════════════════════════════════════
STAGE 1 — DIEGO OPENS THE POPUP (t = 0)
═══════════════════════════════════════════════════════════════════

Diego clicks the NightOwl icon.

  <PopupApp/> mounts.
  <QuickStats/> fires MSG_GET_QUICK_STATS as in Journey A.
  Response returns in ~50ms.

  Displayed:
    - "Currently in EVENING"
    - Category split visualized as three horizontal bars:
        PRODUCTIVE  ██████░░░░░░  38%
        EXPLORATORY ███░░░░░░░░░  19%
        ESCAPIST    ████████░░░░  43%
    - Top domains today: youtube.com (Escapist), github.com (Productive),
      stackoverflow.com (Productive)
    - Total: 47 visits · 3h 24m tracked

  <WeekSelector/> at top: shows "This week" / "Last week" toggle.
  <TrackingToggle/> shows ON.

═══════════════════════════════════════════════════════════════════
STAGE 2 — DIEGO CLICKS "OPEN DASHBOARD" (t = +12s)
═══════════════════════════════════════════════════════════════════

  <OpenDashboardButton/> onClick:
    chrome.runtime.sendMessage({
      type: 'MSG_OPEN_DASHBOARD',
      payload: { route: '/' }
    })

  Service worker → handlers/openDashboard.ts:
    dashboardUrl = chrome.runtime.getURL('src/extension-dashboard/index.html')
    chrome.tabs.create({ url: dashboardUrl + '#/' })
    return { ok: true, data: { opened: true } }

  A new browser tab opens at:
    moz-extension://<uuid>/src/extension-dashboard/index.html#/

  Popup remains open until Diego dismisses it or Firefox auto-closes it
  (popups close on focus loss when a new tab opens).

═══════════════════════════════════════════════════════════════════
STAGE 3 — DASHBOARD BOOTSTRAP (t = +12s + ~200ms)
═══════════════════════════════════════════════════════════════════

  Dashboard bundle loads.
  <DashboardApp/> mounts.
    HOSTING_MODE resolves to 'extension' (window.location.protocol === 'moz-extension:')

  Router matches '/' → <ShadowScheduleRoute/>.
  <AppShell/> renders <TopBar/> + <main/>.
  <VercelDemoBanner/> is NOT rendered (HOSTING_MODE === 'extension').

  <ShadowScheduleRoute/> mounts:
    <ShadowSchedule/> component invoked.

    useCurrentWeekReport() hook:
      weekStart = getIsoWeekStart(now)  // 'YYYY-MM-DD' (Monday)
      cached = await NightOwlDB.weeklyReports.get(weekStart)
      if (cached && !isStale(cached)) return cached.reportData

      // Cache miss or stale — rebuild.
      visits = await NightOwlDB.visits
        .where('timestamp').between(weekStartMs, weekEndMs).toArray()
      overrides = await NightOwlDB.domainOverrides.toArray()
      overridesMap = ...
      // Apply overrides at read-time (retroactive).
      for (const v of visits) reclassify(v, overridesMap)

      report = buildWeeklyReport(visits)  // pure aggregation
      await NightOwlDB.weeklyReports.put({
        weekStartDate: weekStart,
        weekEndDate: weekEnd,
        reportData: report,
        generatedAt: now,
      })
      return report

    Total: 130ms on Diego's data (~2,400 visits this week).

  useShadowScheduleData() hook:
    Uses the report to produce ShadowScheduleData
      { daySelf, nightSelf }
    Memoized so a re-render doesn't recompute.

═══════════════════════════════════════════════════════════════════
STAGE 4 — DASHBOARD FIRST PAINT (t = +12s + ~700ms)
═══════════════════════════════════════════════════════════════════

  <ShadowSchedule/> renders:
    Left column: <HeatmapDay data={daySelf}/>
      Renders <svg viewBox="0 0 480 320">
        d3-scale sets up scaleBand (days) and scaleBand (hours)
        84 <HeatmapCell/> components (7 days × 12 hours)
        Each cell colored per dominantCategory + intensity
        Axis renders day labels + hour labels
      Total render: ~180ms

    Right column: <HeatmapNight data={nightSelf}/>
      Same as above with hours 18–23, 0–5.

    <HeatmapLegend/> underneath.

  <HonestLinkedInToggle/> at top-right of the shadow schedule section.
    Default state: 'HONEST' (per UI/UX §5.7 default).
    <HonestView/> or <LinkedInView/> renders in a card below the heatmaps.

  <WeeklyReport/> renders further down:
    <CategorySplitCard/>
    <TopDomainsCard/>
    <TimeWindowCard/>

  Diego sees his week visualized. TTI: ~700ms (well under 2s F-11 NFR).

═══════════════════════════════════════════════════════════════════
STAGE 5 — DIEGO HOVERS A HEATMAP CELL (t = +30s)
═══════════════════════════════════════════════════════════════════

  Diego moves his mouse over the Wednesday 11pm cell in the Night Self heatmap.

  <HeatmapCell/> onMouseEnter:
    setHoveredCell({ dayOfWeek: 2, hourOfDay: 23 })

  <HeatmapTooltip/> renders near cursor:
    Shows:
      "WED · 11 PM"
      Total: 47m 12s
      1. youtube.com — 32m (Escapist)
      2. reddit.com — 11m (Escapist)
      3. wikipedia.org — 4m (Exploratory)
    Category-split mini-bar underneath.

  This is the moment Diego realizes his "learning YouTube" is mostly at 11pm.

═══════════════════════════════════════════════════════════════════
STAGE 6 — HE CLICKS ON A CELL (t = +45s)
═══════════════════════════════════════════════════════════════════

  <HeatmapCell/> onClick:
    Router navigates to /week/current?day=WED&hour=23  (V2 drill-down)
    In MVP, click is a no-op; hover is the only interaction.

  (V2 F2-03 will implement a drill-down modal.)
```

**Total user-perceived latency across Journey B:** popup open (~250ms) + dashboard load (~700ms) = under 1 second between click and full render.

### 1.3 Journey C — View Shadow → Toggle Honest/LinkedIn → Export → Delete

Primary persona: **Wren** (has been using NightOwl for ~6 weeks, has substantial data).

```
═══════════════════════════════════════════════════════════════════
STAGE 1 — DASHBOARD OPEN (t = 0)
═══════════════════════════════════════════════════════════════════

Wren opens the extension-bundled dashboard.
<ShadowScheduleRoute/> renders the current week's Shadow Schedule.

═══════════════════════════════════════════════════════════════════
STAGE 2 — WREN TOGGLES HONEST → LINKEDIN (t = +10s)
═══════════════════════════════════════════════════════════════════

  Wren clicks <HonestLinkedInToggle/>.

  Toggle onClick:
    dispatch({ type: 'SET_HONEST_MODE', payload: 'LINKEDIN' })
    (via DashboardStateContext reducer)

  <HonestView/> unmounts (Framer Motion exit: opacity 1→0, y 0→-8, 150ms).
  <LinkedInView/> mounts (Framer Motion enter: opacity 0→1, y 8→0, 200ms).

  <LinkedInView/> data source:
    useCurrentWeekReport().honestVsLinkedIn.linkedIn
    = {
        productiveTimeMs: 84,240,000,   // 23h 24m
        productiveDomains: [
          { domain: 'github.com', durationMs: 34_200_000, ... },
          { domain: 'notion.so',  durationMs: 21_600_000, ... },
          { domain: 'docs.google.com', durationMs: 12_000_000, ... },
          { domain: 'jira.atlassian.net', durationMs: 9_000_000, ... },
          { domain: 'stackoverflow.com', durationMs: 7_440_000, ... },
        ],
        achievementBlurbs: [
          "Spent 9h 30m on github.com",
          "Deep-dived stackoverflow.com for 2h 4m",
          "Collaborated on docs.google.com for 3h 20m",
          ...
        ]
      }

  Renders as a resume-styled card:
    "Wren's Productive Week"
    "23 hours 24 minutes of focused work"
    - 9h 30m on github.com
    - 6h 00m on notion.so
    - 3h 20m on docs.google.com
    - ...
    (Muted colors, LinkedIn-blue accent per UI/UX §5.7)

  Total time reported: 23h 24m.

═══════════════════════════════════════════════════════════════════
STAGE 3 — WREN TOGGLES BACK TO HONEST (t = +18s)
═══════════════════════════════════════════════════════════════════

  Toggle click again.
  <HonestView/> renders:

    "Wren's Honest Week"
    "58 hours 12 minutes tracked"

    Three parallel columns:
      PRODUCTIVE (green)    23h 24m  40%
      EXPLORATORY (blue)     8h 12m  14%
      ESCAPIST (red/pink)   26h 36m  46%   ← this is the number Wren wasn't ready for

    Below each column: top 5 domains with per-domain time.
    ESCAPIST column shows: reddit.com 8h 12m, instagram.com 6h 40m,
      youtube.com 5h 30m, twitter.com 4h 08m, netflix.com 2h 06m

  The moment is designed to be quiet, not scolding.
  Aesthetic per UI/UX §1: honest, restrained, dark.

═══════════════════════════════════════════════════════════════════
STAGE 4 — WREN EXPORTS THEIR DATA (t = +90s)
═══════════════════════════════════════════════════════════════════

  Wren scrolls to Settings-level controls at bottom of dashboard.
  Clicks <ExportButton/>.

  ExportButton onClick:
    setState('exporting')
    chrome.runtime.sendMessage({
      type: 'MSG_EXPORT_ALL_DATA',
      payload: {}
    })

  Service worker → handlers/exportAllData.ts:
    const [visits, overrides, reports, settings] = await Promise.all([
      NightOwlDB.visits.toArray(),
      NightOwlDB.domainOverrides.toArray(),
      NightOwlDB.weeklyReports.toArray(),
      NightOwlDB.settings.toArray(),
    ])
    export = {
      schemaVersion: 1,
      exportedAt: Date.now(),
      exportedBy: 'nightowl-1.0.0',
      counts: {
        visits: visits.length,
        overrides: overrides.length,
        reports: reports.length,
      },
      data: { visits, domainOverrides: overrides, weeklyReports: reports, settings },
    }
    return { ok: true, data: export }   // ~30KB..500KB depending on retention window

  ExportButton receives response:
    downloadJson(export, `nightowl-export-${todayISO}.json`)
    → Creates Blob([JSON.stringify(export, null, 2)], { type: 'application/json' })
    → Creates <a href={objectUrl} download={filename}/> and clicks it programmatically
    → URL.revokeObjectURL after 1s

  Wren's browser triggers native download.
  Toast: "Exported ~3,200 visits (~124 KB) to nightowl-export-2026-06-20.json"

  setState('idle')

  Total wall-clock: ~800ms for Wren's 6-week dataset.

═══════════════════════════════════════════════════════════════════
STAGE 5 — WREN DELETES ALL DATA (t = +180s)
═══════════════════════════════════════════════════════════════════

  Wren clicks <DeleteDataButton/> (styled danger variant).

  DeleteDataButton onClick:
    setModalOpen(true)

  <DeleteConfirmModal/> opens:
    Title: "Delete ALL your NightOwl data?"
    Body:
      "This permanently deletes:
        • 3,247 visit records
        • 5 domain overrides
        • 6 weekly reports
        • All settings

      Your export from a moment ago is safe on your computer.

      To confirm, type DELETE below."

    <Input/> for confirmation
    <Button variant='ghost'>Cancel</Button>
    <Button variant='danger' disabled={input !== 'DELETE'}>
      Delete permanently
    </Button>

  Wren types "DELETE".
  Delete button enables.
  Wren clicks it.

  DeleteConfirmModal.onConfirm:
    setState('deleting')
    chrome.runtime.sendMessage({
      type: 'MSG_DELETE_ALL_DATA',
      payload: { confirmation: 'DELETE' }
    })

  Service worker → handlers/deleteAllData.ts:
    if (payload.confirmation !== 'DELETE')
      return { ok: false, error: { code: 'CONFIRMATION_MISMATCH', message: '...' } }

    // Atomic cleanup, per TRD §10.5
    await NightOwlDB.delete()                    // drop DB entirely
    await chrome.storage.local.clear()
    await chrome.storage.session.clear()
    const alarms = await chrome.alarms.getAll()
    for (const a of alarms) await chrome.alarms.clear(a.name)

    // Re-seed fresh defaults
    await NightOwlDB.open()                      // recreates empty DB
    await NightOwlDB.settings.bulkPut([
      { key: 'trackingEnabled',   value: true },
      { key: 'firstInstallDate',  value: Date.now() },   // reset
      { key: 'syncEnabled',       value: false },
      { key: 'quotaWarningShown', value: false },
      { key: 'schemaVersion',     value: 1 },
    ])
    await chrome.storage.local.set({ settingsMirror: { trackingEnabled: true } })
    chrome.alarms.create('ALARM_DWELL_TICK',        { periodInMinutes: 1 })
    chrome.alarms.create('ALARM_DAILY_MAINTENANCE', { periodInMinutes: 1440 })

    return { ok: true, data: { deletedAt: Date.now() } }

  Wall-clock: ~1.4s.

  Modal closes.
  Toast (success): "All data deleted. NightOwl is fresh again."
  Router navigates '/' (which now renders the empty state).

═══════════════════════════════════════════════════════════════════
STAGE 6 — EMPTY STATE (t = +182s)
═══════════════════════════════════════════════════════════════════

  <ShadowScheduleRoute/> re-mounts.
  useCurrentWeekReport() returns null (no visits, no cached report).
  <EmptyState/> renders:
    Icon: crescent moon
    Title: "No data yet"
    Body: "NightOwl is watching quietly. Come back on Sunday to see your week."
    (No CTA — the CTA is "keep browsing normally.")

  Wren closes the tab.
```

**Total user-perceived time across Journey C:** ~3 minutes. Data footprint at end: 0 visit rows, ~5 settings rows.

---

## 2. Extension Popup — View List

The popup is **not** a router-driven multi-page app. It is a single view with a footer strip and one optional inline modal. Popup constraints (TRD §3.5): fixed 400×560 px, unmounted on close, no state survives.

### 2.1 Popup Dimensions & Layout Regions

| Region | Height (approx) | Purpose |
|---|---|---|
| `<PopupHeader/>` | 56 px | Logo mark, "NightOwl" wordmark, tracking status dot |
| `<QuotaWarningBanner/>` (conditional) | 44 px | Only when quota > 80% |
| `<WeekSelector/>` | 40 px | "Today" / "This week" / "Last week" pills |
| `<QuickStats/>` main region | 320 px | Current time-window pill, category split bars, top 3 domains list |
| `<TrackingToggle/>` | 60 px | On/off switch with subtle status text |
| `<PopupFooter/>` | 40 px | "Open Dashboard" button + settings gear icon + version |

Total: 56 + 40 + 320 + 60 + 40 = 516 px, with 44 px optional banner pushing to full 560 px. Fits comfortably in Firefox (max 600 px height) and Chrome (600 px hard cap).

### 2.2 Popup Views (Not Routes — View States)

Since there's no router, "views" here mean **major visual states** of the same popup component tree.

| View state | Trigger | Components rendered |
|---|---|---|
| **Default (loading)** | Popup opens, awaiting data | Header, WeekSelector skeleton, QuickStats skeleton, TrackingToggle (optimistic from `chrome.storage.local`), Footer |
| **Default (data)** | `MSG_GET_QUICK_STATS` response received | Header, WeekSelector, QuickStats with data, TrackingToggle, Footer |
| **Tracking OFF** | `trackingEnabled === false` in storage | Header shows red dot + "Paused", QuickStats shows muted historical data + "Tracking is paused" note |
| **No data yet** | `todayTotalVisits === 0` and total visits ever < 5 | Empty state inside QuickStats region: "NightOwl is watching quietly. Come back after some browsing." |
| **Quota warning** | `navigator.storage.estimate()` > 80% | `QuotaWarningBanner` appears at top; other views unchanged |
| **Delete confirmation** | User clicks "Delete data" from Footer's settings gear menu | Popup shows an inline `<PopupDeleteConfirm/>` overlay (a mini modal, since popup can't open full-window modals) |
| **Settings menu** | User clicks settings gear | A dropdown from the gear icon: "Open Dashboard · Export data · Delete data · About NightOwl" |
| **Post-export toast** | Export succeeded | 2s toast: "Exported → check your Downloads folder" |

### 2.3 Popup Data Flow

```
Popup opens
  ↓
<PopupApp/> mounts
  ↓
Two hooks fire in parallel:
  ┌──────────────────────────┐    ┌────────────────────────────┐
  │ useTrackingEnabled()     │    │ useQuickStats()            │
  │  Read chrome.storage.local│    │  Send MSG_GET_QUICK_STATS  │
  │  (fast; ~5ms)             │    │  (~40ms roundtrip)         │
  └────────────┬─────────────┘    └────────────┬───────────────┘
               │                                │
               │                                │
               ▼                                ▼
  <TrackingToggle/> shows state      <QuickStats/> shows data
               │
  If user toggles OFF:
    sendMessage(MSG_SET_TRACKING_ENABLED, {enabled: false})
    Optimistic UI: toggle immediately shows OFF
    On response: confirm; on error: revert + toast
```

---

## 3. Dashboard — Page & View List

The dashboard is a React Router app with 4 real routes and 1 conditional route.

| Route | File | Purpose | Primary components |
|---|---|---|---|
| `/` | `routes/ShadowScheduleRoute.tsx` | Marquee view: Shadow Schedule + Honest/LinkedIn + Weekly Report | `ShadowSchedule`, `HonestLinkedInToggle`, `HonestView`/`LinkedInView`, `WeeklyReport` |
| `/week/:weekId` | `routes/WeekReportRoute.tsx` | Detail view for a specific week (`:weekId` = YYYY-MM-DD Monday) | `ShadowSchedule` (for that week), `WeeklyReport`, `TopDomainsCard`, `TimeWindowCard`, `WeekPicker` (in TopBar) |
| `/domains` | `routes/DomainsRoute.tsx` | Full domain list with category badges, override affordance | `DomainList`, `DomainRow`, `DomainCategoryBadge`, `CategoryOverrideModal` (conditional) |
| `/settings` | `routes/SettingsRoute.tsx` | Data export, delete, retention info, sync stub (V2), privacy page link | `ExportButton`, `DeleteDataButton`, `DeleteConfirmModal`, `SyncStatusBanner` (stubbed) |
| `/import` | `routes/ImportRoute.tsx` | **Only shown in `HOSTING_MODE === 'vercel'`** — accept a JSON export file | `JsonImportDropzone`, then redirects to `/` after import |
| `*` | `routes/NotFoundRoute.tsx` | Catch-all | `NotFoundView` |

### 3.1 Route-Level Component Composition

```
<DashboardApp>
  <DashboardStateProvider>
    <BrowserRouter>
      <AppShell>
        <TopBar>
          <TopBarLogo/>
          <NavLinks/>                  {/* /  ·  /domains  ·  /settings */}
          <WeekPicker/>                {/* Only on route: '/' or '/week/*' */}
        </TopBar>
        {HOSTING_MODE === 'vercel' && <VercelDemoBanner/>}
        <main>
          <Routes>
            <Route path="/" element={<ShadowScheduleRoute/>}/>
            <Route path="/week/:weekId" element={<WeekReportRoute/>}/>
            <Route path="/domains" element={<DomainsRoute/>}/>
            <Route path="/settings" element={<SettingsRoute/>}/>
            {HOSTING_MODE === 'vercel' && <Route path="/import" element={<ImportRoute/>}/>}
            <Route path="*" element={<NotFoundRoute/>}/>
          </Routes>
        </main>
        <Footer/>
      </AppShell>
    </BrowserRouter>
  </DashboardStateProvider>
</DashboardApp>
```

---

## 4. Component Tree — Both Contexts

### 4.1 Extension Popup Component Tree

| Component | Parent | Props (TypeScript) | Responsibility |
|---|---|---|---|
| `PopupApp` | React root | `{}` | Top-level; wires context providers |
| `PopupHeader` | `PopupApp` | `{ trackingEnabled: boolean }` | Logo + wordmark + tracking status dot |
| `WeekSelector` | `PopupApp` | `{ value: 'today' \| 'thisWeek' \| 'lastWeek'; onChange: (v) => void }` | 3-way pill selector; shifts `useQuickStats` scope |
| `QuickStats` | `PopupApp` | `{ scope: 'today' \| 'thisWeek' \| 'lastWeek' }` | Loads + renders category split bars, top 3 domains, current time window |
| `CategorySplitBars` | `QuickStats` | `{ split: Record<BehaviorCategory, number> }` | Three horizontal bars (see UI/UX §5.4) |
| `TopDomainRow` | `QuickStats` | `{ domain: DomainStat; rank: 1\|2\|3 }` | Domain + duration + category dot |
| `CurrentTimeWindowPill` | `QuickStats` | `{ window: TimeWindow }` | Colored pill for current window |
| `TrackingToggle` | `PopupApp` | `{ enabled: boolean; onToggle: (v) => void }` | On/off switch; optimistic + confirmed |
| `PopupFooter` | `PopupApp` | `{}` | "Open Dashboard" button + settings gear + version text |
| `OpenDashboardButton` | `PopupFooter` | `{}` | Sends `MSG_OPEN_DASHBOARD` |
| `PopupSettingsMenu` | `PopupFooter` | `{ open: boolean; onClose: () => void }` | Dropdown from gear: Export, Delete, About |
| `PopupDeleteConfirm` | `PopupApp` (conditionally) | `{ open: boolean; onCancel: () => void; onConfirmed: () => void }` | Inline modal-like overlay for delete confirmation |
| `QuotaWarningBanner` (popup variant) | `PopupApp` (conditionally) | `{ usageFraction: number; onExport: () => void }` | Amber banner at top |
| `Toast` (popup portal) | `PopupApp` (conditionally) | `{ kind, message }` | Bottom toast for success/error |

### 4.2 Dashboard Component Tree

**Layout & shell:**

| Component | Parent | Props | Responsibility |
|---|---|---|---|
| `DashboardApp` | React root | `{}` | Top-level; providers + router |
| `DashboardStateProvider` | `DashboardApp` | `{ children }` | React context: current week, toggle mode, filters |
| `AppShell` | Router | `{ children }` | Grid layout: header + main + footer |
| `TopBar` | `AppShell` | `{}` | Logo, nav, WeekPicker |
| `TopBarLogo` | `TopBar` | `{}` | Static logo linking to `/` |
| `NavLinks` | `TopBar` | `{}` | 3 nav links; underline for active route |
| `WeekPicker` | `TopBar` | `{ value: string; onChange: (weekId) => void }` | Dropdown of last 12 weeks + "This week" |
| `VercelDemoBanner` | `AppShell` (conditional) | `{}` | "Demo mode — install extension to track your real browsing" |
| `Footer` | `AppShell` | `{}` | Version, "About", link to privacy page |

**Shadow Schedule tree:**

| Component | Parent | Props | Responsibility |
|---|---|---|---|
| `ShadowScheduleRoute` | Route | `{}` | Orchestrator for '/'. Manages state (via context), fetches data |
| `ShadowSchedule` | `ShadowScheduleRoute` | `{ data: ShadowScheduleData }` | Two-column wrapper: Day Self, Night Self |
| `ShadowScheduleHeader` | `ShadowSchedule` | `{ weekStart: string; weekEnd: string }` | "The week of [date] – [date]" title |
| `HeatmapDay` | `ShadowSchedule` | `{ matrix: HeatmapMatrix }` | Left column; D3 heatmap for Morning + Afternoon |
| `HeatmapNight` | `ShadowSchedule` | `{ matrix: HeatmapMatrix }` | Right column; D3 heatmap for Evening + Night |
| `HeatmapCell` | `HeatmapDay`, `HeatmapNight` | `{ cell: HeatmapCell; onHover: (cell) => void; onClick: (cell) => void }` | Individual cell; colored per category |
| `HeatmapTooltip` | `HeatmapDay`, `HeatmapNight` (portal) | `{ cell: HeatmapCell \| null; x: number; y: number }` | Hover tooltip with top domains |
| `HeatmapLegend` | `ShadowSchedule` | `{}` | Category color legend |

**Honest vs. LinkedIn tree:**

| Component | Parent | Props | Responsibility |
|---|---|---|---|
| `HonestLinkedInToggle` | `ShadowScheduleRoute` | `{ mode: 'HONEST' \| 'LINKEDIN'; onChange: (m) => void }` | Prominent toggle with copy |
| `HonestView` | `ShadowScheduleRoute` (conditional) | `{ data: HonestVsLinkedInData['honest']; gap: HonestVsLinkedInData['gap'] }` | Full 3-category split |
| `HonestCategoryColumn` | `HonestView` | `{ category: BehaviorCategory; total: number; domains: DomainStat[] }` | One column; header, bar, domain list |
| `LinkedInView` | `ShadowScheduleRoute` (conditional) | `{ data: HonestVsLinkedInData['linkedIn']; gap }` | Resume-styled Productive-only card |
| `LinkedInAchievementList` | `LinkedInView` | `{ blurbs: string[] }` | Bullet list of "achievements" |
| `HonestLinkedInGapMeta` | `HonestView`, `LinkedInView` | `{ gap: HonestVsLinkedInData['gap'] }` | Small footer line: "Honest: 58h · LinkedIn: 23h" |

**Weekly Report tree:**

| Component | Parent | Props | Responsibility |
|---|---|---|---|
| `WeeklyReport` | `ShadowScheduleRoute`, `WeekReportRoute` | `{ report: WeeklyReport }` | Grid of 3–4 summary cards |
| `CategorySplitCard` | `WeeklyReport` | `{ totals: Record<BehaviorCategory, number> }` | % split + total time |
| `TopDomainsCard` | `WeeklyReport` | `{ domains: DomainStat[] }` | Top 10 overall this week |
| `TimeWindowCard` | `WeeklyReport` | `{ totals: Record<TimeWindow, number> }` | Bar chart: Morning/Afternoon/Evening/Night time totals |
| `DaySelfNightSelfCard` | `WeeklyReport` | `{ split: WeeklyReport['daySelfNightSelfSplit'] }` | Single-stat card: "You are 62% Day Self · 38% Night Self this week" |

**Domain management tree:**

| Component | Parent | Props | Responsibility |
|---|---|---|---|
| `DomainsRoute` | Route | `{}` | Full domain list route |
| `DomainList` | `DomainsRoute` | `{ domains: DomainStat[]; sortBy: 'time' \| 'visits' \| 'name'; searchQuery: string }` | Paginated, sortable, searchable list |
| `DomainListControls` | `DomainList` | `{ sortBy; searchQuery; onSortChange; onSearchChange }` | Sort dropdown + search input |
| `DomainRow` | `DomainList` | `{ domain: DomainStat; onOverride: () => void }` | Row: name, time, visits, category badge |
| `DomainCategoryBadge` | `DomainRow`, `HeatmapTooltip`, `TopDomainsCard` | `{ category: BehaviorCategory; isOverridden: boolean; onClick?: () => void }` | Pill; when clicked opens override modal |
| `CategoryOverrideModal` | `DomainsRoute` (conditional) | `{ open: boolean; domain: string \| null; currentCategory; onSave; onReset; onClose }` | Modal with 3 radio options + Reset |

**Data management tree:**

| Component | Parent | Props | Responsibility |
|---|---|---|---|
| `SettingsRoute` | Route | `{}` | Settings page |
| `SettingsSection` | `SettingsRoute` | `{ title: string; children }` | Reusable card wrapper |
| `ExportButton` | `SettingsSection`, `PopupSettingsMenu` | `{ scope: 'all' \| 'week' }` | Triggers export flow |
| `DeleteDataButton` | `SettingsSection`, `PopupSettingsMenu` | `{}` | Opens `DeleteConfirmModal` |
| `DeleteConfirmModal` | `SettingsRoute` (conditional) | `{ open: boolean; visitCount: number; onCancel; onConfirmed }` | Type-DELETE gate |
| `RetentionInfoCard` | `SettingsRoute` | `{ days: 90 }` | Explains 90-day auto-purge |
| `PrivacyPageLink` | `SettingsRoute`, `Footer` | `{}` | Link to `/privacy` static page (V2) or in-repo doc |
| `SyncStatusBanner` | `SettingsRoute` | `{ status: SyncStatus }` | V2 sync UI; stubbed in MVP |

**Filters (shared, used across routes):**

| Component | Parent | Props | Responsibility |
|---|---|---|---|
| `TimeWindowFilter` | `WeeklyReport`, `DomainsRoute` | `{ selected: TimeWindow[]; onChange: (w) => void }` | Chip toggles (multi-select) |
| `CategoryFilter` | `DomainsRoute` | `{ selected: BehaviorCategory[]; onChange }` | Chip toggles |

**Feedback (shared):**

| Component | Parent | Props | Responsibility |
|---|---|---|---|
| `LoadingState` | any route | `{ label?: string }` | Centered spinner + label |
| `EmptyState` | any route | `{ icon: LucideIconName; title: string; body: string; cta?: { label; onClick } }` | Generic empty view |
| `ErrorState` | any route + ErrorBoundary | `{ title: string; body: string; retry?: () => void }` | Generic error view |
| `QuotaWarningBanner` (dashboard variant) | `AppShell` (conditional) | `{ usageFraction: number; onExport: () => void; onPurge: () => void }` | Top persistent banner |
| `Toast` (dashboard portal) | root | `{ kind; message }` | Bottom-right toast |
| `ToastProvider` | root | `{ children }` | Context for `useToast()` |

**UI primitives** (`components/ui/*`):

| Primitive | Notes |
|---|---|
| `Button` | Variants: `primary`, `secondary`, `ghost`, `danger` · sizes: `sm`, `md`, `lg` |
| `IconButton` | Square icon-only |
| `Card` | Standard surface container |
| `Badge` | Pill; tone: `neutral`, `success`, `warning`, `danger`, `info` |
| `Modal` | Standard modal with backdrop + focus trap |
| `Toggle` | Switch; controlled |
| `Input` | Text input with label + error state |
| `Spinner` | Sizes: `sm`, `md`, `lg` |
| `Icon` | Lucide wrapper |
| `Tooltip` | Radix-based tooltip |

---

## 5. Data Flow Diagrams

### 5.1 URL Visit Captured → Popup Reads

```
[BROWSER TAB]                              [SERVICE WORKER]              [INDEXEDDB]              [POPUP]
     │                                            │                            │                     │
     │ User navigates to github.com               │                            │                     │
     ├────────────────────────────────────────────▶                            │                     │
     │                                            │                            │                     │
     │       chrome.tabs.onUpdated fires          │                            │                     │
     │       (tabId, changeInfo, tab)             │                            │                     │
     │                                            │                            │                     │
     │                    onTabUpdated handler:   │                            │                     │
     │                    ├─ status === 'complete'? ✓                          │                     │
     │                    ├─ !tab.incognito? ✓    │                            │                     │
     │                    ├─ isTrackingEnabled()? ✓ (from chrome.storage.local)│                     │
     │                    ├─ domain = 'github.com'│                            │                     │
     │                    ├─ getActiveDwell()     │                            │                     │
     │                    │  (from chrome.storage.session) → null              │                     │
     │                    ├─ classify('github.com', overrides) → PRODUCTIVE    │                     │
     │                    ├─ bucketTimestamp(now, tz) → AFTERNOON              │                     │
     │                    │                       │                            │                     │
     │                    ├─ NightOwlDB.visits.add({ ... }) ──────────────────▶│                     │
     │                    │                       │                            │ INSERT row          │
     │                    │                       │                            │                     │
     │                    ├─ setActiveDwell({...}) → chrome.storage.session    │                     │
     │                    │                       │                            │                     │
     │                    └─ NightOwlDB.weeklyReports.delete(weekStart)───────▶│                     │
     │                                            │                            │ DELETE stale cache  │
     │                                            │                            │                     │
     │                                            │                            │                     │
     │  ... time passes; user clicks toolbar icon                              │                     │
     │                                                                         │                     │
     │                                                                         │  Popup mounts       │
     │                                                                         │      ▲              │
     │                                            ◀────── MSG_GET_QUICK_STATS ─┼──────┤              │
     │                                            │                            │      │              │
     │                    handlers/getQuickStats: │                            │      │              │
     │                    ├─ NightOwlDB.visits.where('timestamp')              │      │              │
     │                    │      .aboveOrEqual(startOfToday)  ─────────────────▶      │              │
     │                    │                       ◀────────── rows ────────────│      │              │
     │                    ├─ NightOwlDB.domainOverrides.toArray() ─────────────▶      │              │
     │                    │                       ◀────────── overrides ───────│      │              │
     │                    ├─ reclassify each row at read time                  │      │              │
     │                    ├─ aggregate → quickStats                            │      │              │
     │                    └─ sendResponse({ ok:true, data: quickStats }) ──────┼─────▶│              │
     │                                            │                            │      │              │
     │                                                                         │      ▼              │
     │                                                                         │  <QuickStats/>      │
     │                                                                         │  re-renders         │
```

### 5.2 Dashboard Opens → IndexedDB Query → D3 Chart Render

```
[USER]           [DASHBOARD (extension origin)]                  [INDEXEDDB]
   │                        │                                          │
   │ Clicks toolbar icon    │                                          │
   │ → clicks Open Dashboard│                                          │
   │                        │                                          │
   │  Extension SW opens new tab at                                    │
   │  chrome-extension://<id>/dashboard.html                           │
   │                                                                   │
   │                <DashboardApp/> mounts                             │
   │                        │                                          │
   │                <ShadowScheduleRoute/> mounts                      │
   │                        │                                          │
   │                useCurrentWeekReport()                             │
   │                        ├─ NightOwlDB.weeklyReports.get(weekStart)─▶
   │                        │                              ◀── cached? │
   │                        │                                          │
   │            (cached AND fresh) → return cached ────────────────────┘
   │                        │
   │            (cached AND stale, OR miss):
   │                        │
   │                        ├─ NightOwlDB.visits.where('timestamp')
   │                        │       .between(weekStart, weekEnd) ─────▶
   │                        │                             ◀─── visits ─│
   │                        ├─ NightOwlDB.domainOverrides.toArray() ──▶
   │                        │                          ◀─── overrides ─│
   │                        ├─ apply overrides at read time            │
   │                        ├─ buildWeeklyReport(visits) → report      │
   │                        ├─ NightOwlDB.weeklyReports.put(report) ──▶
   │                        │                                    ◀── OK│
   │                        └─ return report                           │
   │                        │                                          │
   │                useShadowScheduleData(report)                      │
   │                        └─ buildShadowScheduleData → { daySelf, nightSelf }
   │                        │
   │                <HeatmapDay/> renders:
   │                        ├─ useHeatmapDimensions() → { width, height }
   │                        ├─ scales = { x: scaleBand(days), y: scaleBand(hours), color: interpolate }
   │                        ├─ 84 <HeatmapCell/> render into <svg/>
   │                        └─ axes render
   │                        │
   │                <HeatmapNight/> same
   │                        │
   │                First paint ~700ms after tab open
```

### 5.3 Category Override → IndexedDB Update → Chart Re-render

```
[USER]                       [DASHBOARD]                        [SERVICE WORKER]         [INDEXEDDB]
   │                              │                                    │                      │
   │ Clicks DomainCategoryBadge   │                                    │                      │
   │ on 'youtube.com'             │                                    │                      │
   │                              │                                    │                      │
   │              <CategoryOverrideModal/> opens                       │                      │
   │                              │                                    │                      │
   │ Chooses "EXPLORATORY" + Save │                                    │                      │
   │                              │                                    │                      │
   │              MSG_SET_DOMAIN_OVERRIDE ──────────────────────────────▶                      │
   │                              │                                    │                      │
   │                    handlers/setDomainOverride:                    │                      │
   │                    ├─ NightOwlDB.domainOverrides.put({───────────────────────────────────▶
   │                    │      domain: 'youtube.com',                  │                      │
   │                    │      customCategory: 'EXPLORATORY',          │                      │
   │                    │      updatedAt: Date.now(),                  │                      │
   │                    │    })                                        │                      │
   │                    ├─ NightOwlDB.weeklyReports.clear() ──────────────────────────────────▶
   │                    │      (invalidate ALL cached reports)         │                      │
   │                    └─ sendResponse({ok:true})                     │                      │
   │              ◀───────────────────────────────────────────────────┘                      │
   │                              │                                                            │
   │              Also broadcasts MSG_SETTINGS_CHANGED via chrome.runtime.sendMessage         │
   │              (any other open dashboard tabs receive this)                                │
   │                              │                                                            │
   │              Modal closes    │                                                            │
   │              Toast: "youtube.com is now Exploratory"                                     │
   │                              │                                                            │
   │              useCurrentWeekReport() invalidates query, refetches                         │
   │                              │                                                            │
   │              (Data flow from 5.2 repeats: rebuild report, re-render heatmaps)            │
   │                              │                                                            │
   │              youtube.com cells in heatmap re-color from                                  │
   │              red/pink (Escapist) to blue (Exploratory)                                   │
```

### 5.4 Data Export → IndexedDB Full Read → JSON Download

```
[USER]                    [DASHBOARD]                    [SERVICE WORKER]              [INDEXEDDB]         [FILE SYSTEM]
   │                           │                                │                           │                    │
   │ Clicks ExportButton       │                                │                           │                    │
   │                           │                                │                           │                    │
   │              Button state: 'exporting' (spinner + label)   │                           │                    │
   │                           │                                │                           │                    │
   │              MSG_EXPORT_ALL_DATA ──────────────────────────▶                           │                    │
   │                           │                                │                           │                    │
   │                 handlers/exportAllData:                    │                           │                    │
   │                 ├─ Promise.all([                           │                           │                    │
   │                 │    NightOwlDB.visits.toArray() ────────────────────────────────────▶ │                    │
   │                 │    NightOwlDB.domainOverrides.toArray() ────────────────────────────▶ │                    │
   │                 │    NightOwlDB.weeklyReports.toArray() ──────────────────────────────▶ │                    │
   │                 │    NightOwlDB.settings.toArray() ────────────────────────────────────▶ │                    │
   │                 │  ])                                      │                           │                    │
   │                 │                                                       ◀─── all rows ─│                    │
   │                 ├─ Build export payload (schema §7 Data Doc)            │                                    │
   │                 └─ sendResponse({ ok:true, data: export }) │                                                  │
   │              ◀───────────────────────────────────────────┤                                                  │
   │                           │                                                                                   │
   │              downloadJson(export, filename):                                                                  │
   │              ├─ JSON.stringify(export, null, 2)                                                              │
   │              ├─ new Blob([json], {type:'application/json'})                                                  │
   │              ├─ URL.createObjectURL(blob)                                                                    │
   │              ├─ <a href={url} download={filename}/>                                                          │
   │              ├─ a.click() ─────────────────────────────────────────────────────────────────────────────────▶ │
   │              │                                                                                                │ Browser
   │              └─ setTimeout(() => URL.revokeObjectURL(url), 1000)                                              │ triggers
   │                           │                                                                                   │ save dialog
   │              Toast: "Exported ~3,247 visits to nightowl-export-2026-06-20.json"                              │
   │                           │                                                                                   │
   │              Button state: 'idle'                                                                             │
```

### 5.5 Data Delete → IndexedDB Clear → Confirmation

```
[USER]                    [DASHBOARD]                    [SERVICE WORKER]              [INDEXEDDB / STORAGE]
   │                           │                                │                              │
   │ Clicks DeleteDataButton   │                                │                              │
   │                           │                                │                              │
   │              <DeleteConfirmModal/> opens                   │                              │
   │              Shows counts: "3,247 visits, 5 overrides, ..."│                              │
   │                           │                                │                              │
   │ Types "DELETE" in input   │                                │                              │
   │              Delete button enables                         │                              │
   │                           │                                │                              │
   │ Clicks Delete permanently │                                │                              │
   │                           │                                │                              │
   │              Modal state: 'deleting' (button spinner)      │                              │
   │                           │                                │                              │
   │              MSG_DELETE_ALL_DATA {confirmation:'DELETE'} ──▶                              │
   │                           │                                │                              │
   │                 handlers/deleteAllData:                    │                              │
   │                 ├─ Validate confirmation === 'DELETE'      │                              │
   │                 ├─ NightOwlDB.delete() ───────────────────────────────────────────────▶  │ DROP database
   │                 ├─ chrome.storage.local.clear() ──────────────────────────────────────▶  │ CLEAR
   │                 ├─ chrome.storage.session.clear() ────────────────────────────────────▶  │ CLEAR
   │                 ├─ For each alarm: chrome.alarms.clear(name) ─────────────────────────▶  │ CLEAR alarms
   │                 ├─ NightOwlDB.open()                                                     │ CREATE fresh
   │                 ├─ NightOwlDB.settings.bulkPut(defaults) ─────────────────────────────▶  │ SEED defaults
   │                 ├─ chrome.storage.local.set({settingsMirror:{...}}) ──────────────────▶  │ SET
   │                 ├─ chrome.alarms.create('ALARM_DWELL_TICK', ...) ─────────────────────▶  │ REGISTER
   │                 ├─ chrome.alarms.create('ALARM_DAILY_MAINTENANCE', ...) ──────────────▶  │ REGISTER
   │                 └─ sendResponse({ok:true, data:{deletedAt}})                             │
   │              ◀───────────────────────────────────────────┤                              │
   │                           │                                                              │
   │              Modal closes │                                                              │
   │              Toast (success): "All data deleted. NightOwl is fresh again."              │
   │              Router.replace('/')                                                         │
   │              <EmptyState/> renders                                                       │
```

---

## 6. State Management Map

Three tiers, deliberately kept simple. No Redux, no Zustand.

### 6.1 The Three Tiers

| Tier | What it holds | Where it lives | Lifetime |
|---|---|---|---|
| **LOCAL component state** | Ephemeral UI: hover, modal open/close, input values, toggle position | React `useState` + `DashboardStateContext` for cross-component UI state | Component/route lifetime |
| **INDEXEDDB persistent state** | All app data: visits, overrides, reports, settings | `NightOwlDB` (via Dexie) at extension origin | Until user deletes or 90-day purge (visits only) |
| **SUPABASE synced state (V2)** | Aggregated weekly reports only | `synced_reports` table on Supabase | User account lifetime; deletable |

Additional "half-tier" storage:

| Storage | Purpose | Lifetime |
|---|---|---|
| `chrome.storage.local` | Mirror of `settings` for fast SW-cold-start reads; V2 auth session | Until user deletes extension or clears local storage |
| `chrome.storage.session` | Active dwell state (tab, domain, startedAt) | Browser session (cleared on browser restart) |

### 6.2 State Inventory

#### Extension Popup Local State

| State | Component | Type | Trigger to change |
|---|---|---|---|
| `weekScope` | `PopupApp` | `'today' \| 'thisWeek' \| 'lastWeek'` | User clicks `WeekSelector` |
| `settingsMenuOpen` | `PopupFooter` | `boolean` | Click on gear icon |
| `deleteConfirmOpen` | `PopupApp` | `boolean` | Click Delete in settings menu |
| `deleteConfirmInput` | `PopupDeleteConfirm` | `string` | User types |
| `toasts` | `ToastProvider` | `Toast[]` | `useToast().push(...)` |
| `quickStatsLoading` | `useQuickStats` | `boolean` | Message roundtrip |
| `trackingEnabledOptimistic` | `useTrackingEnabled` | `boolean` | Toggle click (optimistic) |

#### Dashboard Local State (`DashboardStateContext`)

| State | Type | Trigger |
|---|---|---|
| `currentWeekStart` | `string` (YYYY-MM-DD Monday) | User picks a week in `WeekPicker`; defaults to current ISO week |
| `honestLinkedInMode` | `'HONEST' \| 'LINKEDIN'` | Toggle click |
| `selectedTimeWindows` | `TimeWindow[]` | `TimeWindowFilter` chips |
| `selectedCategories` | `BehaviorCategory[]` | `CategoryFilter` chips (only on `/domains`) |
| `domainSearchQuery` | `string` | `DomainListControls` search input |
| `domainSortBy` | `'time' \| 'visits' \| 'name'` | Dropdown |
| `overrideModalOpen` | `{ open: boolean, domain: string \| null }` | Click on `DomainCategoryBadge` |
| `deleteConfirmOpen` | `boolean` | `DeleteDataButton` |
| `deleteConfirmInput` | `string` | User types |
| `hoveredCell` | `HeatmapCell \| null` | Heatmap cell hover |
| `toasts` | `Toast[]` | `useToast().push(...)` |

**URL query params** used to persist a subset of dashboard state (so URLs are shareable within the same install):

- `?week=2026-06-15` — sets `currentWeekStart`
- `?mode=linkedin` — sets `honestLinkedInMode`
- `?filter=morning,evening` — sets `selectedTimeWindows`

`useDashboardState()` writes these to the URL via `URLSearchParams` on change and reads them on mount.

#### Persistent State (IndexedDB `NightOwlDB`)

| Table | Written by | Read by |
|---|---|---|
| `visits` | `extension-background` (`visitWriter.ts`, `dwellTracker.ts`) | `extension-popup`, `web-dashboard` (via handlers or direct Dexie reads) |
| `domainOverrides` | `extension-background` (from `MSG_SET_DOMAIN_OVERRIDE`) | All three contexts |
| `weeklyReports` | `web-dashboard` (`useCurrentWeekReport` on cache miss); `extension-background` (dirty-invalidation on every visit write) | `web-dashboard` |
| `settings` | `extension-background` (`bootstrap.ts`, `handlers/setTrackingEnabled.ts`, `handlers/deleteAllData.ts`) | All three contexts |

Full schema in Data Doc §1–2.

#### `chrome.storage.local` Mirror

| Key | Value | Written by | Read by |
|---|---|---|---|
| `settingsMirror` | `{ trackingEnabled: boolean }` | `extension-background` on every settings write | `extension-background` (`isTrackingEnabled` fast path — avoids Dexie open on SW cold start) |
| `authSession` (V2 only) | Supabase session object | `web-dashboard` sync flow | Supabase SDK |

#### `chrome.storage.session` (SW warm state)

| Key | Value | Cleared on |
|---|---|---|
| `activeDwell` | `{ tabId, domain, fullUrl, windowId, startedAt, isIncognito, visitRowId }` | Browser restart |

### 6.3 State Sync Rules

- **On every `visits.add()`**: `weeklyReports.delete(currentWeekStart)` — invalidate cache for the week containing that visit.
- **On every `domainOverrides.put()`**: `weeklyReports.clear()` — invalidate ALL weeks (override applies retroactively).
- **On every `settings.put()` for `trackingEnabled`**: mirror to `chrome.storage.local.settingsMirror` AND broadcast `MSG_SETTINGS_CHANGED` to any open extension pages.
- **On dashboard mount**: `useCurrentWeekReport` opens a Dexie live query subscribing to changes on `visits` and `weeklyReports` — the report auto-refreshes if the underlying data changes while the dashboard is open (Dexie's `liveQuery` API).

---

## 7. Extension Message Passing Flow

Full `MessageType` enum and payload/response types in Data Doc §6. This section traces the runtime shape.

### 7.1 The Message Contract

Every message is a discriminated union tagged by `type`. Every response is `{ok: true, data: T} | {ok: false, error: {code, message}}`.

```ts
// (Reference — full definitions in Data Doc §6)
type Message =
  | { type: 'MSG_GET_QUICK_STATS'; payload: { asOfTimestamp: number; windowSize: 'today' | 'thisWeek' | 'lastWeek' } }
  | { type: 'MSG_GET_TRACKING_ENABLED'; payload: {} }
  | { type: 'MSG_SET_TRACKING_ENABLED'; payload: { enabled: boolean } }
  | { type: 'MSG_OPEN_DASHBOARD'; payload: { route?: string } }
  | { type: 'MSG_EXPORT_ALL_DATA'; payload: {} }
  | { type: 'MSG_DELETE_ALL_DATA'; payload: { confirmation: 'DELETE' } }
  | { type: 'MSG_SET_DOMAIN_OVERRIDE'; payload: { domain: string; category: BehaviorCategory | null /* null = reset */ } }
  | { type: 'MSG_GET_STORAGE_QUOTA'; payload: {} }
  | { type: 'MSG_SETTINGS_CHANGED'; payload: { keys: string[] } }   // broadcast; no response expected
  ;
```

### 7.2 Trace — Popup Sends `MSG_GET_QUICK_STATS` → Response

```
[POPUP]                                                          [SERVICE WORKER]
   │                                                                    │
   │  chrome.runtime.sendMessage(msg, callback)                         │
   │  ├─ msg = { type: 'MSG_GET_QUICK_STATS', payload: {...} }          │
   │  └─ callback = (response) => setState(...)                         │
   │                                                                    │
   │─── message dispatched via chrome.runtime ─────────────────────────▶│
   │                                                                    │
   │                                             onMessage(msg, sender, sendResponse):
   │                                             ├─ if SW asleep: wake now
   │                                             │  (top-level listener registration
   │                                             │  ensures wake works reliably)
   │                                             ├─ handleAsync(msg):
   │                                             │  ├─ switch (msg.type):
   │                                             │  │   case 'MSG_GET_QUICK_STATS':
   │                                             │  │     return handlers.getQuickStats(msg.payload)
   │                                             │  ├─ result = await getQuickStats(...)
   │                                             │  └─ return { ok: true, data: result }
   │                                             ├─ Zod validation on outbound (dev only)
   │                                             └─ sendResponse(result)
   │                                             ▲   return true (async, keeps channel open)
   │                                             │
   │◀─── response returned via callback ─────────┤
   │                                                                    │
   │  callback({ ok: true, data: quickStats })                          │
   │  setState({ status:'ready', data:quickStats.data })                │
   │  <QuickStats/> re-renders                                          │
```

**Error path:** if the handler throws or returns non-truthy, the router catches and returns `{ok: false, error: {code:'INTERNAL', message: ...}}`. Popup shows a small error state in `<QuickStats/>` with "Retry" button.

### 7.3 Broadcast Trace — `MSG_SETTINGS_CHANGED`

Broadcasts have no expected response. They notify open extension surfaces.

```
[SERVICE WORKER]                       [OPEN POPUP or DASHBOARD]
       │                                          │
       │  Setting updated in NightOwlDB.settings  │
       │  and chrome.storage.local mirror         │
       │                                          │
       │  chrome.runtime.sendMessage({            │
       │    type: 'MSG_SETTINGS_CHANGED',         │
       │    payload: { keys: ['trackingEnabled'] }│
       │  }).catch(() => {})   ────────────────────▶  onMessage listener:
       │  (catch is important — no listener       │  ├─ msg.type === 'MSG_SETTINGS_CHANGED'
       │   is not an error we should surface)      │  ├─ invalidate relevant hooks
       │                                          │  └─ (no sendResponse)
```

React hooks (`useTrackingEnabled`, `useQuickStats`) each maintain a `chrome.runtime.onMessage` subscriber that listens for this broadcast and re-runs their fetch on match.

### 7.4 Extension ↔ Dashboard-in-Extension Messaging

The extension-bundled dashboard runs at `chrome-extension://<id>/dashboard.html`, which is the same origin as the service worker's extension. Therefore:

- **Reads:** Dashboard opens its own Dexie connection to `NightOwlDB` and reads directly. No message needed. This is faster and simpler than round-tripping through the SW.
- **Writes:** Dashboard sends messages to the SW for writes (`MSG_SET_DOMAIN_OVERRIDE`, `MSG_DELETE_ALL_DATA`). This centralizes write logic and ensures side effects (broadcast, cache invalidation) happen consistently.
- **Actions with side effects on the extension:** Always via message (`MSG_OPEN_DASHBOARD` — but the dashboard is already open, so this specific one is popup-only; `MSG_EXPORT_ALL_DATA` — actually a read, but centralized).

### 7.5 Vercel-Hosted Dashboard — No Messaging

`chrome.runtime` is `undefined` in `nightowl.vercel.app`. The dashboard detects this via `HOSTING_MODE === 'vercel'` and:

- Disables all buttons that require the extension.
- Shows the persistent `<VercelDemoBanner/>` at top.
- Exposes an `/import` route where the user can drag-drop a JSON export file. On import, data lands in the vercel-origin IndexedDB and the dashboard operates on that in-memory copy.
- Export in vercel mode re-serializes the imported data. Delete in vercel mode wipes the vercel-origin IndexedDB only.

---

## 8. Loading, Empty, and Error States

For every view, three states must be defined. Copy strings from UI/UX Doc §12.

### 8.1 Extension Popup

| Component | Loading | Empty | Error |
|---|---|---|---|
| `QuickStats` | Skeleton bars (3 shimmer bars, 3 shimmer rows for top domains) | "NightOwl is watching quietly. Come back after some browsing." (icon: crescent moon) | Small error card with "Retry" button; retries `MSG_GET_QUICK_STATS` |
| `TrackingToggle` | Toggle in optimistic ON state (based on `chrome.storage.local.settingsMirror`) | n/a — always has some state | Toggle greyed out with tooltip "Couldn't reach the extension. Try reopening the popup." |
| `PopupDeleteConfirm` | Delete button shows spinner "Deleting…" | n/a | Modal keeps open with inline error: "Couldn't delete. Try again." |
| `PopupApp` (whole popup) | n/a — never fully empty | n/a | Root-level ErrorBoundary shows "Something broke. Reopen the popup." |

### 8.2 Dashboard

| Component / route | Loading | Empty | Error |
|---|---|---|---|
| `ShadowScheduleRoute` initial mount | `<LoadingState label="Loading your week…"/>` full-page | `<EmptyState icon="moon" title="No data yet" body="NightOwl is watching quietly. Come back on Sunday to see your week."/>` | `<ErrorState title="Couldn't load your week" body="Something went wrong reading your data." retry={refetch}/>` |
| `ShadowSchedule` (heatmaps) | Skeleton grid (7×12 shimmer boxes each side) | If week has < 5 visits: "Not enough data yet for this week." | Inline error within card; other cards on the page continue rendering |
| `HeatmapCell` | n/a — cells are static once data present | Cells with 0 visits show as `bg-bg-elevated` with 0.15 opacity | n/a |
| `HeatmapTooltip` | n/a | Hover on empty cell → "No visits this hour" | n/a |
| `HonestView` / `LinkedInView` | Same skeleton as parent | If no Productive visits (LinkedInView specifically): "No Productive time this week. Your LinkedIn feed is empty." (with a dry smile) | Inline card error |
| `WeeklyReport` cards | Card skeleton | "Not enough data for a weekly report yet." (top of route) | Per-card inline error |
| `DomainsRoute` | List skeleton (8 shimmer rows) | "No domains tracked yet. Browse some sites to fill this list." | Full-route error state with retry |
| `DomainCategoryBadge` | n/a | n/a | n/a — always renders based on prop |
| `CategoryOverrideModal` | Save button shows spinner "Saving…" | n/a | Inline error inside modal: "Couldn't save. Try again." |
| `SettingsRoute` | Section skeletons | n/a | Full route error boundary |
| `ExportButton` | Button spinner "Exporting…" | n/a | Toast: "Export failed. Try again." + button re-enables |
| `DeleteDataButton` / `DeleteConfirmModal` | Confirm button spinner "Deleting…" | n/a | Modal keeps open + inline error |
| `ImportRoute` (vercel mode) | Progress bar during file parse | Initial dropzone: "Drop your NightOwl export here, or click to select." | Invalid JSON: "That doesn't look like a NightOwl export. It should be a .json file exported from the extension." |
| `NotFoundRoute` | n/a | "Route not found. Head back to the dashboard." (link) | n/a |
| **Global** | `<Suspense fallback={<LoadingState/>}/>` for lazy routes | n/a | Root `<ErrorBoundary/>` shows global error with reload button |

### 8.3 Specific States Called Out in the PRD

| State | Trigger | Behavior |
|---|---|---|
| **"No data yet — browse some websites first"** | Fresh install, no visits | Empty state per §8.2 above; extension popup shows same |
| **"Extension disabled"** | User toggled tracking OFF | Popup: `<TrackingToggle/>` in OFF position + subtle "Tracking is paused" label; `<QuickStats/>` still shows historical data. Dashboard: shows a persistent info banner at top of every route: "Tracking is currently paused. New visits won't be recorded." with a "Resume tracking" button |
| **"IndexedDB quota exceeded"** | Write fails with `QuotaExceededError` | (a) That specific write fails silently in the SW (logged). (b) `QuotaWarningBanner` immediately becomes visible in popup and dashboard. (c) User can export + purge from banner. See §9 EC-06 |

---

## 9. Edge Cases

Every edge case listed in the PRD brief + additional edge cases discovered in TRD analysis. Each has a stable ID (`EC-NN`) used in Doc 6 QA checklist.

| # | Edge case | Handling |
|---|---|---|
| **EC-01** | **Incognito browsing** | Manifest does not request incognito access. If user manually grants it: `onTabUpdated` handler checks `tab.incognito === true` and returns immediately. Verified by `incognitoGuard.test.ts`. |
| **EC-02** | **Multiple tabs open on the same domain simultaneously** | Each tab tracked independently by `tabId`. Each tab has its own dwell in `activeDwell` (in V2 — MVP tracks only the most recently active tab's dwell). `onTabActivated` closes the previous tab's dwell and opens the new one, so the *active* tab is the one accruing dwell time. Domains visible in inactive tabs still count as visits (initial navigation was recorded) but not as ongoing dwell. |
| **EC-03** | **Browser closed and reopened** | `chrome.storage.session` cleared. `activeDwell` is null on next SW wake. Any active dwell at close time captured whatever duration the last `ALARM_DWELL_TICK` recorded (max 60s of lost dwell). Acceptable tolerance. |
| **EC-04** | **Service worker wakes after sleep** | Handler always re-reads state from `chrome.storage.session` and IndexedDB. No in-memory state matters. Verified by `messageRouter.test.ts` + `tabTracker.test.ts`. |
| **EC-05** | **Timezone change (user travels)** | Timestamps stored as UTC epoch ms. `bucketTimestamp` uses `Intl.DateTimeFormat().resolvedOptions().timeZone` at *display time*. When user changes timezone, historical visits are re-bucketed correctly on next dashboard load. Cached weekly reports are invalidated on timezone change (dashboard detects on mount by comparing current tz to `settings.lastKnownTimezone`; if different, clears report cache and updates the setting). |
| **EC-06** | **DST transitions** | Two effects: (a) "hour" bucketing follows local wall-clock, so a DST spring-forward means the 2 a.m. → 3 a.m. hour is missing from cells that day (no visits possible). (b) Fall-back means the 1 a.m. → 2 a.m. hour has ~2h of possible visits. Both are correct behavior — the heatmap shows what actually happened per wall-clock. |
| **EC-07** | **IndexedDB quota exceeded on write** | `visitWriter.ts` wraps `NightOwlDB.visits.add()` in try/catch. On `QuotaExceededError`: (a) set `settings.quotaWarningShown = true` if not already; (b) trigger immediate auto-purge (drop oldest 10% of visits); (c) retry the failed write once; (d) if still failing, log and drop the visit — do not crash. Popup + dashboard show `QuotaWarningBanner` on next open. |
| **EC-08** | **User uninstalls and reinstalls the extension** | Extension uninstall drops the extension's IndexedDB (browser-managed). Reinstall creates a fresh `NightOwlDB` via `onInstalled`. User can restore from a prior JSON export via the (V2) import route on the extension dashboard. |
| **EC-09** | **User grants incognito access mid-session** | Any future incognito tabs remain skipped by `incognitoGuard`. Historical incognito visits (before the extension had incognito access) never existed in the DB. No migration needed. |
| **EC-10** | **User has NightOwl installed in both Chrome and Firefox** | Two separate `NightOwlDB` instances in two separate browser origins. Data does not cross-contaminate. V2 sync (F2-01) merges via aggregated weekly reports. In MVP, user can export from one browser and import into the other via the vercel-mode `/import` route (though the extension-mode dashboard doesn't support import in MVP — extension origin IndexedDB is populated only by the SW). |
| **EC-11** | **User opens popup while service worker is completely cold** | First message roundtrip takes ~200ms as SW wakes and loads code. `<QuickStats/>` shows skeleton state during this window. Perceived as normal loading. |
| **EC-12** | **User has 60,000+ visits (heavy user near quota)** | (a) Auto-purge keeps rolling 90-day window. (b) `QuotaWarningBanner` at 80%. (c) `useCurrentWeekReport` scoped by `timestamp` range — indexed, fast. Dashboard TTI still under 2s. |
| **EC-13** | **User opens 3 dashboards simultaneously** | Each dashboard opens its own Dexie connection (IndexedDB is multi-connection safe). Each `useCurrentWeekReport` subscribes to Dexie live queries — updates in one tab propagate to others within ~50ms. `MSG_SETTINGS_CHANGED` broadcast reaches all open dashboards. |
| **EC-14** | **A domain is very rapidly loaded, redirected, and loaded again (SPA)** | `MIN_INTER_VISIT_MS = 2000` dedupe check in `tabTracker`. Same domain within 2s → dropped (except duration updates on the existing dwell). |
| **EC-15** | **A tab navigates to `about:blank` between real URLs** | `about:blank` filtered by the URL-scheme blacklist in `extractRegistrableDomain`. Handler returns early. Active dwell on previous domain is closed via `onTabUpdated` seeing the intermediate change. |
| **EC-16** | **A user pastes a `javascript:` URL in the address bar** | URL blacklist rejects; no visit recorded. |
| **EC-17** | **User's browser blocks `chrome.alarms` (rare corporate policy)** | Extension still tracks on `onTabUpdated`. Only auto-purge (`ALARM_DAILY_MAINTENANCE`) and dwell-tick updates would miss. Documented in a troubleshooting doc; not a blocker. |
| **EC-18** | **User's system clock is wildly wrong (e.g., forgot to sync after travel)** | Timestamps use `Date.now()` which reflects system clock. Visits recorded at wrong times end up in wrong buckets. No mitigation in MVP; users with correct clocks are the target. |
| **EC-19** | **Dashboard opened at Sunday 11:59pm; user keeps it open through midnight** | `WeekPicker` week identifiers are computed at data-fetch time. Live queries do not auto-scroll to a new week. User must click "Refresh" or navigate to `/` to see the new week. Acceptable. |
| **EC-20** | **JSON import in vercel mode: user drops a huge file (100 MB)** | `<JsonImportDropzone/>` checks file size before parsing. If > 20 MB: warning modal "That file is unusually large. Import may be slow. Continue?" User confirms → parse in a Web Worker to keep UI responsive. |
| **EC-21** | **JSON import in vercel mode: file is not a NightOwl export** | JSON schema validation via Zod. If shape invalid → error message: "That doesn't look like a NightOwl export." Import aborts. |
| **EC-22** | **Extension updates from v1.0.0 to v1.1.0 with a schema change** | Dexie schema versioning (see Data Doc §2). Migration runs on first `NightOwlDB.open()` after update. `onInstalled` handler differentiates `reason === 'update'` from `'install'` and does not re-seed settings. |
| **EC-23** | **User in Firefox private browsing (all tabs private)** | Every tab has `tab.incognito === true`. No visits ever recorded. Popup shows "No data yet" state indefinitely for that session. Correct behavior. |
| **EC-24** | **User's D3 render fails on an extremely old browser** | Extension targets Chrome/Firefox last 2 major versions. Older browsers not supported. `<ErrorBoundary/>` catches; message: "Your browser is too old to display this dashboard. Please update Chrome or Firefox." |
| **EC-25** | **Dexie fails to open the database (rare corruption)** | `NightOwlDB.open()` throws. Popup and dashboard show a full-page error: "Couldn't open your data store. You may need to reinstall the extension to recover. Your data may not be recoverable." with a link to a support doc. |

---

## 10. Cross-Document Anchors

Names frozen in this document, used verbatim by Docs 4–6:

- **Popup dimensions:** 400 × 560 px (with 44 px `QuotaWarningBanner` variant → 604 px, clamped to browser popup max).
- **Dashboard routes:** `/`, `/week/:weekId`, `/domains`, `/settings`, `/import` (vercel-mode only), `*`.
- **All component names in §4** — match TRD §2.1 file structure.
- **Journey names:** Journey A (Install → First Browse), Journey B (Popup → Dashboard), Journey C (View → Toggle → Export → Delete).
- **State names:** `currentWeekStart`, `honestLinkedInMode`, `selectedTimeWindows`, `selectedCategories`, `overrideModalOpen`, `hoveredCell`, `deleteConfirmOpen`, `deleteConfirmInput`, `settingsMenuOpen`.
- **Hooks named here:** `useCurrentWeekReport`, `useShadowScheduleData`, `useDomains`, `useQuickStats`, `useTrackingEnabled`, `useHostingMode`, `useIsExtensionOrigin`, `useMediaQuery`, `useDashboardState`, `useToast`.
- **Edge case IDs:** EC-01..EC-25 — referenced by Doc 6 §11 QA checklist.
- **URL query params:** `?week=…`, `?mode=…`, `?filter=…`.
- **The invariant:** Clients never bypass the service worker for write operations. All writes go through `chrome.runtime.sendMessage` → `messageRouter` → `handlers/*`. Reads may go direct to Dexie (same-origin only).

---

