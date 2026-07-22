# DOCUMENT 4 — UI/UX Design Document

**Project Name:** NightOwl
**Document Version:** 1.0
**Document Type:** UI/UX Design Document
**Status:** Approved for Implementation
**Last Updated:** 2026-06-20
**References:** PRD (Doc 1) — aesthetic codename "Night Ledger", personas Kavya/Diego/Wren, F-01..F-15; TRD (Doc 2) — three build contexts, `packages/shared-tokens/`, D3.js visualization spec; App Flow (Doc 3) — component tree, popup dimensions, dashboard routes

---

## 1. Design Philosophy

### 1.1 The Codename — "Night Ledger"

NightOwl's visual identity is **a personal accounting book kept in the dark hours** — a private ledger of who you were at each hour, marked in ink, closed at dawn. The interface should feel like a well-made instrument for looking honestly at yourself: quiet, dense, information-forward, dark by default, and just provocative enough that the user pauses when they see the Honest vs. LinkedIn toggle.

The name **NightOwl** is not a joke — dark mode is the default because the product's subject matter (your late-night self, your Sunday-morning reckoning) is fundamentally an after-hours conversation. A bright, cheerful, optimistic dashboard would feel dishonest for a product built on the premise that you're carrying around a private self you haven't looked at.

### 1.2 The Three Pillars

1. **Digital self-awareness, not surveillance.** The UI must never feel like a warden's console. No red alerts, no shame-red counters, no "you wasted 4 hours today" framing. The tone is that of a friend showing you a photograph of yourself you didn't know they took, and letting you look at it in your own time.

2. **Dense but calm.** This is a data-forward product for fluent-technical users. The dashboard is comfortable with a lot of numbers on screen, but it uses typography, whitespace, and restrained color to keep the density from becoming noise. Think Linear, not Salesforce.

3. **Signature moment, restrained frame.** The **Honest vs. LinkedIn toggle** is the moment the product earns its place. Everything around it — the layout, the heatmaps, the domain lists — is deliberately quieter so the toggle can land as the emotional beat it needs to be. If everything shouted, nothing would.

### 1.3 What NightOwl Is NOT

- **Not a wellness app.** No breathing exercises, no "take a break" prompts, no gentle green checkmarks affirming your good behavior.
- **Not a productivity app.** No "focus score", no gamified streak, no goal-setting UI.
- **Not a corporate analytics dashboard.** No pie charts, no KPI tiles, no "vs. last quarter" comparisons dressed up as insight.
- **Not a moralistic tool.** The Escapist category is red-pink because it's *high energy*, not because it's *bad*. The UI never labels a category as good or bad.
- **Not consumer-glossy.** No 3D icons, no neon gradients, no "wow" onboarding animation. The extension is silent (PRD C-04); its UI should be too.
- **Not brutalist.** Despite the dark-mode + monospace-detail leanings, this is not aggressively raw. Corners are rounded (≤ 12 px). Type is refined. It's a considered dark interface, not a punk one.

### 1.4 Aesthetic References

- **Linear** — dark, dense, monospace details, restrained color, focus on typography.
- **Vercel dashboard** — calm, precise, information density without visual noise.
- **Arc browser's boost/split-view** — willing to be opinionated about its aesthetic identity.
- **Kindle Oasis reading UI (dark mode)** — a serious surface for a serious activity.
- **Whitney Museum's identity system** — bold, quiet, generous whitespace.
- **The New York Times Sunday review section in print** — the tone of Sunday-morning honesty.

### 1.5 Binding Visual Rules

- **Dark theme only in MVP.** No light-mode toggle. Light mode is V2 (F2 category, not enumerated).
- **Surfaces defined by hairline borders + subtle elevation**, never by heavy drop shadows.
- **One signature accent color** — a specific electric mint (`#5EEAD4`). Use it *sparingly*, like saffron. Never for backgrounds.
- **Category colors are the loudest colors in the UI.** They are used exclusively in charts, badges, and legends. Never as decorative fills.
- **Time-window colors** are used only in the heatmaps and the current-window pill in the popup.
- **Type is white.** All UI text is `--color-text-primary` or a transparency variant. Color is reserved for data.
- **Monospace for domains, timestamps, and durations.** Sans-serif for everything else. This is a ledger; the ledger entries look like ledger entries.
- **All rounded corners ≤ 12 px.** No pill-shaped cards. No 24 px rounded modals.
- **Animation is functional and short.** Duration ≤ 250 ms except for chart draw-in (≤ 500 ms) and the Honest↔LinkedIn transition (300 ms).

---

## 2. Color System

All colors are defined as CSS custom properties in `apps/web-dashboard/src/styles/tokens.css` (and equivalently in `apps/extension/src/popup/styles.css`), driven by TypeScript constants in `packages/shared-tokens/src/colors.ts`. Hex values are canonical — do not approximate.

### 2.1 Token Definitions

```css
/* apps/web-dashboard/src/styles/tokens.css */
:root {
  /* ─── Backgrounds ─── */
  --color-bg-base:           #0A0B10;   /* Page background — deep, slightly cool black */
  --color-bg-elevated:       #11131B;   /* Cards, modals, popup surface */
  --color-bg-overlay:        #171A24;   /* Hovered cards, secondary surfaces */
  --color-bg-sunken:         #06070C;   /* Code blocks, inset inputs, domain-list rows */

  /* ─── Surfaces (interactive) ─── */
  --color-surface:           #1A1D28;
  --color-surface-hover:     #232735;
  --color-surface-pressed:   #2D3244;

  /* ─── Borders ─── */
  --color-border-subtle:     #1E212C;   /* Section dividers, faint list separators */
  --color-border-default:    #2A2E3C;   /* Default card border */
  --color-border-strong:     #3A4055;   /* Focused fields, active tabs */

  /* ─── Text ─── */
  --color-text-primary:      #ECEEF2;
  --color-text-secondary:    #A8ADBB;
  --color-text-tertiary:     #6D7385;
  --color-text-disabled:     #454A5A;
  --color-text-inverse:      #0A0B10;   /* On accent backgrounds */

  /* ─── Accent (signature) ─── */
  --color-accent:            #5EEAD4;   /* Electric mint — CTAs only */
  --color-accent-hover:      #4FD9C3;
  --color-accent-pressed:    #3AC0AA;
  --color-accent-muted:      #5EEAD41F;  /* 12% — selected backgrounds */
  --color-accent-glow:       #5EEAD440;  /* 25% — focus rings */

  /* ─── Time-window colors ─── (used in heatmap axes, popup pill, legend) */
  --color-window-morning:    #F5B74C;   /* Warm yellow-amber — dawn */
  --color-window-afternoon:  #6BA5F5;   /* Neutral blue — daylight */
  --color-window-evening:    #F58C4C;   /* Warm orange — sunset */
  --color-window-night:      #8B7CF6;   /* Deep purple/indigo — night */

  /* ─── Behavior category colors ─── (used in charts, badges, legends) */
  --color-category-productive:   #4ADE80;   /* Green */
  --color-category-exploratory:  #60A5FA;   /* Blue */
  --color-category-escapist:     #F472B6;   /* Rose-pink (NOT red — see §1.3) */

  /* ─── Category muted variants (backgrounds, subtle fills) ─── */
  --color-category-productive-bg:  #4ADE801F;
  --color-category-exploratory-bg: #60A5FA1F;
  --color-category-escapist-bg:    #F472B61F;

  /* ─── Semantic feedback ─── */
  --color-success:           #4ADE80;   /* Same green as Productive; success context */
  --color-success-bg:        #4ADE801F;
  --color-warning:           #F5B74C;   /* Same amber as Morning; quota warning etc. */
  --color-warning-bg:        #F5B74C1F;
  --color-danger:            #F87171;   /* Red — destructive actions only (delete data) */
  --color-danger-bg:         #F871711F;
  --color-info:              #60A5FA;   /* Same blue as Exploratory */
  --color-info-bg:           #60A5FA1F;

  /* ─── LinkedIn-mode accent ─── */
  --color-linkedin-blue:     #0A66C2;   /* Deliberately literal LinkedIn brand blue */
  --color-linkedin-bg:       #0A66C21F;

  /* ─── Overlay / scrim ─── */
  --color-scrim:             #0A0B10CC;  /* 80% opacity over base — modal backdrop */

  /* ─── Heatmap intensity scale (single-hue, used for uncategorized/mixed cells) ─── */
  --color-heat-0:            #11131B;
  --color-heat-1:            #1F2534;
  --color-heat-2:            #2E3852;
  --color-heat-3:            #3D4B72;
  --color-heat-4:            #4C6094;
  --color-heat-5:            #5B75B6;
}
```

### 2.2 Justification of Every Color Choice

| Color | Choice | Why |
|---|---|---|
| `--color-bg-base` `#0A0B10` | Almost-black with a slight cool undertone | True black feels OLED-showroom. This is a "dim room" black — quieter, more comfortable for long reading. The subtle blue-purple undertone reinforces "night." |
| `--color-bg-elevated` `#11131B` | One subtle step brighter than base | Cards float on hairline borders + this slight elevation, not on drop shadows. Reinforces "clean instrument." |
| `--color-text-primary` `#ECEEF2` | Warm off-white, not pure `#FFFFFF` | Pure white is fatiguing on dark backgrounds. `#ECEEF2` reads as "confident text" without vibrating. |
| `--color-accent` `#5EEAD4` (electric mint) | Sparingly used, single accent | (a) Mint reads as "instrument reading" — think aviation and lab UIs — rather than "brand color." (b) It's high-contrast on dark without being aggressive like cyan. (c) It's cool enough to sit alongside the category colors without competing. (d) It's saved for the small number of primary CTAs, so it lands each time. |
| `--color-window-morning` `#F5B74C` (amber) | Warm morning light | Amber for dawn is unambiguous and reads at small sizes. |
| `--color-window-afternoon` `#6BA5F5` (neutral blue) | Overcast daylight | The daytime windows are "neutral" — this blue is calm and unloaded. |
| `--color-window-evening` `#F58C4C` (warm orange) | Sunset | Orange for sunset is a design cliché because it works. The evening window pairs with morning amber for a "bookend the daylight" symbolism. |
| `--color-window-night` `#8B7CF6` (deep indigo-purple) | Night sky | Purple/indigo for night is unambiguous, contrasts against the other three windows, and connects to the extension's identity (dark, nocturnal). |
| `--color-category-productive` `#4ADE80` (green) | Growth, work, output | Green for productive is expected. We chose a specific green (`#4ADE80`) that is bright enough on dark to read at small sizes in bar charts without feeling cartoonish. |
| `--color-category-exploratory` `#60A5FA` (blue) | Curiosity, learning, expansion | Blue for exploration/learning is a broadly-understood cultural signal. Chose a mid-saturation blue rather than a pure cobalt to keep the palette calm. |
| `--color-category-escapist` `#F472B6` (rose-pink, **not red**) | Deliberately not "bad" | Red would frame Escapist as a moral failure — the opposite of the product's tone. Rose-pink reads as *warm, distracting, socially-loaded* — which is what Escapist actually is (social media, entertainment, connection). It's the color of a phone screen at 2 a.m. It's not judgmental; it just is. |
| `--color-danger` `#F87171` (soft red) | Destructive actions only | Red is reserved for one thing only: the Delete Data button. Because red appears nowhere else in the UI, it lands with maximum meaning when it does. |
| `--color-linkedin-blue` `#0A66C2` | Literal LinkedIn brand blue | The LinkedIn view is deliberately, cheekily, literally LinkedIn-blue accented. This is a small joke that lands because it's the ONLY place in the UI where this blue appears. |

