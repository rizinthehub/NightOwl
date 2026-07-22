# DOCUMENT 1 — Product Requirements Document (PRD)

**Project Name:** NightOwl
**Document Version:** 1.0
**Document Type:** Product Requirements Document (PRD)
**Status:** Approved for Implementation
**Last Updated:** 2026-06-20

---

## 1. Executive Summary

**NightOwl** is a privacy-first browser extension paired with a web-based analytics dashboard that reveals the split between who you are at your desk and who you are at 2 a.m. It silently records the domains you visit and the time-of-day of each visit, then generates a weekly **"shadow schedule"** — two side-by-side heatmaps showing your **Day Self** and your **Night Self** as separate data personas.

The product's signature moment is the **"Honest vs. LinkedIn"** toggle, which juxtaposes the resume-shaped narrative of your week (the meetings, docs, PRs, standups) against what your actual attention was on (the Reddit deep-dives, the YouTube autoplay chains, the 3 a.m. Wikipedia rabbit holes into medieval siege warfare).

NightOwl is built on three deliberately separated technical contexts:

| Context | What it is | Runtime |
|---|---|---|
| **Extension Background** | Manifest V3 service worker that captures tab-navigation events and writes to local IndexedDB | Chrome/Firefox background |
| **Extension Popup** | A minimal React UI (fixed 400×560 px) surfaced from the browser toolbar for quick stats and controls | Chrome/Firefox popup context |
| **Web Dashboard** | A standalone React SPA that reads from the same IndexedDB (via export/import or shared origin) and renders D3.js visualizations | Standard browser tab (Vercel-hosted or local file) |

All personal browsing data lives in the user's own browser via IndexedDB. **Nothing is transmitted anywhere by default.** Optional Supabase sync (V2) transmits only *aggregated weekly reports* — never raw visit rows. This privacy-first architecture is not a compliance afterthought; it is a feature of the product's identity, surfaced prominently in the UI and the extension listing.

The audience is fluent-technical users who already know their browsing habits are watched by ad networks and are drawn to a tool that watches them *for their own benefit* and can be inspected, exported, and wiped at any moment.

---

## 2. Problem Statement

Every person alive with a modern job has two browsing lives:

1. **The public self**, whose browser tab bar at 2:14 p.m. on a Tuesday shows Jira, Notion, GitHub, Google Docs, Figma, and Slack.
2. **The private self**, whose browser tab bar at 12:47 a.m. shows Reddit, YouTube autoplay, a niche forum about mechanical keyboards, three Wikipedia tabs about the fall of Constantinople, and — inexplicably — Zillow listings in a state they will never move to.

Every existing analytics tool assumes only one of these people exists.

| Existing tool | What it does | What it misses |
|---|---|---|
| RescueTime | Tracks time-per-app for productivity coaching | Frames off-work browsing as "distraction" — not identity |
| Screen Time (Apple/Google) | Tells you how many hours you burned in TikTok | No time-of-day pattern, no cross-domain narrative, treats all "unproductive" time identically |
| Ad-network trackers | Sell your browsing to make you buy things | You're the product; the data works against you |
| Nothing | The default state | You have no honest mirror of your own attention |

The result: people carry around a private self that they have never seen, and public self-narratives (resumes, LinkedIn posts, "I've been focused on shipping this quarter") that quietly diverge from where their attention actually went.

**NightOwl exists to give you an honest, private, beautiful mirror of your two selves — and to make the gap between them visible enough that you can decide what, if anything, to do about it.**

The product is not judgmental. It doesn't tell you to close Reddit. It just shows you when you opened it, for how long, and how that pattern compares to your working hours. What you do with that information is your business — which is exactly why the data has to stay on your device.

---

## 3. Product Vision

> **"A private mirror for the two people who share your browser."**

NightOwl should feel like a well-made personal analytics instrument — a Fitbit for your attention, but one you never share with anyone. The dashboard should be beautiful enough that you want to open it on Sunday morning with coffee, and honest enough that the second time you open it, you sit with the results for a minute.

The extension itself should be **invisible**: no notifications, no ads, no engagement loops, no "You've been on YouTube for 47 minutes 🚨" popups. The whole point is that the tool watches quietly and reports weekly. If the extension needed to grab your attention to be useful, it would be the wrong kind of tool.

The dashboard, by contrast, should feel **generous** — dense, information-rich, slightly provocative, and visually confident. The **Honest vs. LinkedIn** toggle is the moment the product earns its place: it is the moment a user shows their friend the tool and their friend immediately installs it.

