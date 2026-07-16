<div align="center">

# 🦉 NightOwl

**A private mirror for the two people who share your browser.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blueviolet.svg)](https://opensource.org/licenses/MIT)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/AreYouNightOwl/NightOwl/pulls)
[![Built with pnpm](https://img.shields.io/badge/built%20with-pnpm-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)

---

**Who you are at 2 PM** `≠` **Who you are at 2 AM**

NightOwl silently watches your browsing patterns — then shows you the split between your **Day Self** and your **Night Self**.

Zero cloud. Zero telemetry. Your data never leaves your browser.

[🌙 Try the Demo](https://nightowl.vercel.app) · [🦊 Install on Firefox](https://addons.mozilla.org/en-US/firefox/addon/nightowl/) · [📦 Chrome Sideload](https://github.com/AreYouNightOwl/NightOwl/releases) · [📖 Documentation](./docs)

</div>

---

## 🪞 The Moment

You open NightOwl on Sunday morning. Two heatmaps stare back at you:

| ☀️ Your Day Self | 🌙 Your Night Self |
|---|---|
| GitHub · Notion · Google Docs | Reddit · YouTube · Wikipedia |
| 9-to-5, clean and focused | 11 PM to 2 AM, feral and curious |

Then you hit **"Honest vs. LinkedIn"** — and watch your carefully curated Productive week collapse into the *actual* split:

```
LinkedIn view:   "23 hours of focused work this week 🎯"
Honest view:     40% Productive · 14% Exploratory · 46% Escapist
```

That gap? **That's why NightOwl exists.**

---

## ✨ What It Does

| Feature | What | How |
|---|---|---|
| 🤫 **Silent Tracking** | Records domains + timestamps as you browse | MV3 service worker, zero UI interruption |
| 🗄️ **100% Local Storage** | Everything stays in your browser's IndexedDB | No servers, no accounts, no cloud |
| ⏰ **Time-of-Day Bucketing** | Every visit tagged: Morning · Afternoon · Evening · Night | Your local timezone, computed at display time |
| 🏷️ **Smart Classification** | 78-domain default map: Productive · Exploratory · Escapist | Heuristic + user override, never LLM |
| 🔥 **Shadow Schedule** | Two side-by-side heatmaps: Day Self vs Night Self | D3.js, color-coded by category |
| 🎭 **Honest vs. LinkedIn** | Toggle between your resume week and your real week | The signature moment — screenshot it |
| 📊 **Weekly Report** | Aggregated stats: category split, top domains, day/night ratio | Cached for fast re-open, auto-rebuilt on new data |
| 🔄 **Category Override** | "YouTube is Exploratory for me" — retroactive | Applies to all past + future visits instantly |
| 📤 **Full JSON Export** | One-click download of all your data | Portable, inspectable, auditable |
| 🗑️ **One-Click Delete** | Type DELETE to wipe everything | Irreversible in < 2 seconds — that's the point |
| 🧹 **90-Day Auto-Purge** | Old visits auto-deleted daily | Weekly reports kept forever |
| ⚠️ **Quota Warning** | Alerts when storage approaches browser limit | Export + purge offered |

---

## 🚫 What It Refuses To Be

This is as important as what it does.

- ❌ **No blocking** — NightOwl observes. It does not intervene.
- ❌ **No notifications** — No "you've been on Reddit for 47 minutes 🚨"
- ❌ **No cloud sync** (MVP) — Your data stays on your device. Period.
- ❌ **No telemetry** — Zero analytics, zero tracking of the tracker.
- ❌ **No content reading** — Records `reddit.com`, never the URL path or page content.
- ❌ **No productivity score** — NightOwl doesn't judge you. It just shows you.
- ❌ **No incognito tracking** — Private browsing is always excluded.
- ❌ **No paid anything** — Free. Open source. Forever.

---

## 🏗️ Architecture

NightOwl is **three deliberately separated runtime contexts** sharing one IndexedDB:

```
┌────────────────────────────────────────────────────┐
│                  YOUR BROWSER                      │
│                                                    │
│  ┌──────────────┐   ┌────────────────────────┐     │
│  │  Service     │   │  IndexedDB: NightOwlDB │     │
│  │  Worker      │──▶│  visits · overrides    │     │
│  │ (background) │   │  reports · settings    │     │
│  └──────────────┘   └──────┬────────┬────────┘     │
│                             │        │             │
│  ┌──────────────┐   ┌──────▼── ┐  ┌───▼──────────┐ │
│  │  Popup       │   │ Dashboard│  │ Dashboard    │ │
│  │  (400×560px) │   │ (ext.)   │  │ (Vercel)     │ │
│  │  Quick stats │   │ Full D3  │  │ Demo + Import│ │
│  └──────────────┘   └──────────┘  └──────────────┘ │
└────────────────────────────────────────────────────┘
```

### Monorepo Structure

```
NightOwl/
├── apps/
│   ├── extension/              # 🧩 Browser extension (background + popup + dashboard)
│   └── web-dashboard/          # 🌐 Standalone dashboard (Vercel-hosted)
├── packages/
│   ├── shared-types/           # 📐 TypeScript types, enums, message contracts
│   ├── shared-tokens/          # 🎨 Design tokens, colors, constants
│   ├── shared-classifier/      # 🏷️ 78-domain classifier, time-window bucketing
│   └── shared-db/              # 🗄️ Dexie.js database, queries, aggregation
├── tools/                      # 🔧 Build scripts, manifest verifier
└── docs/                       # 📖 All 6 technical documents
```

### Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Extension | Manifest V3 + Service Worker | Modern standard, required by Chrome |
| UI Framework | React 18 + TypeScript | Type-safe, well-known |
| Styling | Tailwind CSS + CSS Custom Properties | Fast, consistent, themeable |
| Visualizations | D3.js (per-module imports) | Powerful, tree-shakeable |
| Database | Dexie.js (IndexedDB wrapper) | Promise-based, type-safe, live queries |
| Validation | Zod | Runtime + compile-time safety |
| Build | Vite + vite-plugin-web-extension | Fast, MV3-aware, HMR |
| Package Manager | pnpm workspaces | Monorepo-native, efficient |
| Hosting | Vercel (dashboard) + Firefox AMO | Free tier, zero cost |

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | 20.11.0+ | `nvm install 20.11.0` |
| pnpm | 9.x | `corepack enable && corepack prepare pnpm@9 --activate` |
| A Chromium browser | Latest | Brave · Chrome · Edge · Arc |

### Install & Build

```bash
# Clone the repo
git clone https://github.com/AreYouNightOwl/NightOwl.git
cd NightOwl

# Install dependencies
pnpm install

# Build the extension
pnpm build:extension
```

### Load the Extension (Brave / Chrome / Edge)

1. Open `brave://extensions` (or `chrome://extensions` / `edge://extensions`)
2. Toggle **Developer mode** ON
3. Click **Load unpacked**
4. Select `apps/extension/dist/`
5. 🦉 The NightOwl icon appears in your toolbar

### Run the Dashboard (Dev Mode)

```bash
# Terminal 1 — Extension with HMR
pnpm dev:extension

# Terminal 2 — Dashboard at localhost:5173
pnpm dev:dashboard
```

---

## 🎬 The Signature Moment

**Honest vs. LinkedIn** — the reason NightOwl exists as a product, not just a utility.

| LinkedIn View 🎯 | Honest View 🪞 |
|---|---|
| Only your Productive time | Your *actual* time distribution |
| Resume-shaped achievement bullets | Three columns of truth |
| "23 hours of focused work" | "40% Productive · 46% Escapist" |
| Muted, professional, safe | Bold, colorful, undeniable |

Toggle between them. Stare at the gap. Decide what to do about it — or don't. **NightOwl doesn't judge.**

---

## 🔒 Privacy Architecture

NightOwl's privacy model is not a compliance afterthought — **it is the product's identity**.

| What | Where | Ever transmitted? |
|---|---|---|
| Domain of each visit | IndexedDB (extension origin) | **Never** |
| Full URL of active tab | `chrome.storage.session` (in-memory) | **Never** |
| Timestamps | IndexedDB | **Never** (MVP) |
| Weekly reports | IndexedDB | **Never** (MVP) · Opt-in only in V2 |
| Settings | IndexedDB + `chrome.storage.local` | **Never** |

### Prove it yourself

1. Open DevTools → **Network** tab on any extension page
2. Browse for 5 minutes
3. Count the network requests from NightOwl: **zero**

The `manifest.json` has `host_permissions: []` — even a compromised dependency couldn't phone home without an explicit permission upgrade.

---

## 🗂️ The 78-Domain Classifier

Every visit is auto-classified into one of three categories:

| Category | Color | Examples |
|---|---|---|
| 🟢 **Productive** | Mint green | github.com, stackoverflow.com, notion.so, jira.atlassian.net |
| 🔵 **Exploratory** | Cool blue | wikipedia.org, medium.com, arxiv.org, docs.microsoft.com |
| 🔴 **Escapist** | Rose pink | reddit.com, youtube.com, netflix.com, instagram.com |

**78 domains** in the default map. Unknown domains default to Exploratory — neutral, not judgmental.

**You can override any domain.** "YouTube is Exploratory for me because I watch coding tutorials." The override applies retroactively to all past visits.

---

## 📊 Shadow Schedule

The marquee visualization — two side-by-side D3 heatmaps revealing your browsing split:

<img src="./assets/shadow-schedule-preview.png" alt="Shadow Schedule — Day Self heatmap (green Productive cells) alongside Night Self heatmap (pink Escapist cells)" width="100%" />

- 🟢 **Productive** — GitHub, Stack Overflow, Notion, Jira
- 🔵 **Exploratory** — Wikipedia, Medium, documentation sites
- 🔴 **Escapist** — Reddit, YouTube, Netflix, Instagram
- ⬜ **No data** — You were asleep (hopefully)

Hover any cell → see the top 3 domains, time spent, and category breakdown.

---

## 🗺️ Roadmap

### v1.0 — MVP (Current)

- [x] Silent background tracking
- [x] Local IndexedDB persistence
- [x] Time-of-day bucketing (4 windows)
- [x] 78-domain behavior classification
- [x] Category overrides (retroactive)
- [x] Shadow Schedule heatmaps
- [x] Honest vs. LinkedIn toggle
- [x] Weekly report generation
- [x] JSON export / one-click delete
- [x] 90-day auto-purge
- [x] Storage quota warning
- [x] Firefox AMO distribution
- [x] Chrome sideload distribution

### v2.0 — Post-Launch

- [ ] Optional Supabase sync (aggregated reports only, never raw visits)
- [ ] Multi-device report merge
- [ ] Time-of-day drill-down (click any heatmap cell)
- [ ] Custom time-window definitions
- [ ] Chrome Web Store listing
- [ ] Domain classification learning (local suggestions)
- [ ] Multi-week comparison view
- [ ] Export as image/PDF
- [ ] Weekly email digest (opt-in, no raw data)

---

## 🤝 Contributing

NightOwl is open source and contributions are welcome!

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

Please read the [6 technical documents](./docs) before contributing — they define the architecture, data model, UI specs, and implementation plan in detail.

---

## 📄 License

NightOwl is released under the [MIT License](./LICENSE).

---

<div align="center">

**Built for the person who knows their 2 AM self deserves a mirror — not a judge.** 🌙

[⬆ Back to top](#-nightowl)

</div>