### 2.3 Color Usage Rules (strict)

| Token | When to use | When NOT to use |
|---|---|---|
| `--color-bg-base` | The page background. `<body>` only. | Never on cards. |
| `--color-bg-elevated` | Default card, panel, popup surface. | Not for hover states — use `bg-overlay`. |
| `--color-bg-sunken` | Insets: code blocks, domain-list row backgrounds, JSON preview | Not for cards. |
| `--color-accent` | Primary CTA button (`variant="primary"`). Active tab underline. Toggle-ON background. Hover state on interactive icon. **One or zero per screen.** | Never as body text. Never as a large decorative fill. Never as a category color. |
| `--color-accent-muted` | Selected list row background, active filter chip background | Not for primary CTAs. |
| `--color-window-*` | Time-window pill in popup. Heatmap axis label backgrounds. Time-window legend. | Never on category badges. Never as chart data color. |
| `--color-category-*` | Category badges. Chart data colors. Legend. Column headers in Honest view. | Never as UI chrome color (buttons, borders). |
| `--color-category-*-bg` | Muted background on badges, subtle fills on hover of a domain row of that category | Not for large areas. |
| `--color-danger` | Delete button variant. Error toast accent stripe. Error-state icons. | Nowhere else. |
| `--color-warning` | Quota warning banner. "Tracking is paused" state indicator. | Not for validation errors (use `--color-danger`). |
| `--color-success` | Success toast accent stripe. "All data deleted" confirmation. Productive badge when doubled as success. | Not for CTAs (use accent). |
| `--color-linkedin-blue` | LinkedIn view accent only. `<LinkedInAchievementList/>` bullet color. LinkedIn toggle-ON background. | Absolutely nowhere else. |
| `--color-heat-N` scale | Fallback heatmap color when a cell has mixed categories with no dominant category. Also used by the Vercel-mode demo when no imported data provides categorical dominance. | Not for the primary categorized heatmap render. |
| `--color-scrim` | Modal backdrops only. | Not for tooltips. |

### 2.4 Category ↔ Heatmap Coloring Algorithm

Because the heatmap is the primary visualization and cells often contain mixed categories, the color assignment is worth calling out here (and referenced by TRD §6.1 and Data Doc §3):

For each `HeatmapCell`:
- If `visitCount === 0`: cell fill `--color-heat-0` (near-invisible; conveys "nothing here").
- Compute `dominantCategoryRatio = maxCategoryDuration / totalDurationMs`.
- If `dominantCategoryRatio >= 0.60`: cell fill = the category color (e.g., `--color-category-escapist`), with **opacity scaled by intensity** (see §5.6.4 heatmap spec).
- If `dominantCategoryRatio < 0.60`: cell fill = the `--color-heat-N` scale (0..5) based on total duration only — mixed cells lose their category identity and appear as a neutral heat gradient. This is intentional: it visually signals "this hour was mixed."

### 2.5 Tailwind Theme Mapping

```ts
// apps/web-dashboard/tailwind.config.ts  (same shape in apps/extension/tailwind.config.ts)
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          base: 'var(--color-bg-base)',
          elevated: 'var(--color-bg-elevated)',
          overlay: 'var(--color-bg-overlay)',
          sunken: 'var(--color-bg-sunken)',
        },
        surface: {
          DEFAULT: 'var(--color-surface)',
          hover: 'var(--color-surface-hover)',
          pressed: 'var(--color-surface-pressed)',
        },
        border: {
          subtle: 'var(--color-border-subtle)',
          DEFAULT: 'var(--color-border-default)',
          strong: 'var(--color-border-strong)',
        },
        text: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          tertiary: 'var(--color-text-tertiary)',
          disabled: 'var(--color-text-disabled)',
          inverse: 'var(--color-text-inverse)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          hover: 'var(--color-accent-hover)',
          pressed: 'var(--color-accent-pressed)',
          muted: 'var(--color-accent-muted)',
          glow: 'var(--color-accent-glow)',
        },
        window: {
          morning: 'var(--color-window-morning)',
          afternoon: 'var(--color-window-afternoon)',
          evening: 'var(--color-window-evening)',
          night: 'var(--color-window-night)',
        },
        category: {
          productive: 'var(--color-category-productive)',
          exploratory: 'var(--color-category-exploratory)',
          escapist: 'var(--color-category-escapist)',
          'productive-bg': 'var(--color-category-productive-bg)',
          'exploratory-bg': 'var(--color-category-exploratory-bg)',
          'escapist-bg': 'var(--color-category-escapist-bg)',
        },
        success: 'var(--color-success)',
        'success-bg': 'var(--color-success-bg)',
        warning: 'var(--color-warning)',
        'warning-bg': 'var(--color-warning-bg)',
        danger: 'var(--color-danger)',
        'danger-bg': 'var(--color-danger-bg)',
        info: 'var(--color-info)',
        'info-bg': 'var(--color-info-bg)',
        linkedin: 'var(--color-linkedin-blue)',
        'linkedin-bg': 'var(--color-linkedin-bg)',
        scrim: 'var(--color-scrim)',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        xs: '4px',
        sm: '6px',
        md: '8px',
        lg: '12px',
        full: '9999px',
      },
      maxWidth: {
        container: '1440px',
        content: '960px',
      },
      boxShadow: {
        'card-hover': '0 0 0 1px var(--color-border-strong)',
        'modal': '0 24px 64px rgba(0, 0, 0, 0.6), 0 0 0 1px var(--color-border-default)',
        'popup': '0 8px 32px rgba(0, 0, 0, 0.4)',
        'toast': '0 12px 32px rgba(0, 0, 0, 0.5)',
      },
    },
  },
  plugins: [],
} satisfies Config;
```

---

## 3. Typography System

### 3.1 Font Families

| Role | Family | Loading | Used for |
|---|---|---|---|
| Sans | **Inter Variable** | npm `@fontsource-variable/inter` (self-hosted; no CDN) | All UI text, headings, body copy |
| Monospace | **JetBrains Mono Variable** | npm `@fontsource-variable/jetbrains-mono` (self-hosted) | Domain names, timestamps, durations, numeric readouts, code |

Both fonts are self-hosted in the extension bundle and the Vercel dashboard bundle. **No CDN font requests** (CSP compliance + zero-network-during-page-load).

### 3.2 Type Scale

Sans-serif scale. Monospace uses the same sizes but with different tracking. All values in px / rem.

| Token | px / rem | Line height | Weight | Tracking | Use |
|---|---|---|---|---|---|
| `text-xs` | 11 / 0.6875 | 14 (1.27) | 500 | +0.03em | Mono labels (`DOMAIN`, `WINDOW`), captions in dense charts |
| `text-sm` | 13 / 0.8125 | 18 (1.38) | 400 / 500 | 0 | Secondary body, meta lines, badge text, popup body |
| `text-base` | 15 / 0.9375 | 22 (1.47) | 400 | 0 | Default body copy |
| `text-lg` | 17 / 1.0625 | 24 (1.41) | 500 | -0.005em | Card titles, subheadings |
| `text-xl` | 20 / 1.25 | 28 (1.4) | 600 | -0.01em | Section headings |
| `text-2xl` | 26 / 1.625 | 32 (1.23) | 600 | -0.015em | Route-level headings, weekly report title |
| `text-3xl` | 34 / 2.125 | 40 (1.18) | 700 | -0.02em | Marquee stat ("58h 12m tracked this week") |
| `text-4xl` | 44 / 2.75 | 48 (1.09) | 700 | -0.025em | Dashboard hero when in Honest/LinkedIn (e.g., "Wren's Honest Week") |
| `text-popup-hero` | 22 / 1.375 | 26 (1.18) | 600 | -0.01em | Popup's primary stat |

### 3.3 Type Roles

| Role | Token | Family | Color |
|---|---|---|---|
| Dashboard route heading | `text-2xl` | sans 600 | `text-primary` |
| Section heading | `text-xl` | sans 600 | `text-primary` |
| Subsection heading | `text-lg` | sans 500 | `text-primary` |
| Card title | `text-lg` | sans 500 | `text-primary` |
| Card meta line | `text-xs` uppercase tracked +0.08em | mono 600 | `text-secondary` |
| Marquee stat number | `text-3xl` or `text-4xl` | sans 700 | `text-primary` |
| Marquee stat unit ("hours tracked") | `text-sm` | sans 500 | `text-secondary` |
| Body copy | `text-base` | sans 400 | `text-primary` |
| Body copy (secondary) | `text-sm` | sans 400 | `text-secondary` |
| Domain name (in list, badge, tooltip) | `text-sm` | mono 500 | `text-primary` |
| Duration ("2h 14m") | `text-sm` | mono 500 | `text-secondary` |
| Timestamp / date | `text-xs` | mono 500 | `text-tertiary` |
| Category badge label | `text-xs` uppercase tracked +0.04em | sans 600 | category color |
| Button label (md) | `text-sm` | sans 600 | varies by variant |
| Button label (lg) | `text-base` | sans 600 | varies by variant |
| Input text | `text-sm` | sans 400 | `text-primary` |
| Input placeholder | `text-sm` | sans 400 | `text-tertiary` |
| Toast text | `text-sm` | sans 500 | `text-primary` |
| Caption / hint | `text-xs` | sans 400 | `text-tertiary` |
| Heatmap axis label | `text-xs` | mono 500 | `text-tertiary` |
| Heatmap tooltip domain line | `text-sm` | mono 500 | `text-primary` |
| Heatmap tooltip duration | `text-xs` | mono 400 | `text-secondary` |
| LinkedIn achievement bullet | `text-base` | sans 500 | `text-primary` |
| LinkedIn title ("Wren's Productive Week") | `text-3xl` | sans 600 (with subtle LinkedIn-blue underline hairline) | `text-primary` |
| Empty state title | `text-lg` | sans 500 | `text-primary` |
| Empty state body | `text-sm` | sans 400 | `text-secondary` |

The deliberate use of **monospace for all domains, timestamps, and durations** is the visual signal that this is a *ledger*. Ledger entries look like ledger entries. Sans-serif carries the narrative around them.

---

## 4. Spacing, Layout, Breakpoints