The name **NightOwl** is deliberate. Dark mode is the default. The color palette leans toward deep indigos and midnight blues. The product does not pretend browsing at 2 a.m. is a moral failure; it treats the Night Self as a legitimate persona worth understanding.

---

## 4. Target Users & Personas

Three named personas are referenced verbatim across Documents 2–6. Their names are **Kavya**, **Diego**, and **Wren**.

### Persona 1 — Kavya Rao, the Junior Developer Who Doom-Scrolls at Night

| Attribute | Detail |
|---|---|
| Age | 25 |
| Role | Junior full-stack developer, second year at a Series B fintech company, London |
| Context | Ships work she's proud of during the day. Then, most nights, opens Reddit "just for a minute" and closes her laptop at 2:30 a.m. having read arguments about mechanical keyboards and monorepo tooling. Wakes tired, ships less the next day, feels vaguely guilty. |
| Devices | MacBook Pro (work + personal), Pixel 8 (mostly used for Reddit at night in bed — out of scope for NightOwl since it's browser-only) |
| **Goals** | See the actual shape of her nights. Understand whether the "I only did it for 10 minutes" story she tells herself matches reality. Find out if there's a pattern she can interrupt. |
| **Pain Points** | Screen Time on her phone tells her about apps, but her doom-scrolling is desktop Reddit — invisible to Screen Time. She doesn't want another app that nags her. She doesn't want to send her browsing data to a company. |
| **Why NightOwl** | She installs it, forgets about it, opens the dashboard the next Sunday, and sees a heatmap of Reddit visits between 11 p.m. and 2 a.m. that she cannot argue with. The **Honest vs. LinkedIn** toggle is the moment she screenshots the dashboard and posts it privately to her groupchat. |
| **Maps to user stories** | US-01, US-02, US-03, US-04, US-05, US-06, US-07, US-09, US-10, US-11, US-12, US-13 |

### Persona 2 — Diego Fernández, the University Student Who Procrastinates With YouTube

| Attribute | Detail |
|---|---|
| Age | 21 |
| Role | Third-year Computer Science student, Barcelona |
| Context | Has three essays due, one final project, and unread lecture notes. Instead spends four hours watching a YouTuber build a mechanical keyboard from scratch. Justifies it as "learning." Isn't sure whether to believe himself. |
| Devices | Windows laptop (Chrome), sometimes a shared family desktop |
| **Goals** | Get an honest read on whether his "productive procrastination" (documentaries, coding tutorials, tech YouTube) is genuinely educational or just a nicer-flavored escape. See if his self-image as a "curious student who learns from YouTube" matches the actual receipt. |
| **Pain Points** | Existing productivity tools force him to declare in advance what counts as work. YouTube is *sometimes* research and *sometimes* procrastination; a blunt block-list can't tell the difference. He has zero interest in a tool that shames him. |
| **Why NightOwl** | The three-way classification (**Productive / Exploratory / Escapist**) matches his intuition — YouTube gets tagged Escapist by default, but he can override specific channels/domains. The dashboard shows the ratio, and the shadow schedule shows exactly when his "learning" happens (spoiler: mostly at 1 a.m., when everything looks like learning). |
| **Maps to user stories** | US-01, US-02, US-03, US-04, US-05, US-06, US-07, US-08, US-09, US-10, US-11 |

### Persona 3 — Wren Callaghan, the Remote Worker Who Can't Separate Work and Personal

| Attribute | Detail |
|---|---|
| Age | 34 |
| Role | Product manager at a fully-remote SaaS company, based in Dublin. Works from home five days a week. |
| Context | Their work browser and personal browser are the same browser, on the same laptop, in the same room where they also live their life. "Work hours" is a fiction they gave up on around month three of remote work. Slack pings at 10 p.m.; Instagram at 11 a.m. |
| Devices | MacBook Air (Firefox primary), iPad (out of scope) |
| **Goals** | Get a concrete picture of how blurred work and personal actually are. Reclaim some sense of a "workday" that has a shape. Maybe — quietly, privately — see whether they're actually working the hours they think they're working. |
| **Pain Points** | Everything they try (Notion trackers, time-boxing apps, browser blockers) requires them to remember to use it in the moment. They want a tool that observes silently and reports weekly, with no need to remember it exists day-to-day. |
| **Why NightOwl** | The extension is invisible during the week. The Sunday dashboard shows Slack visits on Saturday afternoons, Instagram at 10:30 a.m. Tuesdays, and Notion at 11:45 p.m. Wednesdays. They can see the pattern of their week for the first time. If they want to send it to their therapist, they can export the JSON. If they never want to see it again, they hit Delete and it's gone. |
| **Maps to user stories** | US-01, US-02, US-03, US-04, US-05, US-06, US-07, US-08, US-09, US-10, US-11, US-12, US-13, US-14 |

---

## 5. The Three Build Contexts

This section is referenced by every subsequent document. **These names are frozen.**

| Context | Name (used across docs) | Runtime | Build pipeline | UI framework |
|---|---|---|---|---|
| **Extension Background** | `extension-background` | Manifest V3 service worker (Chrome/Firefox) | Vite + `vite-plugin-web-extension` | None (headless) |
| **Extension Popup** | `extension-popup` | Popup context surfaced from toolbar icon | Same build pipeline as background (bundled together into the extension `.zip`) | React 18 + TypeScript + Tailwind CSS |
| **Web Dashboard** | `web-dashboard` | Standard browser tab (Vercel-hosted OR local file) | Vite (standard SPA) | React 18 + TypeScript + Tailwind CSS + D3.js |

The three contexts share:
- **Shared types** (`packages/shared-types/`) — TypeScript interfaces, enums, message types.
- **The IndexedDB schema definition** (Dexie.js class), which is imported by all three contexts but instantiated per-context.

They do **not** share:
- The React component tree (popup and dashboard are separate React apps with separate design languages, though tokens are shared).
- The build pipeline (extension is bundled with `vite-plugin-web-extension`; dashboard is standard Vite).
- The runtime environment (service worker vs popup vs full page).

The exact folder layout and monorepo decision live in the TRD (Document 2 §2).

---

## 6. Feature List

### 6.1 MVP Features (v1.0 — must ship)

Every MVP feature has a stable `F-XX` identifier used in Documents 2–6.

| ID | Feature | Description | Build context |
|---|---|---|---|
| **F-01** | Silent background tracking | Manifest V3 service worker subscribes to `chrome.tabs.onUpdated` and captures `{domain, timestamp, timeSpentEstimate}` on navigation. Zero UI interruption. Zero network activity. | extension-background |
| **F-02** | Local IndexedDB persistence | All visits written to a local IndexedDB database via Dexie.js. Never transmitted anywhere by default. | extension-background |
| **F-03** | Time-of-day bucketing | Each visit auto-assigned to one of four windows: **Morning** (06:00–11:59), **Afternoon** (12:00–17:59), **Evening** (18:00–23:59), **Night** (00:00–05:59). Local timezone. | extension-background |
| **F-04** | Behavior classification (heuristic) | Each visit's domain auto-classified as **Productive**, **Exploratory**, or **Escapist** using a curated default domain map (≥ 30 domains) with a fallback rule for unlisted domains. | extension-background |
| **F-05** | Category override | User can permanently reclassify any domain (e.g., "YouTube is Exploratory for me"). Override persists in IndexedDB and applies retroactively to future dashboard queries. | web-dashboard |
| **F-06** | Extension popup — quick stats | Toolbar-icon popup (fixed 400×560 px) shows: current time window, today's top 3 domains, today's Productive/Exploratory/Escapist split, tracking on/off toggle, "Open Dashboard" button. | extension-popup |
| **F-07** | Tracking on/off toggle | User can pause tracking entirely from the popup. State persists across service worker restarts and browser restarts. | extension-popup + extension-background |
| **F-08** | Incognito exclusion | The extension is not granted incognito access by default; if a user enables it, incognito visits are explicitly filtered out of IndexedDB writes. Documented in-app. | extension-background |
| **F-09** | Web dashboard — Shadow Schedule | Two side-by-side D3.js heatmaps: **Your Day Self** (visits during Morning + Afternoon) and **Your Night Self** (visits during Evening + Night), color-coded by category. This is the marquee visualization. | web-dashboard |
| **F-10** | Web dashboard — Honest vs. LinkedIn toggle | A prominent toggle swaps the dashboard between two data views: **LinkedIn** (only Productive visits, aggregated as a resume-shaped weekly summary) and **Honest** (the actual full distribution). | web-dashboard |
| **F-11** | Weekly report generation | On dashboard open, an aggregated `WeeklyReport` is computed from raw visits and cached in IndexedDB (fast re-open). Report shows totals per category, top domains per time window, day/night split. | web-dashboard |
| **F-12** | Full JSON data export | One-click download of the entire local IndexedDB state as a portable `.json` file (schema defined in Data Doc §7). | extension-popup + web-dashboard |
| **F-13** | One-click data delete | Full IndexedDB wipe with a "type DELETE to confirm" gate. Confirmed deletion is irreversible and complete within 2 seconds. | extension-popup + web-dashboard |
| **F-14** | Auto-purge visits older than 90 days | Background alarm runs daily; deletes any `visits` rows older than 90 days. Weekly reports are retained. | extension-background |
| **F-15** | Storage-quota warning | When IndexedDB estimated usage exceeds 80% of the browser's quota, popup and dashboard show a persistent banner offering export + purge. | extension-popup + web-dashboard |

### 6.2 V2 Features (post-launch roadmap)

| ID | Feature | Notes |
|---|---|---|
| F2-01 | Optional Supabase sync | Email or Google login. **Only aggregated weekly reports** sync; raw visits never leave the device. Manual push/pull, not auto. |
| F2-02 | Multi-device merge | If the same user has NightOwl installed on two computers, the dashboard can pull weekly reports from both and merge them for a combined view. |
| F2-03 | Time-of-day drill-down | Click any hour in the shadow schedule → modal with per-domain breakdown for that hour across the week. |
| F2-04 | Weekly email digest | Optional email-only summary of the week's shadow schedule (opt-in, powered by Resend). Never includes raw visit data. |
| F2-05 | Custom time-window definitions | User can define their own time windows (e.g., "my night starts at 10 p.m."). |
| F2-06 | Chrome Web Store distribution | Requires Google's paid dev account + review. Deferred to V2 because Firefox AMO + sideload cover MVP audience. |
| F2-07 | Domain classification learning | Suggest reclassification based on usage patterns (e.g., "you visit `docs.internal-tool.com` mostly during work hours — reclassify as Productive?"). |
| F2-08 | Multi-week comparison view | Overlay this week's shadow schedule with last week's or the trailing 4-week average. |
| F2-09 | Export as image/PDF | Generate a shareable image of the shadow schedule (with user's consent), for the "screenshot to groupchat" moment. |
| F2-10 | Focus mode integration | Optional gentle nudge in the popup during a self-declared "focus window" if visits to Escapist domains cross a threshold. Off by default. |

### 6.3 Out of Scope (will not be built)

Non-features are deliberate — they define what NightOwl is by defining what it refuses to be.

- **No blocking** — no "you've been on Reddit for 30 minutes, blocking now." NightOwl observes; it does not intervene.
- **No shaming notifications** — no popups, no toasts, no red badges saying "distracted!". The product's contract is silent observation + weekly reveal.
- **No mobile app** — browser only; mobile browser extensions are limited and inconsistent. Mobile browsing is explicitly not tracked.
- **No cross-user comparison** — NightOwl never compares you to "other users like you." That framing would require sending your data somewhere.
- **No advertising, ever** — the extension listing will explicitly state this.
- **No third-party analytics** in the extension or the dashboard. Not even privacy-friendly ones. The extension emits zero telemetry.
- **No LLM classification in MVP** — the classifier is a hand-curated deterministic map. LLM-assisted classification could be a V2 opt-in that runs locally, but shipping an LLM in an extension in MVP is out of scope.
- **No content analysis** — NightOwl records the *domain* (e.g., `reddit.com`), never the URL path, page title, or content. What you read is your business.
- **No password fields, form data, or DOM access** — no content scripts are used in MVP. All tracking is via `chrome.tabs.onUpdated`.
- **No "productivity score"** or gamified engagement metric. The product refuses to turn attention into a leaderboard.
- **No Chrome Web Store submission in MVP** (see F2-06).

---

## 7. User Stories (all MVP features)

Format: **"As a [persona], I want to [action] so that [outcome]."** Each story references its `F-XX` feature ID and the persona(s) it primarily serves.

### F-01 — Silent background tracking
- **US-01a** (Kavya, Diego, Wren): As a user, I want the extension to record which websites I visit and when, without any interruption, so that I can review my browsing patterns later without having to remember to log anything.
- **US-01b** (Wren): As a user, I want the extension to keep working even when I close and reopen my browser, so that my data is continuous across sessions.

### F-02 — Local IndexedDB persistence
- **US-02a** (Kavya): As a privacy-conscious user, I want my browsing data to stay on my device and never be transmitted to a server, so that I can use this tool without worrying about surveillance.
- **US-02b** (Wren): As a user, I want the extension to work fully offline, so that I don't need internet for the tracking or the dashboard to function.

### F-03 — Time-of-day bucketing
- **US-03a** (Kavya): As a night browser, I want each visit categorized by which part of the day it happened in, so that I can see the shape of my morning, afternoon, evening, and night selves separately.

### F-04 — Behavior classification (heuristic)
- **US-04a** (Diego): As a user, I want each website automatically tagged as Productive, Exploratory, or Escapist, so that I don't have to manually categorize hundreds of domains.
- **US-04b** (Diego): As a user, I want to know how the classifier decided (was it in the default list, or the fallback?) so I can trust or override it.

### F-05 — Category override
- **US-05a** (Diego): As a user with a domain that the default classifier gets wrong for my life, I want to permanently reclassify it (e.g., "for me, YouTube is Exploratory, not Escapist"), so that my dashboard reflects my actual context.
- **US-05b** (Wren): As a user who overrode a category, I want the override to apply to past visits too, so I don't have to recategorize each visit individually.

### F-06 — Extension popup — quick stats
- **US-06a** (Kavya): As a user, I want a small popup from the toolbar icon showing what my browsing looks like today, so I can get a quick temperature check without opening the full dashboard.
- **US-06b** (Wren): As a user, I want to see which time window I'm currently in and my top few domains for today, so I can catch a pattern in the moment if I want to.

### F-07 — Tracking on/off toggle
- **US-07a** (Wren): As a user, I want to be able to pause tracking entirely (e.g., during a specific browsing session I want to keep private), so I retain control over what's recorded.
- **US-07b** (Diego): As a user, I want the tracking toggle to survive a browser restart, so I don't have to keep re-disabling it.

### F-08 — Incognito exclusion
- **US-08a** (Wren): As a user, I want incognito browsing never to be recorded, so that the extension respects the intent of private browsing.

### F-09 — Web dashboard — Shadow Schedule
- **US-09a** (Kavya): As a user, I want to see two side-by-side heatmaps — my Day Self and my Night Self — so that the split between my two browsing personas is immediately visible.
- **US-09b** (Kavya): As a user, I want the heatmap cells color-coded by behavior category, so I can see at a glance whether a given hour was mostly Productive, Exploratory, or Escapist.
- **US-09c** (Wren): As a user, I want to hover any heatmap cell and see which domains I visited in that hour and for how long, so the visualization is drillable.

### F-10 — Honest vs. LinkedIn toggle
- **US-10a** (Kavya): As a user, I want a toggle that swaps between the "LinkedIn" view (only my Productive time, framed like a resume) and the "Honest" view (the actual full picture), so that the gap between my two selves is undeniable.
- **US-10b** (Diego): As a user, I want the toggle transition to be visually confident so it feels like a moment, not a data-filter checkbox.

### F-11 — Weekly report generation
- **US-11a** (Wren): As a user, I want to see a summary of the week showing totals per category and my top domains per time window, so I can absorb the week in a single glance.
- **US-11b** (Wren): As a user, I want the weekly report to load quickly on subsequent dashboard opens, so the dashboard feels responsive.

### F-12 — Full JSON data export
- **US-12a** (Kavya): As a user, I want to download all my collected data as a single JSON file, so I can archive it, back it up, or take it to another tool.
- **US-12b** (Kavya): As a privacy-conscious user, I want to be able to inspect exactly what's stored about me in a human-readable format, so the tool proves it isn't hiding anything.

### F-13 — One-click data delete
- **US-13a** (Wren): As a user, I want a clearly labeled "Delete All My Data" button that fully wipes IndexedDB when I confirm it, so I can walk away from the tool cleanly.
- **US-13b** (Wren): As a user, I want the deletion to require typing DELETE (not a single accidental click), so I don't wipe my data by mistake.

### F-14 — Auto-purge visits older than 90 days
- **US-14a** (Wren): As a long-term user, I want the extension to automatically discard visits older than 90 days, so my local storage doesn't grow unboundedly.

### F-15 — Storage-quota warning
- **US-15a** (Wren): As a user approaching the browser's storage limit, I want to see a warning in the popup and dashboard offering me an export + purge option, so I never lose data to a silent quota failure.

---

## 8. Success Metrics

NightOwl is a free product with **zero telemetry** on its users' browsing data. This creates a tension: how do you measure success when the product's promise is "we don't watch you"?

Answer: we measure only the **coarse-grained, non-personal signals** that the extension stores and hosts themselves emit — install counts, listing views, and the dashboard's own opt-in usage counter for its own operations (dashboard opens, exports, deletes — none of which reveal browsing content).

### 8.1 North Star Metric

**Weekly Dashboard Return Rate (WDRR)** = the fraction of installed users who open the dashboard more than once in a 7-day window.

This measures the single moment that defines whether NightOwl is a real product or a novelty: **do users come back on Sunday to look at their week?** If yes, the shadow-schedule narrative is working. If no, the extension is a one-time gimmick.

Target: **≥ 25% WDRR within 90 days of launch.**

Measured via a minimal, opt-in, no-personal-data counter stored on the Vercel-hosted dashboard's origin (a single anonymous hit per dashboard-open, no fingerprinting).

### 8.2 Supporting Metrics

| Metric | Target (90 days post-launch) | Measurement source |
|---|---|---|
| Firefox AMO active installs | ≥ 500 | Firefox AMO dashboard |
| Sideload distribution downloads | ≥ 200 | GitHub release download count |
| Weekly dashboard opens (any user) | ≥ 1,500 / week | Anonymous dashboard hit counter |
| Data export usage | ≥ 8% of active users export at least once | Anonymous export-event counter (opt-in on dashboard) |
| Data delete usage | ≤ 5% (want to know when users leave) | Anonymous delete-event counter |
| Extension listing conversion (view → install) | ≥ 12% | Firefox AMO listing stats |
| p95 popup open latency | ≤ 250 ms | Client instrumentation (dashboard only) |
| p95 dashboard chart render | ≤ 2 s (per F-11 NFR) | Client instrumentation |

### 8.3 Qualitative Signals

- Screenshots of NightOwl dashboards posted to Twitter/Bluesky/Mastodon with the "Honest vs LinkedIn" framing intact.
- Blog posts / newsletter mentions in privacy-tech and productivity communities (Hacker News, r/selfhosted, r/browsers, DHH's linkage, Ellen Fishbein-adjacent audiences).
- Portfolio use: junior developers listing NightOwl on their portfolios as a shipped project.
- Unsolicited requests to open-source the classifier (a good signal — it means people trust the taxonomy).

---

## 9. Constraints & Assumptions

### 9.1 Product Constraints (binding principles)

| ID | Constraint |
|---|---|
| **C-01** | **All personal browsing data stays local (IndexedDB) by default.** No visit rows, no URLs, no timestamps ever leave the device without explicit user opt-in to Supabase sync (V2). |
| **C-02** | **Even with sync enabled, raw visits never sync** — only aggregated weekly reports (top domains, category totals). Enforced by only exposing an aggregation function to the sync module; raw table is not readable from sync context. |
| **C-03** | **No telemetry on browsing data.** The extension emits zero network requests related to user browsing behavior. |
| **C-04** | **The extension is silent.** No notifications, no toasts, no engagement pings. The only user-triggered surfaces are the popup and the dashboard. |
| **C-05** | **No content scripts in MVP.** Tracking is domain-only via `chrome.tabs.onUpdated`. No DOM access, no reading page content, no form data. |
| **C-06** | **No URL-path storage.** Only the registrable domain is recorded (e.g., `reddit.com`, not `reddit.com/r/mechanicalkeyboards/comments/...`). What you read is your business. |
| **C-07** | **Incognito is never tracked.** Extension does not request incognito access by default; if user grants it, the extension explicitly filters out incognito tabs from writes. |
| **C-08** | **The dashboard must work with local-only data.** No account required. Optional sync is opt-in and additive, not required. |
| **C-09** | **90-day retention by default.** Older visits auto-purged. Weekly reports retained indefinitely (they're small and aggregate). |
| **C-10** | **English-only in MVP.** i18n is V2. |
| **C-11** | **Desktop browsers only** (Chrome and Firefox). No mobile, no Safari in MVP (Safari extension model differs significantly). |

### 9.2 Technical Constraints

| ID | Constraint |
|---|---|
| **C-12** | **Manifest V3.** Chrome deprecated Manifest V2. NightOwl builds on MV3 — service worker background, not persistent background page. |
| **C-13** | **Service worker lifecycle.** MV3 service workers are terminated after ~30 seconds of inactivity. All tracking logic must be event-driven (respond to `chrome.tabs.onUpdated` events), not loop-based. Long-running state must be persisted (IndexedDB or `chrome.storage.session`) and re-read on wake. |
| **C-14** | **IndexedDB quota.** Browser quotas vary (~60% of free disk in Chrome, ~10% of free disk in Firefox). Extension must handle quota-exceeded errors gracefully (F-15). |
| **C-15** | **Extension bundle size.** Firefox AMO recommends < 5 MB total. NightOwl's target: extension `.zip` under 2 MB. This constrains D3.js usage in the popup (dashboard-only). |
| **C-16** | **No remote code execution.** MV3 forbids remotely-loaded JS. All code ships in the extension bundle. |
| **C-17** | **CSP compliance.** Extension code runs under strict Content Security Policy. No `eval`, no `new Function`, no inline scripts. |
| **C-18** | **The web dashboard is a separate app** and does not have automatic access to the extension's IndexedDB. Access is via one of three mechanisms defined in TRD §2: (a) export/import JSON, (b) same-origin loading of dashboard from within extension pages, (c) optional Supabase sync. NightOwl MVP uses mechanism (b) — dashboard is bundled with the extension and opened via `chrome.runtime.getURL('dashboard.html')`. |
| **C-19** | **Vercel-hosted dashboard is a "demo mode" that can also import JSON exports** — it does not have access to any user's IndexedDB. |

### 9.3 Assumptions

| ID | Assumption |
|---|---|
| **A-01** | Users are willing to install a browser extension from Firefox AMO or via a sideload `.zip` from GitHub Releases. |
| **A-02** | Users primarily browse in one desktop browser (Chrome OR Firefox); multi-browser aggregation is a V2 need (F2-02). |
| **A-03** | The 30+ domain default classification covers ~70% of typical daily browsing for the target personas. The remaining 30% falls into the "Exploratory" default bucket unless the user overrides. |
| **A-04** | Users open the dashboard weekly or less frequently — not daily. This is a "Sunday morning" tool, not a real-time monitor. |
| **A-05** | Firefox AMO's review process for MVP is straightforward given the extension has narrow, legitimately-scoped permissions and no remote code. |
| **A-06** | 90 days of visit history is enough for the majority of users' analytical needs. Power users can export weekly. |
| **A-07** | Users find the "Honest vs LinkedIn" framing provocative-in-a-good-way, not offensive. (The extension listing is written so a user who finds this framing off-putting will self-select out during install.) |
| **A-08** | Latest two versions of Chrome and Firefox are in scope. Safari (WebExtensions model diverges), Edge (Chromium — likely works but not verified), and Brave (Chromium — likely works but not verified) are out of scope for support but likely work incidentally. |

---

## 10. Risks & Mitigations

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| **R-01** | **Manifest V3 service worker sleeps mid-tracking.** After 30s of inactivity the SW is torn down; a subsequent `chrome.tabs.onUpdated` event wakes a fresh instance with no in-memory state. | Certain | Medium | (a) All tracking logic is fully event-driven — no in-memory queues that would be lost. (b) Every event handler is idempotent and self-contained: read tab URL → derive domain → write to IndexedDB → done. (c) Any pending state (last-known-active-tab-start-time) is persisted to `chrome.storage.session` at write time and re-read on wake. (d) The extension registers a `chrome.alarms` alarm to periodically wake and run maintenance (e.g., F-14 auto-purge). |
| **R-02** | **IndexedDB quota exceeded** silently drops writes. | Medium | High | F-15: monitor `navigator.storage.estimate()` on write; when usage > 80% of quota, surface warning banner in popup and dashboard with export + purge options. Auto-purge (F-14) keeps typical users well under quota. |
| **R-03** | **Classification is often "wrong" from the user's perspective** (e.g., a research-heavy YouTube user resents YouTube being labeled Escapist). | High | Medium | F-05 override system is a first-class feature, not an afterthought. Onboarding acknowledges the classifier is heuristic. Dashboard shows "This domain was classified by the default list — [override]" affordance on any domain card. |
| **R-04** | **Users fear the extension is secretly sending data** — a legitimate fear given the browser-extension ecosystem's reputation. | Medium | High | (a) The `manifest.json` requests only the minimum permissions (`tabs`, `storage`, `alarms`). No `host_permissions: <all_urls>`. (b) Zero network requests emitted by the extension. Verifiable in DevTools. (c) The extension source is open-source on GitHub with a build script that produces a bit-for-bit reproducible `.zip`. (d) Extension listing explicitly promises "no data ever leaves your browser." (e) In-app privacy page in the popup links to the source, the network-tab proof, and the local IndexedDB inspector. |
| **R-05** | **Chrome Web Store review rejects the extension** for permission scope or category-classifier concerns. | Medium | Medium | MVP does not target Chrome Web Store (F2-06). Distribution is via Firefox AMO (typically faster, less punitive review) and Chrome sideload `.zip` from GitHub Releases. Chrome Web Store is deferred to V2. |
| **R-06** | **Service worker never wakes** for tracking on a very-low-activity user (e.g., leaves one tab open for 6 hours). | Medium | Low | `chrome.alarms.create({ periodInMinutes: 5 })` fires a lightweight wake-and-check every 5 minutes to ensure the extension isn't fully dormant. Also captures long-dwell time on a single tab as a "dwell" record. |
| **R-07** | **User in different timezone than local timezone assumed by browser** (e.g., traveler). | Low | Low | All timestamps stored as UTC epoch ms. Time-window bucketing (F-03) uses the browser's current local timezone at *display* time in the dashboard — not at write time. This means historical visits get re-bucketed if the user changes timezone, which is the correct behavior. |
| **R-08** | **Domain-only tracking still feels like surveillance to some users.** | Low | Medium | The extension listing prominently states what is and isn't tracked (see C-05, C-06). The onboarding popup on first install shows a sample of "what NightOwl sees" (a domain and a timestamp — nothing else). |
| **R-09** | **Dashboard opened from a Vercel URL cannot access the extension's IndexedDB** (different origin). | Certain | Medium | Per C-18 and C-19: the primary dashboard is bundled with the extension and served from the extension's own origin (`chrome-extension://.../dashboard.html`) which shares IndexedDB with the extension. The Vercel-hosted dashboard is a "demo + JSON import" mode explicitly labeled as such. |
| **R-10** | **Auto-purge (F-14) deletes visits a user wanted to keep.** | Low | Low | (a) 90-day retention is generous. (b) Weekly reports are retained indefinitely, so historical aggregate insight survives the purge. (c) Users can export monthly if they want raw retention beyond 90 days. |
| **R-11** | **Firefox AMO review requires disclosure of every permission's purpose.** | Certain | Low | AMO submission checklist (Doc 6 §9) includes pre-written permission justifications. |
| **R-12** | **The "Honest vs LinkedIn" framing turns off a segment of potential users.** | Medium | Low | This is a feature, not a bug. The framing self-selects the audience toward users who will actually use the tool. Extension listing copy is honest about the tone. |
| **R-13** | **Service worker recomputes weekly report on every dashboard open — slow for heavy users.** | Medium | Low | F-11 caches the computed `WeeklyReport` in IndexedDB (`weeklyReports` table). Regenerated only if the underlying week's visits change (dirty flag on writes). |
| **R-14** | **Browser update changes Manifest V3 semantics.** | Low | Medium | Version-pin against MV3 spec at time of build. Track Chrome + Firefox release notes for MV3 changes. Extension has a semver in `manifest.json` and can push updates via AMO. |

---

## 11. Cross-Document Anchors

The following names, IDs, and terms established in this PRD are referenced verbatim across Documents 2–6. **Do not rename them.**

- **Product name:** **NightOwl** (title case, one word).
- **Persona names:** **Kavya**, **Diego**, **Wren**.
- **Feature IDs:** `F-01` through `F-15` (MVP), `F2-01` through `F2-10` (V2).
- **User story IDs:** `US-01` through `US-15` with suffixes (`US-09a`, `US-09b`, `US-09c`).
- **The three build contexts:** `extension-background`, `extension-popup`, `web-dashboard`.
- **The four time windows:** `Morning` (06:00–11:59), `Afternoon` (12:00–17:59), `Evening` (18:00–23:59), `Night` (00:00–05:59). Local timezone at display time. Enum name `TimeWindow` with values `MORNING`, `AFTERNOON`, `EVENING`, `NIGHT`.
- **The three behavior categories:** `Productive`, `Exploratory`, `Escapist`. Enum name `BehaviorCategory` with values `PRODUCTIVE`, `EXPLORATORY`, `ESCAPIST`.
- **The marquee visualization:** **Shadow Schedule** — two side-by-side D3 heatmaps labeled **Your Day Self** and **Your Night Self**.
- **The signature toggle:** **Honest vs. LinkedIn** (with the period after "vs" — this is the canonical spelling used in code copy).
- **The North Star metric:** **WDRR** (Weekly Dashboard Return Rate), target ≥ 25%.
- **IndexedDB table names:** `visits`, `domainOverrides`, `weeklyReports`, `settings`. (Defined in Data Doc §1.)
- **The extension bundle output:** a `.zip` distributed via **Firefox AMO** and **GitHub Releases** (sideload).
- **The dashboard deployment:** Vercel (`nightowl.vercel.app`, "demo + JSON import mode") + extension-bundled dashboard (`chrome-extension://.../dashboard.html`, primary mode).
- **Retention policy:** 90 days for `visits`; indefinite for `weeklyReports`.
- **Aesthetic codename:** **"Night Ledger"** — dark, precise, data-forward, gently provocative. Referenced in UI/UX Document §1.

---

