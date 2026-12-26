# Legixo Design System (`DESIGN.md`)

> Ground-truth documentation of the shipped **Legixo Legal Operating System** visual system (`legixo-redesign/`).
> **Mode:** `Operate` (clarity, scanability, consistency, restrained authority).
> **Direction:** *Chambers Docket & Executive Legal Console* (Impeccable Seed `63db833b`, Assigned Index `6`).

---

## 1. Visual World & Theme Parity

Legixo supports **three live theme options** (`light`, `dark`, `system`) stored under `localStorage['legixo-theme']` and hydrated before first paint via an inline script in `index.html` to eliminate flash-of-incorrect-theme (FOIT).

### Color Tokens (`src/index.css` & Tailwind CSS)

| Semantic Token | Light — *Daylight Chambers* | Dark — *Night Briefing* | Usage |
|---|---|---|---|
| `--bg-canvas` (`bg-canvas`) | `#F6F7F9` | `#0A0D12` | App viewport ground |
| `--bg-sidebar` (`bg-sidebar`) | `#FFFFFF` | `#0F131A` | Left navigation rail |
| `--bg-surface` (`bg-surface`) | `#FFFFFF` | `#141923` | Primary cards, tables, panels |
| `--bg-surface-subtle` (`bg-surface-subtle`) | `#F0F2F6` | `#1A202D` | Nested chips, column wells, table headers |
| `--bg-surface-hover` (`bg-surface-hover`) | `#EBEEF4` | `#212938` | Interactive hover states |
| `--border-subtle` (`border-subtle`) | `#E3E6EC` | `#232B3A` | Hairline dividers & card borders |
| `--border-strong` (`border-strong`) | `#CBD2DC` | `#334055` | Inputs, switch off-tracks, emphasis lines |
| `--text-primary` (`text-ink-primary`) | `#0F172A` | `#F1F5F9` | Headings, case titles, primary numerals |
| `--text-secondary` (`text-ink-secondary`) | `#475569` | `#A6B3C6` | Metadata, descriptions, table cells |
| `--text-muted` (`text-ink-muted`) | `#64748B` | `#8292A8` | Captions, placeholders, subtle icons |
| `--accent` (`bg-accent` / `text-accent`) | `#1D4ED8` | `#3B82F6` | Primary CTAs, active nav, selected states |
| `--accent-soft` (`bg-accent-soft`) | `rgba(29,78,216,0.08)` | `rgba(59,130,246,0.14)` | Active pills, subtle highlight washes |
| `--status-emerald` (`emerald-status`) | `#047857` | `#10B981` | Listed, Ready (≥80), Cleared, Active Portal |
| `--status-amber` (`amber-status`) | `#B45309` | `#F59E0B` | Yellow Alert, Passing Over, Pending, Medium |
| `--status-rose` (`rose-status`) | `#BE123C` | `#F43F5E` | Urgent, Overdue, Conflict Flagged, Adjourned |
| `--status-indigo` (`indigo-status`) | `#4338CA` | `#818CF8` | AI Drafting, Ask AI, Precedent citations |

**Contrast Rule for Solid Destructive/Unread Surfaces:** Solid danger buttons (`Button variant="danger"`) and unread notification badges use `#BE123C` (hover `#9F1239`) with `#FFFFFF` ink across both themes (>6:1 WCAG AA contrast).

---

## 2. Typography

- **UI Sans:** `Inter` (`400`, `500`, `600`, `700`) via Google Fonts for maximum legibility at dense table & mobile sizes. *(Flagged by Impeccable `detect.mjs` as a widely used sans; retained deliberately for Operate-mode familiarity and tabular clarity.)*
- **Technical Mono:** `JetBrains Mono` (`400`, `500`) used **strictly** for legal identifiers (`CNR`, `Filing No.`, `Item No.`, `CP-2026-…`, `TSK-2026-…`, `DOC-2026-…`, timestamps).
- **Tabular Numerals:** `.tabular-nums` applied to KPIs, serial numbers, dates, file sizes, readiness scores, and chart tooltips.

---

## 3. Core Component Vocabulary (`src/components/ui/`)

- **`Button`**: Variants `primary`, `secondary`, `ghost`, `danger`, `accent-soft`; sizes `xs`, `sm`, `md`, `lg`, `icon`, `icon-sm`.
- **`Tabs`**: Shared-element Framer Motion `layoutId` indicator in both `underline` (Documents, Hearings, Case Points, Matter Drawer) and `pill` (View toggles, Calendar modes, Court selector) styles.
- **`KpiCard`**: Animated numeric count-up (`tabular-nums`, reduced-motion safe), clickable filter/nav affordance, restrained icon chip.
- **`Drawer` & `Modal`**: Portal-mounted overlays with `backdrop-filter: blur(4px)` scrim, `Escape` close, and `SPRING_DRAWER` single-axis slide.
- **`ThemeSwitcher`**: Segmented `Light` / `Dark` / `System` control with shared `layoutId` active pill in TopBar and full miniature-preview gallery inside Settings.
- **`StatusBadge`, `PriorityBadge`, `MatterTypeBadge`**: Semantic corridor tokens for court types (`Writ`, `Civil`, `Criminal`, `Commercial`, `Insolvency`, `Arbitration`, `Consumer`) and statuses.
- **Browser Surfaces:** Custom themed `::selection`, `caret-color`, `:focus-visible` rings, and refined scrollbars in `src/index.css`.

---

## 4. Motion System (`src/lib/motion.ts` & `docs/motion-system.md`)

- Wrapped globally in `<MotionConfig reducedMotion="user">` (single instance in `src/App.tsx`).
- **Curves:** `EASE_OUT_EXPO = [0.16, 1, 0.3, 1]`, `EASE_IN_OUT_SMOOTH = [0.4, 0, 0.2, 1]`, `SPRING_SNAPPY`, `SPRING_DRAWER`.
- **Choreography:** Routine transitions `150–250ms`, drawers `320ms`, KPI counters `450ms`, Recharts static render (`isAnimationActive={false}`), CSS Grid `0fr → 1fr` accordions, and GPU-only `animate-live-pulse` dot on Display Board.
- **Reduced Motion:** `useReducedMotion()` guards JS animations (`AskAIDrawer` scroll behavior, `AIDraftingView` typing reveal, `KpiCard` counter, `DisplayBoardView` pulse/timer, `HearingWorkspaceView` readiness bar) plus global CSS `@media (prefers-reduced-motion: reduce)`.

---

## 5. Layout & Canonical Brand Identity

- **Shell (`AppShell`)**: Collapsible left `Sidebar` (mobile slide-over drawer below `lg`), sticky `TopBar` (breadcrumbs, `⌘K` Command Palette trigger, `ThemeSwitcher`, `Ask AI` `⌘J`, `NotificationsPopover`, `UserMenu`), `max-w-[1440px]` centered main stage.
- **Canonical Identity:** **Legixo Chambers** · **Adv. Vikramaditya Deshmukh** (Senior Partner, `D/482/2006`).
- **Anti-Patterns Refused:** Zero gradient text, zero colored `border-left` > 1px accent strips, zero nested bordered+shadowed ghost cards, zero eyebrow/kicker labels above headings, zero emoji standing in for Lucide icons, zero test/placeholder dummy records.

---

## 6. Build Chunk Architecture (`vite.config.ts`)

Function-based `manualChunks` splits `react-vendor`, `motion`, `icons`, `charts-vendor`, `recharts`, and app `index` — every chunk builds cleanly below the 500 kB warning threshold.