### 4.1 Spacing Scale

Only these values are permitted: `0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32`. All in Tailwind's default 4 px base scale.

| Use | Token |
|---|---|
| Icon-to-text gap | `2` (8 px) |
| Vertical rhythm inside a card | `3` (12 px) |
| Card padding (sm — popup cards) | `3` (12 px) |
| Card padding (md — dashboard default) | `5` (20 px) |
| Card padding (lg — hero card) | `8` (32 px) |
| Gap between cards (dashboard) | `4` (16 px) |
| Section vertical padding | `10` (40 px) |
| Page top padding (dashboard) | `12` (48 px) |
| Popup outer padding | `4` (16 px) |

### 4.2 Grid & Container

**Dashboard:**
- Max page width: `1440 px` (`max-w-container`).
- Reading max width: `960 px` (`max-w-content`) for text-heavy sections (settings, privacy page).
- Page horizontal gutter: `16 px` (mobile — dashboard is desktop-first but responsive), `24 px` (sm+), `32 px` (lg+), `48 px` (xl+).
- Vertical rhythm between major sections: `40 px`.

**Popup:**
- Fixed 400 × 560 px.
- No horizontal scrolling.
- Vertical scrolling permitted within `<QuickStats/>` if content overflows.

### 4.3 Breakpoints (dashboard)

The extension popup is fixed-size and non-responsive (per TRD §3.5). The dashboard is responsive across:

| Name | Min width | Prefix | Notes |
|---|---|---|---|
| (xs) | 375 px | — | Minimum. Dashboard usable but not optimal at this size. |
| `sm` | 640 px | `sm:` | Tablet portrait. Shadow Schedule stacks vertically instead of side-by-side. |
| `md` | 768 px | `md:` | Tablet landscape. Shadow Schedule side-by-side. |
| `lg` | 1024 px | `lg:` | Desktop default. All cards visible. Sidebar navigation appears (in place of top-bar nav overflow). |
| `xl` | 1280 px | `xl:` | Comfortable desktop. Weekly Report cards go from 2-col to 4-col grid. |
| `2xl` | 1536 px | `2xl:` | Wide desktop. Additional whitespace; no additional layout changes. |

### 4.4 Z-Index Scale

| Layer | Value |
|---|---|
| Default content | 0 |
| Sticky elements (TopBar) | 30 |
| Persistent banners (VercelDemoBanner, QuotaWarningBanner) | 40 |
| Dropdown menus | 60 |
| Toast portal | 70 |
| Tooltip | 80 |
| Modal scrim | 90 |
| Modal content | 91 |

---

## 5. Component Design Specs

Every component in App Flow Doc §4 has a spec here. Implementation lives at TRD §2.1 file paths.

### 5.1 Extension Popup — Full Design Spec

Popup outer dimensions: **400 × 560 px** (fixed). Root element: `<div className="w-[400px] h-[560px] bg-bg-elevated text-text-primary flex flex-col overflow-hidden">`.

#### 5.1.1 `PopupHeader` (56 px)

Layout:

```
┌───────────────────────────────────────────────┐
│  🌙 NightOwl                       ● Tracking │  ← 56 px tall
├───────────────────────────────────────────────┤
```

- Left: 24 × 24 logo mark (custom SVG — see §11) + wordmark "NightOwl" in `text-lg` sans 600.
- Right: **tracking status indicator**:
  - ON: 8 px filled dot in `--color-accent`, plus tiny label "Tracking" in `text-xs` mono uppercase `text-secondary`.
  - OFF: 8 px filled dot in `--color-text-tertiary`, label "Paused" in `text-xs` mono uppercase `text-tertiary`.
- Padding: `16 px` horizontal, `16 px` vertical.
- Border-bottom: 1 px `--color-border-subtle`.

#### 5.1.2 `QuotaWarningBanner` (conditional, 44 px)

Rendered only when `usageFraction > 0.80`.

- Bg: `--color-warning-bg`.
- Border-bottom: 1 px `--color-warning` at 40% opacity.
- Padding: `12 px` horizontal, `10 px` vertical.
- Layout: 16 px `alert-triangle` lucide icon in `--color-warning` + text `text-xs` `text-primary` "Storage nearly full — [Export]" (Export is a mono uppercase link).

#### 5.1.3 `WeekSelector` (40 px)

- Three-way pill selector: "Today" / "This week" / "Last week".
- Container: `bg-surface` border-radius `md`, padding `2 px`, height `32 px`.
- Each pill: `flex-1`, height `28 px`, `text-xs` mono uppercase tracked +0.04em.
- Selected: bg `bg-elevated`, text `text-primary`, subtle 2 px top border in `--color-accent`.
- Unselected: bg transparent, text `text-secondary`, hover text `text-primary`.

#### 5.1.4 `QuickStats` (320 px)

Layout inside:

```
┌───────────────────────────────────────────────┐
│                                               │
│    CURRENTLY IN                               │  ← eyebrow, text-xs mono uppercase
│  ● EVENING                                    │  ← time-window pill (colored dot + label)
│                                               │
│  ─────────────────────────────────────────    │  ← 1 px border-subtle divider
│                                               │
│  47 visits  ·  3h 24m tracked                 │  ← text-sm mono text-secondary
│                                               │
│  PRODUCTIVE   ██████░░░░░░░░░  38%           │  ← CategorySplitBars (§5.1.5)
│  EXPLORATORY  ███░░░░░░░░░░░░  19%           │
│  ESCAPIST     ████████░░░░░░░  43%           │
│                                               │
│  ─────────────────────────────────────────    │
│                                               │
│  TOP DOMAINS                                  │  ← eyebrow
│  1. youtube.com          1h 22m  ● Escapist   │  ← TopDomainRow
│  2. github.com           58m     ● Productive │
│  3. stackoverflow.com    31m     ● Productive │
│                                               │
└───────────────────────────────────────────────┘
```

- Vertical scroll if content overflows (with subtle scrollbar `--color-border-default`).
- Padding: `16 px`.
- Eyebrow labels: `text-xs` mono uppercase tracked +0.08em, `text-secondary`.
- Section dividers: 1 px `--color-border-subtle`, `my-4`.

#### 5.1.5 `CategorySplitBars`

Three horizontal bars, one per category:

- Label column (fixed 84 px wide): `text-xs` mono uppercase tracked +0.04em, colored per category.
- Bar column (flex-1): height 6 px, bg `--color-surface`, border-radius `full`. Fill in category color, width = percentage.
- Value column (fixed 44 px wide, right-aligned): `text-xs` mono 500 `text-secondary`, showing `%`.
- Gap between rows: `10 px` vertical.
- Bars animate on mount: `transition: width 400ms ease-out`.

#### 5.1.6 `CurrentTimeWindowPill`

- Height 24 px, padding `0 10px`, border-radius `full`.
- Layout: 8 px filled dot in `--color-window-{lower}` + label text `text-sm` sans 600 uppercase `text-primary`.
- Background: `--color-window-{lower}` at 12% opacity.
- Border: 1 px `--color-window-{lower}` at 30% opacity.
- Four possible values: MORNING (amber), AFTERNOON (blue), EVENING (orange), NIGHT (purple).

#### 5.1.7 `TopDomainRow`

- Height 32 px, flex row, `align-items: center`, `gap-3`.
- Left: 16 px width rank number `text-xs` mono `text-tertiary` (`1.`, `2.`, `3.`).
- Middle-left: domain name `text-sm` mono 500 `text-primary`, `truncate` with fade-out.
- Middle-right: duration `text-xs` mono 500 `text-secondary`.
- Right (fixed 90 px): category dot (8 px) + label `text-xs` uppercase `text-secondary`.
- Hover: `bg-surface` background across the row.

#### 5.1.8 `TrackingToggle` (60 px)

- Row layout: label left, toggle right, padding `12 px 16 px`, border-top 1 px `--color-border-subtle`.
- Label group:
  - Primary: "Tracking is ON" or "Tracking is paused" — `text-sm` sans 500 `text-primary`.
  - Secondary: helper text — `text-xs` `text-tertiary`. When ON: "NightOwl is watching quietly." When OFF: "Nothing is being recorded."
- Toggle: 44 × 24 px switch. Track bg: `--color-surface` (off) / `--color-accent` (on). Knob 20 × 20 px in `--color-text-primary`, animated `translate-x 220ms ease-out`.

#### 5.1.9 `PopupFooter` (40 px)

- Border-top: 1 px `--color-border-subtle`.
- Layout: `<Button variant="primary" size="sm">Open Dashboard</Button>` (flex-1) + `<IconButton icon="settings" variant="ghost" size="sm"/>` at right.
- Padding: `8 px 16 px`.

#### 5.1.10 `PopupSettingsMenu` (dropdown from gear)

- Anchored above the gear icon (opens upward because the gear is at the bottom of the popup).
- Bg: `bg-overlay`, border 1 px `--color-border-default`, border-radius `md`, shadow `popup`.
- Width: 220 px.
- Items: each 36 px tall, `text-sm` sans 500 `text-primary`, hover bg `--color-surface`.
- Items in order:
  1. `Icon layout` + "Open dashboard" → sends `MSG_OPEN_DASHBOARD`.
  2. `Icon download` + "Export data" → sends `MSG_EXPORT_ALL_DATA`.
  3. Divider 1 px `--color-border-subtle`.
  4. `Icon trash-2` + "Delete all data" in `--color-danger` → opens `PopupDeleteConfirm`.
  5. Divider.
  6. `Icon info` + "About NightOwl" → opens repo README in new tab.

#### 5.1.11 `PopupDeleteConfirm`

An inline overlay covering the full popup body (not a real modal — popups can't host modals well).

- Full-popup overlay `absolute inset-0` above the normal layout.
- Background: `--color-bg-elevated` (opaque).
- Padding: `24 px 20 px`, `flex flex-col justify-between`, `h-full`.
- Content:
  - Header: back-arrow icon-button (16 px) top-left + "Delete all data" title `text-lg` sans 600 `text-primary`.
  - Body: `text-sm` `text-secondary`, listing counts ("You have X visits, Y overrides, ...").
  - Confirmation input: `<Input label="Type DELETE to confirm"/>`, mono, uppercase auto-transform.
  - Buttons row at bottom: `<Button variant="ghost" size="md">Cancel</Button>` + `<Button variant="danger" size="md" disabled={input !== 'DELETE'}>Delete permanently</Button>`.

#### 5.1.12 Full Popup State Renders

| State | Layout |
|---|---|
| **Loading (first paint)** | Header + WeekSelector skeleton + QuickStats skeleton (3 shimmer bars, 3 shimmer rows) + Toggle in optimistic ON + Footer |
| **Loaded, tracking ON, has data** | Full layout as diagrammed §5.1.4 |
| **Loaded, tracking OFF** | Header shows Paused indicator; QuickStats shows historical data with a subtle inline note above CategorySplitBars: "Tracking is paused — showing data from before pause." in `text-xs` `text-tertiary` |
| **Loaded, no data yet** | QuickStats replaced by `<EmptyState/>`: 32 px crescent-moon icon in `text-tertiary`, title `text-lg` `text-primary` "No data yet", body `text-sm` `text-secondary` "NightOwl is watching quietly. Come back after some browsing." |
| **Quota warning** | Same as loaded, with `QuotaWarningBanner` inserted below header |
| **Settings menu open** | Loaded layout + dropdown from gear |
| **Delete confirmation** | `PopupDeleteConfirm` covers entire body |

---

### 5.2 Dashboard — Design Spec

#### 5.2.1 `AppShell`

- `min-h-screen`, `bg-bg-base`, `flex flex-col`.
- Grid: TopBar (sticky) → optional banners → `<main>` → Footer.
- Main: `max-w-container mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-12`.

#### 5.2.2 `TopBar`

- Height: 64 px.
- `sticky top-0 z-30`.
- Bg: `bg-bg-base/90 backdrop-blur-md`.
- Border-bottom: 1 px `--color-border-subtle`.
- Layout: flex row `items-center`, `justify-between`, `gap-6`.
- Left group: `TopBarLogo` (28 px mark + wordmark "NightOwl" in `text-lg` sans 600).
- Middle: `NavLinks` — three inline links: "Overview" (→ `/`), "Domains" (→ `/domains`), "Settings" (→ `/settings`). Each: `text-sm` sans 500 `text-secondary`, active-route `text-primary` with 2 px accent-color underline at the bottom of the TopBar.
- Right: `WeekPicker` (only on `/` and `/week/*` routes).

#### 5.2.3 `VercelDemoBanner` (conditional)

Rendered only when `HOSTING_MODE === 'vercel'`. Sticky below TopBar.

- Height: 48 px.
- Bg: `--color-info-bg`.
- Border-bottom: 1 px `--color-info` at 30% opacity.
- Content (centered): `text-sm` sans 500 `text-primary`: "**Demo mode** — install the NightOwl extension to track your real browsing." + subtle CTA link "Install for Firefox →" in `--color-accent`.
- 16 px `info` lucide icon at left.

#### 5.2.4 `WeekPicker`

- Trigger: button-styled dropdown, height 36 px, padding `0 12px`, `bg-surface`, border 1 px `border-default`, border-radius `md`.
- Label: `text-sm` mono 500 "Jun 15 – Jun 21" + 16 px chevron-down.
- Hover: bg `surface-hover`.
- Dropdown (opens below): `bg-overlay`, border 1 px `border-default`, border-radius `md`, shadow `popup`, max-height 320 px, scroll.
- Items: 40 px tall, `text-sm` mono `text-primary`, hover `surface`. Current week has an accent-color dot at left.
- Items include: "This week", "Last week", divider, then last 10 weeks by ISO date range.

#### 5.2.5 `ShadowScheduleRoute` — Full Layout

The marquee route. Layout on `lg+`:

```
┌──────────────────────────────────────────────────────────────────────────┐
│ TopBar                                                                    │
├──────────────────────────────────────────────────────────────────────────┤
│ [VercelDemoBanner if vercel-mode]                                         │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  YOUR WEEK — Jun 15 to Jun 21, 2026                                      │  ← ShadowScheduleHeader (text-2xl)
│  58 hours 12 minutes tracked · 3,247 visits                              │  ← subheading text-sm secondary
│                                                                          │
│  ┌─────────────────────────────────┬──────────────────────────────────┐  │
│  │  YOUR DAY SELF                   │  YOUR NIGHT SELF                 │  │
│  │  Morning + Afternoon             │  Evening + Night                 │  │
│  │                                  │                                  │  │
│  │  [D3 Heatmap — HeatmapDay]      │  [D3 Heatmap — HeatmapNight]     │  │
│  │  7 days × 12 hours (6–17)        │  7 days × 12 hours (18–5)        │  │
│  │                                  │                                  │  │
│  │  Legend below the pair           │                                  │  │
│  └─────────────────────────────────┴──────────────────────────────────┘  │
│                                                                          │
│  [HeatmapLegend spanning full width]                                     │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │  HONEST vs. LINKEDIN                        [ Honest | LinkedIn ]  │  │  ← Section header + HonestLinkedInToggle
│  │                                                                     │  │
│  │  [HonestView or LinkedInView renders here — Framer-Motion crossfade]│  │
│  │                                                                     │  │
│  └────────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│  ─── This Week's Report ───                                              │
│                                                                          │
│  ┌──────────┬──────────┬──────────┬──────────┐                          │
│  │Category  │Top Domains│Time Windows│Day/Night│  ← WeeklyReport cards
│  │Split     │          │          │Split     │      (4-col on xl+)
│  │Card      │Card      │Card      │Card      │
│  └──────────┴──────────┴──────────┴──────────┘                          │
│                                                                          │
├──────────────────────────────────────────────────────────────────────────┤
│ Footer                                                                    │
└──────────────────────────────────────────────────────────────────────────┘
```

`ShadowScheduleHeader`:
- Heading: `text-2xl` sans 600 `text-primary` — "YOUR WEEK — Jun 15 to Jun 21, 2026" (dates in mono).
- Subheading: `text-sm` sans 400 `text-secondary` — "58 hours 12 minutes tracked · 3,247 visits" (numbers in mono).

`ShadowSchedule`:
- Container: `Card` (padding `8` on lg+), border-radius `lg`.
- Layout on `md+`: `flex flex-row gap-8`.
- Layout on `<md`: `flex flex-col gap-6` (Night Self below Day Self).
- Each heatmap wrapped in a titled column:
  - Column title: `text-lg` sans 600 `text-primary` ("YOUR DAY SELF" or "YOUR NIGHT SELF").
  - Column subtitle: `text-xs` mono uppercase tracked +0.08em `text-tertiary` ("Morning + Afternoon" or "Evening + Night").
  - Heatmap SVG below.

#### 5.2.6 `WeeklyReport` Layout

- Section heading: "This week's report" — `text-xl` sans 600 `text-primary`, `mt-10`.
- Grid: `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4`.
- Each card is a `<Card/>`, padding `5`, min-height 180 px.

**`CategorySplitCard`:**
- Card title: `text-xs` mono uppercase tracked +0.08em `text-secondary` "CATEGORY SPLIT".
- Center marquee stat: `text-3xl` sans 700 `text-primary` = total time e.g. "58h 12m".
- Three horizontal bars underneath (same treatment as popup's `CategorySplitBars`).

**`TopDomainsCard`:**
- Card title: `text-xs` mono uppercase "TOP DOMAINS".
- List of top 5: rank + domain (mono) + duration + category dot. Rows 28 px tall.
- Bottom link: "View all →" in `--color-accent` `text-xs` mono uppercase.

**`TimeWindowCard`:**
- Card title: "TIME WINDOWS".
- 4 horizontal bars, one per window (Morning/Afternoon/Evening/Night). Each bar in the window's color, showing total duration. Bar labels in mono `text-xs`.

**`DaySelfNightSelfCard`:**
- Card title: "DAY vs NIGHT".
- Center: massive stat like `62% / 38%` (`text-3xl` sans 700; "62%" in `--color-window-afternoon`, slash in `text-tertiary`, "38%" in `--color-window-night`).
- Below: `text-sm` `text-secondary` "You are 62% Day Self · 38% Night Self this week".

### 5.3 Shadow Schedule Heatmap — Definitive Design Spec

The signature visualization. Custom SVG rendered by `HeatmapDay` and `HeatmapNight`. D3 handles scales/axes; React handles cell rendering.

#### 5.3.1 SVG Dimensions

- Viewbox: `0 0 480 360`.
- Responsive: SVG scales via `preserveAspectRatio="xMinYMin meet"`.
- Two SVGs render side-by-side inside `<ShadowSchedule/>` on `md+`.

#### 5.3.2 Layout Structure

```
┌────────────────────────────────────────────────┐
│ YOUR DAY SELF                                  │  ← column title (outside SVG)
│ Morning + Afternoon                            │
├────────────────────────────────────────────────┤
│      MON TUE WED THU FRI SAT SUN               │  ← x-axis, y=24
│  6AM  ┌───┬───┬───┬───┬───┬───┬───┐            │
│       │   │   │   │   │   │   │   │            │
│  9AM  ├───┼───┼───┼───┼───┼───┼───┤            │
│       │   │   │   │   │   │   │   │            │
│ 12PM  ├───┼───┼───┼───┼───┼───┼───┤            │
│       │   │   │   │   │   │   │   │            │
│  3PM  ├───┼───┼───┼───┼───┼───┼───┤            │
│       │   │   │   │   │   │   │   │            │
│  5PM  └───┴───┴───┴───┴───┴───┴───┘            │
│                                                │
└────────────────────────────────────────────────┘
```

- **X-axis:** 7 columns = days of week, ISO ordering (Mon–Sun). Column width = 56 px. Label at top of each column, `text-xs` mono uppercase tracked +0.08em `text-tertiary`.
- **Y-axis:** 12 rows = hours 6 through 17 (Day Self) or 18 through 5 (Night Self). Row height = 22 px. Label at every 3rd hour (6AM, 9AM, 12PM, 3PM in Day Self; 6PM, 9PM, 12AM, 3AM in Night Self) on the left, `text-xs` mono `text-tertiary`.
- **Grid area:** starts at x=48, y=40. Total grid: 7 × 56 = 392 wide, 12 × 22 = 264 tall.
- Gap between cells: 2 px (achieved by drawing cells at width/height minus 2).

#### 5.3.3 Cell Rendering (`HeatmapCell`)

Each cell is an `<rect>` inside the heatmap SVG. Attributes:

- `x`, `y` per D3 scaleBand.
- `width = 54`, `height = 20` (accounting for 2 px gap).
- `rx = 2` (subtle rounded corners).
- `fill`:
  - If `visitCount === 0`: `var(--color-heat-0)`, opacity 1 (visually near-invisible against `bg-elevated`).
  - If `dominantCategoryRatio >= 0.60`: `var(--color-category-{lower(dominantCategory)})`, opacity mapped from `totalDurationMs` via `d3.scaleLinear([0, weekMax], [0.25, 1.0])`.
  - Else: `var(--color-heat-N)` where N is 1..5 based on duration bucket.
- `stroke` on hover: `--color-text-primary`, `stroke-width: 1.5`.
- `cursor: pointer` on cells with `visitCount > 0`.

#### 5.3.4 `HeatmapTooltip`

Rendered as a React portal above the SVG on cell hover.

- Bg: `--color-bg-overlay`.
- Border: 1 px `--color-border-default`.
- Border-radius: `md`.
- Padding: `12 px 14 px`.
- Shadow: `popup`.
- Max-width: 260 px.
- Positioned: 8 px offset from the cell, flipping side to stay in-viewport.

Content:

```
┌────────────────────────────────┐
│ MON · 11 PM                    │  ← text-xs mono uppercase text-secondary
│ 47 minutes                     │  ← text-sm mono 500 text-primary
│ ─────────────────────────────  │
│ ● youtube.com          32m     │  ← text-sm mono; category dot 8px
│ ● reddit.com           11m     │
│ ● wikipedia.org         4m     │
│                                │
│ ▓▓▓▓▓░░░░  91% Escapist        │  ← mini category-split bar + label
└────────────────────────────────┘
```

#### 5.3.5 `HeatmapLegend`

- Positioned below both heatmaps, centered.
- Two rows:
  - Row 1 (categories): three chips: `● Productive` `● Exploratory` `● Escapist` — each chip: 8 px filled dot in category color + label `text-xs` uppercase sans 600 in category color. Gap `24 px`.
  - Row 2 (intensity): "Less" → mini gradient bar (24 px wide, 8 px tall, gradient from `--color-heat-1` to `--color-heat-5`) → "More". Both labels `text-xs` mono `text-tertiary`.

#### 5.3.6 Animation

- Chart draw-in on mount: cells fade in with `opacity 0 → 1` over 500 ms, staggered by column (56 ms delay per column, so the whole draw-in feels like a wipe from Monday to Sunday). Framer Motion.
- On dimension/week change: `opacity 1 → 0 → 1` crossfade over 300 ms.
- Reduced motion (`prefers-reduced-motion: reduce`): all animations replaced with instant appearance.

#### 5.3.7 Mobile Reflow

On `<md` (< 768 px):
- `<ShadowSchedule/>` renders `flex-col` (Day Self on top, Night Self below).
- Each SVG width shrinks to container width (viewbox unchanged; scales proportionally).
- Tooltip repositions above the cell (since side-of-cell doesn't fit).

---

### 5.4 Honest vs. LinkedIn — Definitive Design Spec

The signature moment. Section positioned prominently below the Shadow Schedule.

#### 5.4.1 Section Layout

```
┌────────────────────────────────────────────────────────────────────┐
│  HONEST vs. LINKEDIN                        [ Honest │ LinkedIn ]  │  ← Toggle at right
│  The version of you nobody sees vs. the one on your feed           │  ← Subheading
│                                                                    │
│  ────────────────────────────────────────────────────────────────  │
│                                                                    │
│  [HonestView or LinkedInView renders here]                        │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

- Container: `Card` (padding `8`), min-height 400 px to prevent jarring resize between views.
- Section heading: `text-2xl` sans 600 `text-primary` "HONEST vs. LINKEDIN".
- Subheading: `text-sm` `text-secondary` "The version of you nobody sees vs. the one on your feed."
- Divider below heading: 1 px `--color-border-subtle`, `my-4`.

#### 5.4.2 `HonestLinkedInToggle`

The toggle is designed to feel *deliberate* — not a checkbox, not a filter chip.

- Container: `bg-surface`, border 1 px `border-default`, border-radius `md`, padding `2 px`, height `36 px`.
- Two segments: "Honest" and "LinkedIn". Each: `flex-1`, height `32 px`, padding `0 16px`.
- **Honest selected**: bg `bg-elevated`, text `text-primary`, 1 px top border in `--color-accent`. Label: `text-sm` sans 600 with 8 px lucide `eye` icon.
- **LinkedIn selected**: bg `bg-elevated`, text `text-primary`, 1 px top border in `--color-linkedin-blue`. Label: `text-sm` sans 600 with 8 px lucide `linkedin` icon.
- Unselected side: text `text-secondary`, hover `text-primary`.
- Transition: 220 ms ease-out on all properties.

#### 5.4.3 `HonestView`

Three-column layout, one column per category:

```
┌────────────────────┬────────────────────┬────────────────────┐
│  PRODUCTIVE        │  EXPLORATORY       │  ESCAPIST          │
│                    │                    │                    │
│  23h 24m           │   8h 12m           │  26h 36m           │  ← text-3xl mono 700
│  40%               │   14%              │   46%              │  ← text-lg mono text-secondary
│                    │                    │                    │
│  ────────          │  ────────          │  ────────          │  ← Category-colored bar (h=3px)
│                    │                    │                    │
│  github.com  9h30m │  wikipedia.org 3h  │  reddit.com  8h12m │
│  notion.so   6h00m │  medium.com    2h  │  instagram   6h40m │
│  ...               │  ...               │  ...               │
│                    │                    │                    │
└────────────────────┴────────────────────┴────────────────────┘
```

- Column background: subtle color-of-category at 4% opacity (`--color-category-*-bg` at half strength).
- Column padding: `20 px`.
- Column header: `text-sm` uppercase sans 600 tracked +0.04em in category color.
- Marquee number: `text-3xl` sans 700 `text-primary` (duration in short form: "23h 24m").
- Percentage: `text-lg` mono `text-secondary`.
- Divider: 3 px tall, category color, `--color-category-*` at 100%.
- Domain list: top 5 per column. Row 28 px, `text-sm` mono `text-primary` for domain, `text-xs` mono `text-secondary` for duration.
- Bottom link: "View all →" in `--color-accent`.

Below the three columns:

```
┌────────────────────────────────────────────────────────────────────┐
│  Total: 58h 12m tracked · Honest hours 58h · LinkedIn hours 23h    │  ← HonestLinkedInGapMeta
└────────────────────────────────────────────────────────────────────┘
```

- Full-width strip below columns, `text-sm` mono `text-secondary`, centered.

#### 5.4.4 `LinkedInView`

Deliberately resume-styled. Muted, single-accent (LinkedIn blue).

```
┌────────────────────────────────────────────────────────────────────┐
│                                                                    │
│  Wren's Productive Week                                            │  ← text-3xl sans 600 text-primary
│  ─────────                                                         │  ← 40px width hairline in LinkedIn blue
│                                                                    │
│  23 hours 24 minutes of focused work                               │  ← text-lg text-secondary
│                                                                    │
│  ─────────────────────────────────────────────────────────────     │
│                                                                    │
│  ▸ Spent 9h 30m on github.com                                      │  ← text-base sans 500 text-primary
│  ▸ Deep-dived stackoverflow.com for 2h 04m                         │
│  ▸ Collaborated on docs.google.com for 3h 20m                      │
│  ▸ 2h 30m on jira.atlassian.net managing tickets                   │
│  ▸ 1h 45m on notion.so writing docs                                │
│                                                                    │
│  ─────────────────────────────────────────────────────────────     │
│                                                                    │
│  Rendered in LinkedIn blue.                                        │  ← text-xs italic text-tertiary
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

- Bg: `bg-linkedin-bg` (very subtle blue tint).
- Padding: `40 px`.
- Bullet character `▸` in `--color-linkedin-blue`.
- Achievement blurbs: `text-base` sans 500 `text-primary`. Domain names in mono weight 500.
- Bottom disclaimer line: `text-xs` sans italic `text-tertiary` — deliberately dry.

#### 5.4.5 Transition Between Views

- 300 ms Framer Motion crossfade:
  - Exiting view: `opacity 1 → 0`, `y 0 → -8`, 150 ms ease-in.
  - Entering view: `opacity 0 → 1`, `y 8 → 0`, 200 ms ease-out (delay 100 ms).
- No horizontal slide — the transition is emotional, not spatial.

---

### 5.5 Domain Management — Design Spec

#### 5.5.1 `DomainsRoute`

Layout:

- Route heading: `text-2xl` sans 600 `text-primary` "All domains".
- Subheading: `text-sm` `text-secondary` "Every website NightOwl has tracked. Click a category badge to override."
- `DomainListControls` row below.
- `DomainList` (paginated).

#### 5.5.2 `DomainListControls`

Flex row, `gap-4`, `mb-4`:

- Search input (`<Input/>`, max-width 320 px, `Icon search` left).
- Sort dropdown (`<Select/>` styled as trigger button): "Sort by time" / "Sort by visits" / "Sort by name".
- Category filter chips row: three toggleable chips — Productive / Exploratory / Escapist. Each chip: 28 px tall, padding `0 12px`, border-radius `full`, `text-xs` uppercase. Default: outlined in category color at 30% opacity. Active: filled with category color at 20% opacity + 1 px border at 100%.

#### 5.5.3 `DomainList` & `DomainRow`

- `<Card padded={false}/>`, dividing hairlines between rows.
- Each row height 56 px, padding `12 px 20 px`, `flex items-center gap-4`.
- Row layout:
  - Rank (48 px wide, `text-xs` mono `text-tertiary`).
  - Domain name (`text-sm` mono 500 `text-primary`, truncate, flex-1).
  - Duration column (fixed 96 px, mono, right-aligned, `text-sm` `text-secondary`).
  - Visit count column (fixed 64 px, mono, right-aligned, `text-xs` `text-tertiary`).
  - `<DomainCategoryBadge/>` (fixed 128 px, right-aligned).
- Hover: bg `bg-sunken`.
- Pagination footer: prev/next buttons + "Page N of M" `text-xs` mono `text-tertiary`, centered, `mt-4`.

#### 5.5.4 `DomainCategoryBadge`

- Pill, height 24 px, padding `0 10px`, border-radius `full`, gap `6 px`.
- Bg: category color at 12% opacity.
- Border: 1 px category color at 30% opacity.
- Content: 6 px filled dot in category color + label `text-xs` uppercase sans 600 tracked +0.04em in category color.
- If `isOverridden`: small ✱ character prefix in `--color-accent` before the dot; tooltip on hover: "Custom category — you overrode this."
- Cursor `pointer`, clickable → opens `CategoryOverrideModal` for this domain.
- Hover: opacity 100% on the underlying colors (from 12%/30% → filled).

#### 5.5.5 `CategoryOverrideModal`

Standard `<Modal/>`, size `sm` (width 480 px).

- Title: "Reclassify [domain]" — domain in mono.
- Body:
  - Current classification: `text-sm` `text-secondary` "Currently classified as **Escapist** (from default list)".
  - Three-radio group, one per category. Each radio: 40 px tall row with radio + category dot + name.
  - "Reset to default" — text button below the radios in `--color-text-tertiary`, `text-xs` uppercase.
- Footer buttons: `<Button variant="ghost">Cancel</Button>` + `<Button variant="primary">Save</Button>`.

---

### 5.6 Data Management — Design Spec

#### 5.6.1 `SettingsRoute` Layout

Sections stacked vertically, each in a `<Card/>`:

1. **Data control** — `ExportButton` + `DeleteDataButton`.
2. **Retention** — `RetentionInfoCard`.
3. **Sync** (V2, stubbed) — `SyncStatusBanner` says "Sync coming in a future version".
4. **Privacy** — link to privacy page + link to GitHub repo.
5. **About** — extension version, browser, build date.

#### 5.6.2 `ExportButton`

- Placement: within the Data Control section, primary CTA.
- Button: `<Button variant="primary" size="md">Export all data</Button>` with `Icon download` left.
- Loading: spinner + "Exporting…"
- Below button: `text-xs` `text-tertiary` "Downloads a JSON file with all your tracked data. Your export never leaves your browser."

#### 5.6.3 `DeleteDataButton`

- Placement: in a separate sub-panel below Export, with 24 px separation.
- Button: `<Button variant="danger" size="md">Delete all data</Button>` with `Icon trash-2` left.
- Below button: `text-xs` `text-tertiary` "Permanently wipes everything. You'll get a chance to confirm."

#### 5.6.4 `DeleteConfirmModal` (dashboard variant)

Standard `<Modal/>`, size `md` (width 560 px).

- Title: `text-xl` sans 600 `text-primary` "Delete ALL your NightOwl data?"
- Body:
  - Warning strip at top: `bg-danger-bg`, border 1 px `--color-danger` at 30%, padding `12 px`, border-radius `sm`. Content: `Icon alert-triangle` + `text-sm` `text-primary` "This cannot be undone."
  - Counts: `text-sm` `text-secondary` bullet list:
    - `● 3,247 visit records`
    - `● 5 domain overrides`
    - `● 6 weekly reports`
    - `● All settings`
  - Reassurance: `text-sm` `text-secondary` "Your export from a moment ago is safe on your computer."
  - Confirmation input: `<Input label="Type DELETE to confirm"/>`.
- Footer buttons: `<Button variant="ghost">Cancel</Button>` + `<Button variant="danger" disabled={input !== 'DELETE'}>Delete permanently</Button>`.

---

### 5.7 Weekly Report Card — Consolidated Reference

Already specified in §5.2.6. Cards use consistent styling:

- `<Card/>` padding `5`.
- Card title: `text-xs` mono uppercase tracked +0.08em `text-secondary`, `mb-3`.
- Marquee: `text-3xl` sans 700 `text-primary`.
- Data visualization or list.

---

## 6. UI Primitive Design Specs

### 6.1 `Button`

Sizes:

| Size | Height | Horiz px | Text |
|---|---|---|---|
| `sm` | 32 px | 12 | `text-xs` 600 |
| `md` | 40 px | 16 | `text-sm` 600 |
| `lg` | 48 px | 24 | `text-base` 600 |

Common: border-radius `md` (8 px) for sm/md, `lg` (12 px) for lg. `inline-flex items-center justify-center gap-2`. Transition 150 ms ease-out on `bg-color, border-color, transform`.

Variants:

| Variant | Default | Hover | Active | Disabled | Focus |
|---|---|---|---|---|---|
| `primary` | bg `accent`, text `text-inverse` | bg `accent-hover` | bg `accent-pressed`, scale `0.98` | bg `accent` at 30% opacity, cursor `not-allowed` | outline 2 px `accent`, offset 2 px, shadow `accent-glow` |
| `secondary` | bg `surface`, text `text-primary`, border 1 px `border-default` | bg `surface-hover`, border `border-strong` | bg `surface-pressed`, scale `0.98` | text `text-disabled`, border `border-subtle` | same outline |
| `ghost` | bg transparent, text `text-secondary` | bg `surface`, text `text-primary` | bg `surface-hover`, scale `0.98` | text `text-disabled` | same outline |
| `danger` | bg transparent, text `danger`, border 1 px `danger` at 40% | bg `danger-bg`, border `danger` at 60% | scale `0.98` | text at 30% opacity | outline 2 px `danger` |

Loading state: `iconLeft` replaced by `<Spinner size="sm"/>`, label kept, control disabled.

### 6.2 `IconButton`

| Size | Box | Icon | Radius |
|---|---|---|---|
| `sm` | 28 px | 14 px | `sm` |
| `md` | 36 px | 18 px | `md` |

Variants:

| Variant | Default | Hover |
|---|---|---|
| `ghost` | bg transparent, icon `text-secondary` | bg `surface`, icon `text-primary` |
| `solid` | bg `surface`, icon `text-primary`, border 1 px `border-default` | bg `surface-hover` |

`aria-label` required.

### 6.3 `Card`

- Bg: `bg-elevated`.
- Border: 1 px `border-default`.
- Border-radius: `lg` (12 px).
- Padding: `5` (20 px) default when `padded=true`, none when `padded=false`.
- Hover (when interactive): `shadow-card-hover` (border emphasis).

### 6.4 `Badge`

- Height: 20 px (sm), 24 px (md).
- Padding: `0 8px`, border-radius `full`.
- Text: `text-xs` sans 600 uppercase tracked +0.04em.
- Tone variants: `neutral`, `success`, `warning`, `danger`, `info`, plus category-specific (`productive`, `exploratory`, `escapist`) with matching bg/text colors.

### 6.5 `Modal`

- Scrim: `bg-scrim` `backdrop-blur-sm`.
- Container: centered, `max-w-content mx-4`, `max-h-[90vh]`.
- Surface: `bg-bg-elevated`, border 1 px `border-default`, border-radius `lg`, shadow `modal`.
- Padding: `6` (24 px).
- Header row: title `text-xl` 600 + close `IconButton ghost` top-right, `mb-4`.
- Focus trap via `useFocusTrap`, Escape closes, first focusable element auto-focused.

Size variants: `sm` (480 px), `md` (560 px), `lg` (720 px).

### 6.6 `Toggle`

- Track: 44 × 24 px, border-radius `full`, bg `surface` (off) / `accent` (on).
- Knob: 20 × 20 px circle in `text-primary`, `translate-x` animated 220 ms ease-out.
- Focus: outline 2 px `accent`, offset 2 px.

### 6.7 `Input`

- Height: 36 px (sm), 44 px (md).
- Bg: `bg-sunken`, border 1 px `border-default`, border-radius `md`.
- Padding: `10 px 14 px`.
- Text: `text-sm` sans 400 `text-primary`, mono variant available via prop.
- Placeholder: `text-tertiary`.
- Focus: border `accent`, outline 2 px `accent-glow`.
- Error: border `danger`, focus outline 2 px `danger` at 30%. Inline `<p role="alert"/>` `text-xs` `danger` below, `mt-1`.

### 6.8 `Spinner`

- Sizes: `sm` 14 px, `md` 20 px, `lg` 28 px.
- Stroke 2 px, `--color-accent`. Track `--color-border-default` at 30%. Rotation 800 ms linear infinite.

### 6.9 `Tooltip`

- Radix-based.
- Bg: `bg-overlay`, border 1 px `border-default`, border-radius `sm`.
- Padding: `6 px 10px`.
- Text: `text-xs` `text-primary`.
- Max-width: 240 px.
- Arrow 8 px.
- Animation: 150 ms fade + 4 px translate.

### 6.10 `Toast`

- Position: bottom-right desktop, bottom-center mobile. 16 px from edges.
- Min-width 280, max-width 400 px.
- Padding: `12 px 16 px`, gap `12 px`, flex.
- Bg: `bg-overlay`, border 1 px `border-default`. Left accent strip 3 px wide (`success`/`danger`/`info`/`warning`).
- Shadow: `toast`.
- Border-radius: `md`.
- Enter: 200 ms slide from bottom + fade. Exit: 150 ms.
- Auto-dismiss: 3000 ms success/info, 5000 ms danger/warning.
- ARIA: `role="status"` / `role="alert"` depending on kind.

---

## 7. Animation & Transition Specs

Animation is functional. No decorative motion.

### 7.1 Easing Curves (the only ones used)

| Name | cubic-bezier | Use |
|---|---|---|
| `ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Elements entering |
| `ease-in` | `cubic-bezier(0.7, 0, 0.84, 0)` | Elements exiting |
| `ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Continuous transitions |
| `linear` | `linear` | Spinners, progress |

### 7.2 Full Animation Inventory

| Element | Trigger | Properties | Duration | Easing |
|---|---|---|---|---|
| Route transition (dashboard) | Router navigate | opacity 0→1, y 8→0 | 200 ms | ease-out |
| `Button` hover | Mouse enter | bg-color | 150 ms | ease-out |
| `Button` active | Mouse down | scale 1 → 0.98 | 80 ms | ease-out |
| `Card` hover (interactive) | Mouse enter | box-shadow (border emphasis) | 150 ms | ease-out |
| `Modal` open | trigger | scrim opacity 0→1, content scale 0.96→1 + opacity | 200 ms | ease-out |
| `Modal` close | Esc or close | reverse | 150 ms | ease-in |
| `Toast` enter | push | y 8→0, opacity 0→1 | 200 ms | ease-out |
| `Toast` exit | dismiss | reverse | 150 ms | ease-in |
| `Tooltip` enter | hover/focus | opacity 0→1, translate from side 4→0 | 150 ms | ease-out |
| `Toggle` knob | toggle | translate-x | 220 ms | ease-out |
| `TrackingToggle` in popup | toggle | same as `Toggle` + label crossfade | 220 ms | ease-out |
| `CategorySplitBars` on mount | first render | width 0→target | 400 ms | ease-out |
| `HeatmapCell` draw-in | Shadow Schedule mount | opacity 0→1 staggered by column (56 ms delay per col) | 500 ms | ease-out |
| Heatmap cell hover | mouse enter | stroke opacity 0→1 | 100 ms | ease-out |
| `HonestView` ↔ `LinkedInView` transition | toggle click | exit: opacity 1→0 + y 0→-8 (150 ms). enter: opacity 0→1 + y 8→0 (200 ms, delay 100 ms) | 300 ms total | ease-in-out |
| `WeekPicker` dropdown open | trigger | opacity 0→1, scale 0.98→1 | 150 ms | ease-out |
| `PopupSettingsMenu` open | click gear | opacity 0→1, y 4→0 | 150 ms | ease-out |
| `QuotaWarningBanner` enter | usage > 80% | y -100%→0 | 200 ms | ease-out |
| `VercelDemoBanner` enter | on mount in vercel mode | y -100%→0 | 200 ms | ease-out |
| `Spinner` | continuous | rotate 0→360° | 800 ms | linear |
| `HeatmapTooltip` | hover | opacity 0→1, y 4→0 | 100 ms | ease-out |

### 7.3 Reduced Motion

In `apps/web-dashboard/src/index.css` and `apps/extension/src/popup/styles.css`:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Notable exception: the `Spinner` still animates (essential state signal), but frame rate is capped at 30 fps rather than the default browser rate.

---

## 8. Accessibility

### 8.1 Contrast Audit (WCAG 2.1 AA)

All text/background pairs meet:
- **4.5 : 1** for normal text
- **3 : 1** for large text (≥ 18.66 px regular OR ≥ 14 px bold) and UI components

Verified pairs (worst-case backgrounds):

| Foreground | Background | Contrast | Pass |
|---|---|---|---|
| `text-primary #ECEEF2` | `bg-base #0A0B10` | 17.4 : 1 | AAA |
| `text-primary` | `bg-elevated #11131B` | 15.9 : 1 | AAA |
| `text-secondary #A8ADBB` | `bg-base` | 9.8 : 1 | AAA |
| `text-tertiary #6D7385` | `bg-base` | 4.8 : 1 | AA |
| `accent #5EEAD4` | `bg-base` | 11.2 : 1 | AAA |
| `text-inverse #0A0B10` | `accent #5EEAD4` | 11.2 : 1 | AAA |
| `category-productive #4ADE80` | `bg-base` | 10.4 : 1 | AAA |
| `category-exploratory #60A5FA` | `bg-base` | 7.4 : 1 | AAA |
| `category-escapist #F472B6` | `bg-base` | 7.9 : 1 | AAA |
| `danger #F87171` | `bg-base` | 5.6 : 1 | AA |
| `warning #F5B74C` | `bg-base` | 10.1 : 1 | AAA |
| `window-night #8B7CF6` | `bg-base` | 5.9 : 1 | AA |

`text-disabled` is exempt per WCAG for disabled controls.

### 8.2 Focus Indicator Style

Universal in root CSS:

```css
*:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
  border-radius: inherit;
}
```

Additional accent glow for primary CTAs on focus: `box-shadow: 0 0 0 4px var(--color-accent-glow);`.

**Never `outline: none` without a visible replacement.**

### 8.3 ARIA Landmark Structure

**Dashboard:**

```html
<body>
  <a href="#main" class="skip-link">Skip to main content</a>
  <header role="banner"> <!-- TopBar --> </header>
  <main id="main" role="main"> <!-- Route content --> </main>
  <footer role="contentinfo"> <!-- Footer --> </footer>
  <div role="region" aria-live="polite" aria-label="Notifications"> <!-- Toast portal --> </div>
</body>
```

Skip-link: hidden via `clip-path` until focused; on focus, slides into view at top-left, 2 px `accent` border, `bg-bg-elevated`, `text-primary`, padding `8px 16px`, z-index above everything.

**Popup:** no skip-link needed (small surface). Focus starts on the first interactive element (`TrackingToggle`).

### 8.4 Chart Text Alternatives

`ShadowSchedule` cannot be conveyed by SVG alone to screen readers. Alternatives:

- Each `<svg/>` has `role="img"` and `aria-labelledby` pointing to a hidden `<figcaption/>` summarizing the data: *"Day Self heatmap. 7 days by 12 hours from 6 AM to 5 PM. Highest activity on Wednesday at 2 PM with 47 minutes on github.com."*
- A "View as table" toggle below each heatmap (V2 nice-to-have; MVP: only the aria-labelledby summary).

Every `HeatmapCell` has:
- `role="button"` (it's interactive on hover/click).
- `aria-label`: *"Wednesday 2 PM — 47 minutes, mostly Productive."*
- `tabIndex={0}` for keyboard focus.
- On Enter/Space: opens the tooltip.

### 8.5 Keyboard Support

| Surface | Key | Action |
|---|---|---|
| Global | `Tab` / `Shift+Tab` | Move focus |
| Global | `Esc` | Close open modal / dropdown / tooltip |
| Skip link | Enter | Jump to `#main` |
| `Button`, `IconButton`, `Toggle` | Enter / Space | Activate |
| `HonestLinkedInToggle` | Enter / Space / Arrow-Left / Arrow-Right | Switch between segments |
| `WeekPicker` | Enter to open, Arrow-Up/Down to navigate, Enter to select, Esc to close | Standard combobox |
| `Modal` | Focus trapped inside; Esc closes | Standard |
| `HeatmapCell` | Enter / Space | Open tooltip |
| Popup TrackingToggle | Enter / Space | Toggle tracking |
| `Input` | Standard | Standard |

### 8.6 Reduced Motion Support

Per §7.3. All non-essential animation disabled; essential state indicators (spinner) reduced but preserved.

### 8.7 Screen Reader Announcements

- **Toast messages:** wrapped in `<div role="status" aria-live="polite">` (success/info) or `<div role="alert" aria-live="assertive">` (danger/warning).
- **Loading states:** `<Spinner>` includes `aria-label="Loading"` and `aria-busy="true"` on parent.
- **Category override save:** Toast reads "youtube.com is now Exploratory."
- **Export success:** Toast reads "Exported [N] visits."
- **Delete success:** Toast reads "All data deleted. NightOwl is fresh again."

### 8.8 Extension Popup Accessibility

- Popup mounts with focus on the first interactive element (`TrackingToggle`).
- All controls keyboard-reachable.
- Text alternatives for all icon-only buttons.
- Extension surfaces respect `prefers-color-scheme: dark` universally (always dark; no light-mode).

---

## 9. Responsive Behavior

### 9.1 Per-Route Responsive Matrix

| Surface | Mobile (< 640) | Tablet (640–1023) | Desktop (≥ 1024) |
|---|---|---|---|
| **Extension popup** | N/A (fixed 400×560) | N/A | N/A |
| **TopBar** | Compact: logo mark only, wordmark hidden. Nav collapsed into hamburger menu. WeekPicker hidden (dropdown accessible via hamburger). | Logo + wordmark + inline nav | Full TopBar with WeekPicker inline |
| **ShadowSchedule** | Stacked vertically (Day Self then Night Self) | Same as mobile OR side-by-side on landscape tablet | Side-by-side |
| **HeatmapDay / HeatmapNight** | SVG scales to container width; hours labels still visible | Same | Full 480 × 360 viewbox |
| **HonestView columns** | Stacked vertically (Productive, Exploratory, Escapist as full-width rows) | 3-col grid preserved | 3-col grid |
| **LinkedInView** | Same, narrower padding | Same | 40 px padding |
| **HonestLinkedInToggle** | Slightly larger touch targets (segment height 40 px) | Same as desktop | 32 px segments |
| **WeeklyReport** cards | 1 column | 2 columns | 4 columns on xl+ |
| **DomainList** rows | Full-width, badges wrap to next line if needed | Full-width | Full-width, all inline |
| **DomainListControls** | Stacked: search on top row, sort + chips on second | Same as desktop | Inline row |
| **Modal** | Full-width minus 16 px margin, `max-h-[90vh]`, body scrolls | `max-w` per size prop | Per size prop |
| **Toast** | Bottom-center | Bottom-right | Bottom-right |
| **Settings sections** | Single column | Single column | Single column (max 720 px) |

### 9.2 Touch Targets

All interactive elements ≥ **44 × 44 px** touch target on mobile. `IconButton sm` (28 px) gets padded halo via `before:absolute before:inset-[-8px]` on touch devices.

---

## 10. Iconography

All icons from **lucide-react**. Standard sizes: 16 (sm), 20 (md), 24 (lg).

| Concept | Lucide name |
|---|---|
| Open dashboard | `layout` |
| Settings gear | `settings-2` |
| Info | `info` |
| Alert / warning | `alert-triangle` |
| Danger error | `octagon-x` |
| Success check | `check-circle-2` |
| Close | `x` |
| Chevron down (dropdown) | `chevron-down` |
| Search | `search` |
| Filter | `filter` |
| Sort | `arrow-up-down` |
| Export / download | `download` |
| Import / upload | `upload` |
| Delete | `trash-2` |
| Edit / override | `edit-3` |
| Refresh | `refresh-cw` |
| Eye (Honest view) | `eye` |
| LinkedIn (LinkedIn view) | `linkedin` |
| Moon (NightOwl brand) | `moon` |
| Clock (time window) | `clock` |
| Bar chart (weekly report) | `bar-chart-3` |
| Grid (heatmap) | `grid-3x3` |
| Link external | `external-link` |
| Menu (mobile hamburger) | `menu` |
| Back | `arrow-left` |
| Play (tracking on) | `circle` filled |
| Pause | `pause-circle` |

**NightOwl brand mark:** custom inline SVG — a stylized crescent moon with a small stylized `⌐` (owl beak) inside. `<Icon name="brand-owl">` maps to this custom SVG, not to a lucide icon.

---

## 11. Asset Inventory

| Asset | Path | Specs |
|---|---|---|
| Extension icon 16 | `apps/extension/public/icons/icon-16.png` | 16×16, NightOwl mark, mint on dark |
| Extension icon 32 | `apps/extension/public/icons/icon-32.png` | 32×32 |
| Extension icon 48 | `apps/extension/public/icons/icon-48.png` | 48×48 |
| Extension icon 128 | `apps/extension/public/icons/icon-128.png` | 128×128 (used on AMO listing) |
| Dashboard favicon | `apps/web-dashboard/public/favicon.svg` | Wordmark mark |
| Dashboard OG image | `apps/web-dashboard/public/og-image.png` | 1200×630 — dark bg, wordmark, subtitle "A private mirror for the two people who share your browser" |
| Inter variable font | npm `@fontsource-variable/inter` | 100–900 weight range |
| JetBrains Mono variable font | npm `@fontsource-variable/jetbrains-mono` | 100–800 weight range |
| Lucide icons | npm `lucide-react` | Tree-shaken per icon |
| NightOwl brand SVG | inline in `Icon.tsx` (`packages/shared-tokens` OR components) | ~500 bytes inline |

---

## 12. Microcopy (Canonical Strings)

All user-facing strings owned by this document. Implementation: `apps/web-dashboard/src/lib/copy.ts` (dashboard) and `apps/extension/src/popup/lib/copy.ts` (popup — shares strings via `packages/shared-tokens` where applicable). **Do not paraphrase.**

### 12.1 Popup strings

| Key | String |
|---|---|
| `popup.header.trackingOn` | Tracking |
| `popup.header.trackingOff` | Paused |
| `popup.weekSelector.today` | Today |
| `popup.weekSelector.thisWeek` | This week |
| `popup.weekSelector.lastWeek` | Last week |
| `popup.quickStats.currentlyIn` | CURRENTLY IN |
| `popup.quickStats.topDomains` | TOP DOMAINS |
| `popup.quickStats.tracked` | tracked |
| `popup.quickStats.visits` | visits |
| `popup.tracking.on.title` | Tracking is ON |
| `popup.tracking.on.helper` | NightOwl is watching quietly. |
| `popup.tracking.off.title` | Tracking is paused |
| `popup.tracking.off.helper` | Nothing is being recorded. |
| `popup.tracking.pausedNote` | Tracking is paused — showing data from before pause. |
| `popup.empty.title` | No data yet |
| `popup.empty.body` | NightOwl is watching quietly. Come back after some browsing. |
| `popup.footer.openDashboard` | Open Dashboard |
| `popup.settings.openDashboard` | Open dashboard |
| `popup.settings.exportData` | Export data |
| `popup.settings.deleteData` | Delete all data |
| `popup.settings.about` | About NightOwl |
| `popup.quota.title` | Storage nearly full |
| `popup.quota.export` | Export |
| `popup.delete.title` | Delete all data |
| `popup.delete.body` | This permanently deletes everything NightOwl has recorded. |
| `popup.delete.confirmLabel` | Type DELETE to confirm |
| `popup.delete.cancel` | Cancel |
| `popup.delete.confirm` | Delete permanently |
| `popup.toast.exportSuccess` | Exported → check your Downloads folder |
| `popup.toast.deleteSuccess` | All data deleted. NightOwl is fresh again. |
| `popup.toast.exportError` | Export failed. Try again. |
| `popup.toast.deleteError` | Couldn't delete. Try again. |
| `popup.toast.trackingOn` | Tracking resumed |
| `popup.toast.trackingOff` | Tracking paused |

### 12.2 Dashboard strings

| Key | String |
|---|---|
| `dashboard.title` | NightOwl |
| `dashboard.nav.overview` | Overview |
| `dashboard.nav.domains` | Domains |
| `dashboard.nav.settings` | Settings |
| `dashboard.vercelBanner.title` | Demo mode |
| `dashboard.vercelBanner.body` | Install the NightOwl extension to track your real browsing. |
| `dashboard.vercelBanner.installCta` | Install for Firefox → |
| `dashboard.shadow.hero` | YOUR WEEK — {startDate} to {endDate} |
| `dashboard.shadow.subheading` | {hours} hours {minutes} minutes tracked · {visits} visits |
| `dashboard.shadow.daySelf.title` | YOUR DAY SELF |
| `dashboard.shadow.daySelf.subtitle` | Morning + Afternoon |
| `dashboard.shadow.nightSelf.title` | YOUR NIGHT SELF |
| `dashboard.shadow.nightSelf.subtitle` | Evening + Night |
| `dashboard.shadow.empty.title` | No data yet |
| `dashboard.shadow.empty.body` | NightOwl is watching quietly. Come back on Sunday to see your week. |
| `dashboard.shadow.notEnough` | Not enough data yet for this week. |
| `dashboard.legend.categories` | Categories |
| `dashboard.legend.intensity.less` | Less |
| `dashboard.legend.intensity.more` | More |
| `dashboard.honest.sectionTitle` | HONEST vs. LINKEDIN |
| `dashboard.honest.subheading` | The version of you nobody sees vs. the one on your feed. |
| `dashboard.honest.toggle.honest` | Honest |
| `dashboard.honest.toggle.linkedin` | LinkedIn |
| `dashboard.honest.column.productive` | PRODUCTIVE |
| `dashboard.honest.column.exploratory` | EXPLORATORY |
| `dashboard.honest.column.escapist` | ESCAPIST |
| `dashboard.honest.viewAll` | View all → |
| `dashboard.honest.gap` | Total: {total} tracked · Honest hours {honest}h · LinkedIn hours {linkedin}h |
| `dashboard.linkedin.titlePrefix` | Your Productive Week |
| `dashboard.linkedin.subtitle` | {hours} hours {minutes} minutes of focused work |
| `dashboard.linkedin.emptyTitle` | No Productive time this week |
| `dashboard.linkedin.emptyBody` | Your LinkedIn feed is empty. |
| `dashboard.linkedin.disclaimer` | Rendered in LinkedIn blue. |
| `dashboard.report.sectionTitle` | This week's report |
| `dashboard.report.categorySplit` | CATEGORY SPLIT |
| `dashboard.report.topDomains` | TOP DOMAINS |
| `dashboard.report.timeWindows` | TIME WINDOWS |
| `dashboard.report.dayNightSplit` | DAY vs NIGHT |
| `dashboard.report.dayNightBody` | You are {dayPercent}% Day Self · {nightPercent}% Night Self this week |
| `dashboard.domains.title` | All domains |
| `dashboard.domains.subtitle` | Every website NightOwl has tracked. Click a category badge to override. |
| `dashboard.domains.search.placeholder` | Search domains |
| `dashboard.domains.sort.time` | Sort by time |
| `dashboard.domains.sort.visits` | Sort by visits |
| `dashboard.domains.sort.name` | Sort by name |
| `dashboard.domains.empty.title` | No domains tracked yet |
| `dashboard.domains.empty.body` | Browse some sites to fill this list. |
| `dashboard.domains.pagination` | Page {n} of {total} |
| `dashboard.override.title` | Reclassify {domain} |
| `dashboard.override.current` | Currently classified as {category} {source} |
| `dashboard.override.source.default` | (from default list) |
| `dashboard.override.source.override` | (custom override) |
| `dashboard.override.reset` | Reset to default |
| `dashboard.override.cancel` | Cancel |
| `dashboard.override.save` | Save |
| `dashboard.override.overriddenTooltip` | Custom category — you overrode this. |
| `dashboard.settings.title` | Settings |
| `dashboard.settings.dataControl` | Data control |
| `dashboard.settings.retention` | Retention |
| `dashboard.settings.sync` | Sync |
| `dashboard.settings.privacy` | Privacy |
| `dashboard.settings.about` | About |
| `dashboard.export.button` | Export all data |
| `dashboard.export.loading` | Exporting… |
| `dashboard.export.helper` | Downloads a JSON file with all your tracked data. Your export never leaves your browser. |
| `dashboard.delete.button` | Delete all data |
| `dashboard.delete.helper` | Permanently wipes everything. You'll get a chance to confirm. |
| `dashboard.delete.title` | Delete ALL your NightOwl data? |
| `dashboard.delete.warning` | This cannot be undone. |
| `dashboard.delete.reassurance` | Your export from a moment ago is safe on your computer. |
| `dashboard.delete.confirmLabel` | Type DELETE to confirm |
| `dashboard.delete.cancel` | Cancel |
| `dashboard.delete.submit` | Delete permanently |
| `dashboard.retention.title` | 90-day retention |
| `dashboard.retention.body` | NightOwl automatically deletes visit records older than 90 days. Weekly reports are kept indefinitely. |
| `dashboard.sync.title` | Cross-device sync |
| `dashboard.sync.body` | Coming in a future version. Only aggregated weekly reports would sync — never raw browsing history. |
| `dashboard.privacy.title` | Privacy |
| `dashboard.privacy.body` | NightOwl runs entirely in your browser. No visit data ever leaves your device. Read the full privacy statement or view the source on GitHub. |
| `dashboard.import.title` | Import a NightOwl export |
| `dashboard.import.body` | Drop your NightOwl export here, or click to select. |
| `dashboard.import.error.invalidJson` | That doesn't look like a NightOwl export. It should be a .json file exported from the extension. |
| `dashboard.import.error.tooLarge` | That file is unusually large. Import may be slow. Continue? |
| `dashboard.notFound.title` | Route not found |
| `dashboard.notFound.body` | Head back to the dashboard. |
| `dashboard.notFound.cta` | Back to overview |
| `dashboard.errorBoundary.title` | Something broke |
| `dashboard.errorBoundary.body` | We couldn't render this page. Try reloading. |
| `dashboard.errorBoundary.cta` | Reload |
| `dashboard.toast.exportSuccess` | Exported {n} visits to {filename} |
| `dashboard.toast.exportError` | Export failed. Try again. |
| `dashboard.toast.deleteSuccess` | All data deleted. NightOwl is fresh again. |
| `dashboard.toast.deleteError` | Couldn't delete. Try again. |
| `dashboard.toast.overrideSaved` | {domain} is now {category} |
| `dashboard.toast.overrideReset` | {domain} is back to the default category |
| `dashboard.toast.settingsChanged` | Settings updated |
| `dashboard.quota.banner` | Storage nearly full — export and purge to free space. |
| `dashboard.quota.exportCta` | Export |
| `dashboard.quota.purgeCta` | Purge oldest 30 days |
| `dashboard.trackingPaused.banner` | Tracking is currently paused. New visits won't be recorded. |
| `dashboard.trackingPaused.resume` | Resume tracking |
| `dashboard.footer.about` | About NightOwl |
| `dashboard.footer.privacy` | Privacy |
| `dashboard.footer.github` | GitHub |
| `dashboard.footer.version` | Version {version} |
| `common.morning` | Morning |
| `common.afternoon` | Afternoon |
| `common.evening` | Evening |
| `common.night` | Night |
| `common.productive` | Productive |
| `common.exploratory` | Exploratory |
| `common.escapist` | Escapist |
| `skipLink` | Skip to main content |

### 12.3 Extension listing copy (for Firefox AMO submission)

| Key | String |
|---|---|
| `store.name` | NightOwl |
| `store.tagline` | A private mirror for the two people who share your browser. |
| `store.summary` | NightOwl tracks which websites you visit at 2 a.m. versus 2 p.m. — then shows you the split as a "shadow schedule." All data stays in your browser. Nothing is ever sent to a server. |
| `store.description` | (500-word description including: what it does, what it doesn't collect, the "Honest vs. LinkedIn" framing, permission justifications, link to source code) |
| `store.permission.tabs` | To read the domain of tabs you visit (never the full URL, never page content). |
| `store.permission.storage` | To store your data locally in your browser. |
| `store.permission.alarms` | To run scheduled maintenance (auto-delete data older than 90 days). |
| `store.permission.unlimitedStorage` | To store your data without hitting arbitrary size limits. |

---

## 13. Cross-Document Anchors

Names frozen by this document, referenced verbatim in Doc 5 and Doc 6:

- **Color tokens:** all names in §2.1 — used in every component file.
- **Category colors:** `--color-category-productive` `#4ADE80`, `--color-category-exploratory` `#60A5FA`, `--color-category-escapist` `#F472B6`.
- **Time-window colors:** `--color-window-morning` `#F5B74C`, `--color-window-afternoon` `#6BA5F5`, `--color-window-evening` `#F58C4C`, `--color-window-night` `#8B7CF6`.
- **Accent:** `--color-accent` `#5EEAD4`.
- **LinkedIn accent:** `--color-linkedin-blue` `#0A66C2`.
- **Type scale tokens:** `text-xs` through `text-4xl` — §3.2.
- **Spacing tokens:** §4.1.
- **Popup dimensions:** 400 × 560 px (with 44 px quota banner → 604 px, clamped).
- **Heatmap SVG viewbox:** `0 0 480 360`.
- **Heatmap grid:** 7 columns × 12 rows, cells 54 × 20 px, gap 2 px.
- **Dominant-category threshold:** `>= 0.60` for cell to render in category color; else `--color-heat-N` scale.
- **Microcopy keys:** §12 — all in `copy.ts`.
- **Icon names:** §10.
- **Animation easings:** §7.1 — used as constants in `packages/shared-tokens/src/animations.ts`.
- **Aesthetic codename:** **"Night Ledger"** — §1.1.
- **The three columns of HonestView:** Productive / Exploratory / Escapist (in this order).
- **The two segments of HonestLinkedInToggle:** Honest (left) / LinkedIn (right).
- **Default toggle state:** `HONEST`.
- **The two heatmap columns:** Day Self (left) / Night Self (right).
- **Day Self hours:** 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17.
- **Night Self hours:** 18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5.

---

