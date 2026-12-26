# Legixo Legal OS — Motion & Interaction System (`motion-system.md`)

> **Mode:** `Operate` (clarity, speed, scanability, restrained authority)
> **Stack:** `framer-motion` `^12.0.0` · React `18.3` · TypeScript `5.7` · Tailwind CSS `3.4`
> **Reference Inspiration:** [`webflow.com/made-in-webflow/animation`](https://webflow.com/made-in-webflow/animation) (SaaS micro-interactions) · Linear / Vercel Operate-mode layout projection discipline
> **Scope:** Design & engineering specification for `legixo-redesign/` (`src/lib/motion.ts`, `src/components/layout/*`, `src/components/ui/*`, and all feature modules).

---

## 1. Philosophy: Webflow Craft, Operate-Mode Restraint

Webflow Showcase SaaS interfaces stand out because state changes feel continuous and tactile—shared highlights glide instead of blinking, drawers arrive with mass and settle crisply, command bars materialize close to the cursor's intent, and live status elements signal health quietly.

In **Legixo**, practitioners open the workspace at 8:30 AM before court. Motion exists strictly to **explain state and preserve spatial continuity**—never to entertain or slow a task down:

| Webflow Inspiration Pattern | Legixo Operate-Mode Translation | What We Leave Out |
|---|---|---|
| Shared-element sliding highlights | `layoutId` pills on Sidebar nav, `Light`/`Dark`/`System` theme toggle, Cause List 7-day strip, and underline tabs (`Documents`, `Hearings`, `Calendar`) | Rubber-band overshoot or trailing glow smears |
| Fluid modal & drawer entrances | Single-axis right slide-overs (`320ms`, critically damped) and `⌘K` Command Palette reveal with bounded scrim blur (`blur(4px)`) | Full-screen elastic zooms or multi-step curtain wipes |
| Subtle stateful card hovers | `1px` border brightening, soft surface tint shift, and optional `-1px` vertical lift on clickable cards | 3D perspective tilt, cursor-tracking spotlights, neon rim lights |
| Smooth accordion reveals | Zero-thrash CSS Grid `0fr → 1fr` row expansion for Cause List court halls with rotated chevron | Unbounded `height: "auto"` cascades on 40+ list rows |
| Live status pulse | Restrained `scale` + `opacity` concentric ring on `"LIVE · eCourts Sync"` dot | High-spread neon `box-shadow` glow loops |
| Kinetic KPI counters | `450ms` `EASE_OUT_EXPO` imperative `useMotionValue` roll-up with `tabular-nums` | Slow 2-second marketing counters or React `setState` tick loops |
| Crisp route/view switching | `180ms` enter / `120ms` exit crossfade + `6px` vertical drift via `AnimatePresence mode="wait"` | Blocking splash loaders or staggered skeleton choreography |

**Guiding invariants:**
1. **Motion must be interruptible.** Clicking a new nav item or tab mid-transition redirects cleanly without waiting for a locked timeline.
2. **GPU-only hot path.** Animate `transform`, `opacity`, and `clip-path` only; use Framer Motion `layoutId` / `layout="position"` for FLIP-projected indicator moves.
3. **Zero flash & zero shift.** Every animated number uses `tabular-nums`; every shared indicator sits inside an explicit `<LayoutGroup id="...">`.
4. **Accessible by default.** Root `<MotionConfig reducedMotion="user">` plus explicit static fallbacks for imperative animations and CSS keyframes.

---

## 2. Core Motion Tokens (`src/lib/motion.ts` Blueprint)

> Note: Canonical tokens should be authored in `src/lib/motion.ts` and imported across all modules rather than duplicated inline.

```ts
// src/lib/motion.ts
import type { Transition } from "framer-motion";

/** Primary deceleration curve for entrances, drawers, counters, and reveals. */
export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

/** Symmetric, calm curve for crossfades, color shifts, chevrons, and exits. */
export const EASE_IN_OUT_SMOOTH = [0.4, 0, 0.2, 1] as const;

/**
 * Critically taut spring for shared-element indicators (`layoutId`),
 * segmented toggles, pills, and compact stateful controls.
 * Damping ratio ζ ≈ 0.93 — glides fast with zero perceptible wobble.
 */
export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.8,
};

/**
 * Weighted, zero-bounce spring for slide-over drawers, side sheets,
 * and Kanban card settle transitions.
 * Damping ratio ζ = 1.0 (critically damped) — authoritative stop.
 */
export const SPRING_DRAWER: Transition = {
  type: "spring",
  stiffness: 360,
  damping: 36,
  mass: 0.9,
};

/** Reusable duration presets (in seconds) aligned to the Timing Table. */
export const DURATION = {
  press: 0.1,        // 100ms — tactile button/chip press
  exitFast: 0.12,    // 120ms — outgoing view / popover / modal
  hover: 0.15,       // 150ms — border/surface hover & tooltip
  viewEnter: 0.18,   // 180ms — incoming view / command bar / tab panel
  accordion: 0.22,   // 220ms — chevron & panel reveal
  modal: 0.22,       // 220ms — centered modal scale/fade
  drawer: 0.32,      // 320ms — slide-over sheet (expo ease-out)
  counter: 0.45,     // 450ms — KPI mount roll-up exception
} as const;

/** Pre-composed transitions for direct spread into motion props. */
export const TRANSITION_VIEW_ENTER: Transition = {
  duration: DURATION.viewEnter,
  ease: EASE_OUT_EXPO,
};

export const TRANSITION_VIEW_EXIT: Transition = {
  duration: DURATION.exitFast,
  ease: EASE_IN_OUT_SMOOTH,
};

export const TRANSITION_DRAWER: Transition = {
  duration: DURATION.drawer,
  ease: EASE_OUT_EXPO,
};
```

### Why These Curves?
- **`EASE_OUT_EXPO` `[0.16, 1, 0.3, 1]`**: High initial velocity makes the interface feel instantaneous on click, then decelerates gently so the practitioner's eye lands cleanly on the new content without a sudden stop.
- **`EASE_IN_OUT_SMOOTH` `[0.4, 0, 0.2, 1]`**: Balanced acceleration/deceleration for reversible states (chevrons, accordion fades, dimming scrims, outgoing crossfades) so opening and closing feel symmetrical.
- **`SPRING_SNAPPY` (`420 / 34 / 0.8`)**: Matches `plan.md` spec; fast enough that rapid keyboard or tab switching never lags, yet visibly spatial across the sidebar, theme segmented switch, and day strip.
- **`SPRING_DRAWER` (`360 / 36 / 0.9`)**: Exact critical damping ($\zeta = \frac{c}{2\sqrt{km}} = \frac{36}{2\sqrt{324}} = 1.0$) — reaches target position decisively with zero bounce, reinforcing legal authority.

---

## 3. Timing Table (`100ms` → `320ms` Operate Budget)

| Interaction Tier | Duration | Curve / Spring | Distance / Delta | Properties Animated |
|---|---|---|---|---|
| **Tactile press / active** (`whileTap`) | `100ms` | `EASE_OUT_EXPO` | `scale: 0.98` (buttons) / `0.97` (icon pills) | `transform` |
| **Exit transitions** (view, modal, popover) | `120ms` | `EASE_IN_OUT_SMOOTH` | `y: -4px` or `scale: 0.98` | `opacity`, `transform` |
| **Hover / focus state** (rows, cards, chips) | `150ms` | `EASE_IN_OUT_SMOOTH` | `y: -1px` (cards only) | `background-color`, `border-color`, `opacity`, `transform` |
| **Page / view enter** (`AnimatePresence`) | `180ms` | `EASE_OUT_EXPO` | `y: 6px → 0` | `opacity`, `transform` |
| **Popovers & `⌘K` Command Palette enter** | `180ms` | `EASE_OUT_EXPO` | `scale: 0.97 → 1`, `y: -6px → 0` | `opacity`, `transform` |
| **Shared-element indicators** (`layoutId`) | ~`180–240ms` settle | `SPRING_SNAPPY` | Measured delta | GPU `transform` via FLIP |
| **Centered modals** (Import CNR, New Task) | `220ms` enter / `120ms` exit | `EASE_OUT_EXPO` / `EASE_IN_OUT_SMOOTH` | `scale: 0.97 → 1`, `y: 8px → 0` | `opacity`, `transform` |
| **Accordion expansion** (Cause List halls) | `220ms` | `EASE_IN_OUT_SMOOTH` | `0fr → 1fr`, chevron `0° → 90°` | `grid-template-rows`, `opacity`, `transform` |
| **Slide-over drawers** (Matter, Client, Ask AI) | `320ms` enter / `200ms` exit | `EASE_OUT_EXPO` (or `SPRING_DRAWER`) | `x: "100%" → 0` | `transform`, scrim `opacity` |
| **KPI counters** *(data mount exception)* | `450ms` | `EASE_OUT_EXPO` | `0 → target` | DOM `textContent` (`tabular-nums`) |
| **Display Board live sync dot** *(ambient)* | `2200ms` loop | `EASE_IN_OUT_SMOOTH` | Ring `scale: 1 → 2.2`, `opacity: 0.5 → 0` | `transform`, `opacity` |

> **Hard ceiling rule:** No interactive navigation, filter, drawer, or modal transition may exceed `320ms`. Only the non-blocking KPI counter (`450ms`) and ambient live-status ring (`2200ms`) sit outside the interactive cap.

---

## 4. Production Framer Motion Recipes

All recipes target `framer-motion` `^12.0.0`, reference CSS semantic tokens from `src/index.css` (supporting **Light**, **Dark**, and **System** themes seamlessly), and avoid layout-thrashing properties.

### 4.1 Sidebar Active Pill (`layoutId`)

Wrap the entire sidebar navigation in `<LayoutGroup id="sidebar-nav">` so the pill glides vertically between items even across section headers (e.g. `Dashboard` → `Cause List` → `Litigations`), without colliding with any top-bar or page-level `layoutId`.

```tsx
import { LayoutGroup, motion } from "framer-motion";
import { SPRING_SNAPPY } from "@/lib/motion";

interface NavItemProps {
  id: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  collapsed: boolean;
  badge?: number;
  onSelect: (id: string) => void;
}

export function SidebarNav({ items, activeId, collapsed, onSelect }: {
  items: Omit<NavItemProps, "active" | "collapsed" | "onSelect">[];
  activeId: string;
  collapsed: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <LayoutGroup id="sidebar-nav">
      <nav aria-label="Primary" className="flex flex-col gap-0.5 px-2">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-current={active ? "page" : undefined}
              className="relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-lg bg-[var(--accent-soft)] border border-[var(--border-subtle)]"
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative z-10 flex items-center justify-center ${
                  active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                }`}
              >
                {item.icon}
              </span>
              {!collapsed && (
                <span
                  className={`relative z-10 truncate transition-colors duration-150 ${
                    active ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]"
                  }`}
                >
                  {item.label}
                </span>
              )}
              {!collapsed && item.badge !== undefined && item.badge > 0 && (
                <span className="relative z-10 ml-auto tabular-nums text-[11px] font-medium text-[var(--text-muted)]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </LayoutGroup>
  );
}
```

> **Note:** Keep `layout` off the label text node when toggling sidebar collapse so glyphs do not stretch mid-resize. Switch text visibility directly while only the indicator pill carries `layoutId`.

---

### 4.2 TopBar Theme Segmented Switcher (`Light` / `Dark` / `System`)

Uses a dedicated `<LayoutGroup id="topbar-theme-switch">`, semantic `role="radiogroup"` keyboard accessibility, and instant CSS custom-property switching with zero transition lag on body surfaces.

```tsx
import { LayoutGroup, motion } from "framer-motion";
import { Monitor, Moon, Sun } from "lucide-react";
import { SPRING_SNAPPY } from "@/lib/motion";

export type ThemeMode = "light" | "dark" | "system";

const THEME_OPTIONS: { value: ThemeMode; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

export function ThemeSegmentedSwitch({
  value,
  onChange,
}: {
  value: ThemeMode;
  onChange: (next: ThemeMode) => void;
}) {
  return (
    <LayoutGroup id="topbar-theme-switch">
      <div
        role="radiogroup"
        aria-label="Color theme"
        className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-0.5"
      >
        {THEME_OPTIONS.map(({ value: opt, label, Icon }) => {
          const selected = value === opt;
          return (
            <button
              key={opt}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${label} theme`}
              title={label}
              onClick={() => onChange(opt)}
              className="relative flex h-7 w-7 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {selected && (
                <motion.span
                  layoutId="theme-segment-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm"
                  aria-hidden="true"
                />
              )}
              <Icon
                className={`relative z-10 h-3.5 w-3.5 transition-colors duration-150 ${
                  selected ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                }`}
              />
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
```

> **Theme-switch hygiene:** When toggling `data-theme` / `.dark` on `<html>`, apply the class immediately without a global `* { transition: background-color 300ms }` rule. Surfaces snap cleanly so text contrast never dips mid-crossfade, while the pill glides smoothly with `SPRING_SNAPPY`.

---

### 4.3 Page Transitions (`AnimatePresence mode="wait"`)

Subtle crossfade + `6px` vertical drift (`180ms` enter / `120ms` exit). Zero full-screen wipes or blocking skeleton delays.

```tsx
import { AnimatePresence, motion } from "framer-motion";
import { TRANSITION_VIEW_ENTER, TRANSITION_VIEW_EXIT } from "@/lib/motion";

export function PageStage({
  routeKey,
  children,
}: {
  routeKey: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        key={routeKey}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0, transition: TRANSITION_VIEW_ENTER }}
        exit={{ opacity: 0, y: -4, transition: TRANSITION_VIEW_EXIT }}
        className="min-w-0 flex-1"
      >
        {children}
      </motion.main>
    </AnimatePresence>
  );
}
```

> **Why `initial={false}`?** On first page load, the active view appears immediately with no mount fade-in delay—keeping perceived startup speed instant.

---

### 4.4 Segmented Tabs & Cause List 7-Day Strip

Use **underline tabs** for horizontal section rails (`Documents` 6-tab vault, `Hearings` filter tabs) and **pill tabs** for compact toggles (`Calendar` Month/Week/Day, `Cause List` Daily/Supplementary/My Matters, and the 7-day rolling strip). Always pass a unique `layoutGroupId` per control instance.

#### A. Underline Tabs (`Documents`, `Hearings`)

```tsx
import { LayoutGroup, motion } from "framer-motion";
import { SPRING_SNAPPY } from "@/lib/motion";

export interface TabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export function UnderlineTabs<T extends string>({
  layoutGroupId,
  tabs,
  value,
  onChange,
  ariaLabel,
}: {
  layoutGroupId: string;
  tabs: TabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  return (
    <LayoutGroup id={layoutGroupId}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex items-center gap-5 overflow-x-auto border-b border-[var(--border-subtle)]"
      >
        {tabs.map((tab) => {
          const active = tab.id === value;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className="relative flex shrink-0 items-center gap-1.5 whitespace-nowrap pb-2.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <span
                className={`transition-colors duration-150 ${
                  active ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </span>
              {tab.count !== undefined && (
                <span className="tabular-nums text-xs text-[var(--text-muted)]">
                  {tab.count}
                </span>
              )}
              {active && (
                <motion.span
                  layoutId="underline-tab-bar"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-[var(--accent)]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
```

#### B. Cause List 7-Day Rolling Strip

```tsx
import { LayoutGroup, motion } from "framer-motion";
import { SPRING_SNAPPY } from "@/lib/motion";

export interface DayStripItem {
  iso: string;          // e.g. "2026-12-26"
  weekday: string;      // "Sat"
  dayNum: string;       // "26"
  listedCount: number;
  alertCount: number;
}

export function CauseListDayStrip({
  days,
  selectedIso,
  onSelect,
}: {
  days: DayStripItem[];
  selectedIso: string;
  onSelect: (iso: string) => void;
}) {
  return (
    <LayoutGroup id="cause-list-day-strip">
      <div
        role="tablist"
        aria-label="Cause list date"
        className="grid grid-cols-7 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5"
      >
        {days.map((day) => {
          const active = day.iso === selectedIso;
          return (
            <button
              key={day.iso}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(day.iso)}
              className="relative flex flex-col items-center gap-0.5 rounded-lg px-2 py-2 outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {active && (
                <motion.span
                  layoutId="cause-list-active-day"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-lg border border-[var(--accent)]/25 bg-[var(--accent-soft)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 text-[11px] font-medium text-[var(--text-muted)]">
                {day.weekday}
              </span>
              <span
                className={`relative z-10 tabular-nums text-sm font-semibold ${
                  active ? "text-[var(--accent)]" : "text-[var(--text-primary)]"
                }`}
              >
                {day.dayNum}
              </span>
              <span className="relative z-10 flex items-center gap-1 text-[11px] tabular-nums">
                <span className="text-[var(--text-secondary)]">{day.listedCount}</span>
                {day.alertCount > 0 && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-amber)]" aria-label={`${day.alertCount} alerts`} />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
```

---

### 4.5 Slide-Over Drawers, Modals & `⌘K` Command Palette

Single-axis right slide-over (`320ms` `EASE_OUT_EXPO` or `SPRING_DRAWER` for pointer-dismissible sheets), bounded backdrop blur (`backdrop-blur-[4px]`, strictly on the scrim), `Escape` key handler, and clean focus restoration.

#### A. Slide-Over Drawer (Matter Detail, Client Profile, Ask AI, Prep Drawer)

```tsx
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_IN_OUT_SMOOTH, TRANSITION_DRAWER } from "@/lib/motion";

export function SlideOverDrawer({
  open,
  onClose,
  title,
  widthClass = "max-w-xl",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  widthClass?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Scrim: blur strictly bounded to overlay, never behind scrolling tables */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.18, ease: EASE_IN_OUT_SMOOTH } }}
            exit={{ opacity: 0, transition: { duration: 0.14, ease: EASE_IN_OUT_SMOOTH } }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[4px]"
            aria-hidden="true"
          />

          {/* Right sheet: single X-axis glide */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0, transition: TRANSITION_DRAWER }}
            exit={{
              x: "100%",
              transition: { duration: 0.2, ease: EASE_IN_OUT_SMOOTH },
            }}
            className={`relative z-10 flex h-full w-full ${widthClass} flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl`}
          >
            {children}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
```

#### B. Centered Modal & `⌘K` Command Palette Reveal

Modals sit slightly tighter (`scale: 0.97 → 1`, `y: 8px → 0`, `220ms`); the `⌘K` Command Palette drops from slightly above center (`y: -6px → 0`, `180ms`) so it feels anchored to the TopBar search trigger.

```tsx
// Centered Modal panel motion props
export const modalPanelVariants = {
  initial: { opacity: 0, scale: 0.97, y: 8 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: 4,
    transition: { duration: 0.12, ease: [0.4, 0, 0.2, 1] as const },
  },
};

// Command Palette (⌘K) panel motion props
export const commandPaletteVariants = {
  initial: { opacity: 0, scale: 0.97, y: -6 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: -4,
    transition: { duration: 0.12, ease: [0.4, 0, 0.2, 1] as const },
  },
};
```

> **Accessibility tip:** Move keyboard focus to the close button or search `<input>` on mount and return focus to the triggering element on close.

---

### 4.6 Kanban Card Drag & Status Transition

Combines `layout="position"` (so card typography never warps when cards swap heights or columns) with calm drag lift (`scale: 1.02`, subtle shadow, crisp `SPRING_DRAWER` settle) and `AnimatePresence` exit fading when filtered or moved across lanes.

```tsx
import { motion } from "framer-motion";
import { EASE_IN_OUT_SMOOTH, SPRING_DRAWER } from "@/lib/motion";

export function KanbanCardShell({
  id,
  children,
  onDragEndToColumn,
  onOpen,
}: {
  id: string;
  children: React.ReactNode;
  onDragEndToColumn?: (id: string, point: { x: number; y: number }) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <motion.article
      layout="position"
      layoutId={`task-card-${id}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12, ease: EASE_IN_OUT_SMOOTH } }}
      transition={{ layout: SPRING_DRAWER, duration: 0.18 }}
      drag={Boolean(onDragEndToColumn)}
      dragSnapToOrigin
      dragElastic={0.08}
      dragMomentum={false}
      whileDrag={{
        scale: 1.02,
        zIndex: 40,
        boxShadow: "0 12px 28px -8px rgba(15, 23, 42, 0.22)",
        cursor: "grabbing",
      }}
      whileTap={{ scale: 0.99 }}
      onDragEnd={(_, info) => onDragEndToColumn?.(id, info.point)}
      onClick={() => onOpen(id)}
      className="cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 transition-colors duration-150 hover:border-[var(--border-strong)]"
    >
      {children}
    </motion.article>
  );
}
```

> **Note:** On cross-column moves triggered via status dropdown or click (keyboard-accessible alternative to dragging), wrapping the Kanban lanes inside a single `<LayoutGroup id="tasks-kanban">` makes the card smoothly glide from its old lane to the new lane via `layoutId`. Set `dragMomentum={false}` so cards never drift like air-hockey pucks.

---

### 4.7 Subtle Stateful Card Hovers

Matches Webflow's restrained card craft for KPI tiles, Matter cards, Client grid items, and Hearing Workspace cards without gimmicky glows or tilting.

```tsx
import { motion } from "framer-motion";

export function InteractiveCard({
  onClick,
  children,
  className = "",
}: {
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      whileHover={onClick ? { y: -1 } : undefined}
      whileTap={onClick ? { scale: 0.99, y: 0 } : undefined}
      transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
      onClick={onClick}
      className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors duration-150 ${
        onClick
          ? "cursor-pointer hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          : ""
      } ${className}`}
    >
      {children}
    </motion.div>
  );
}
```

---

### 4.8 KPI Animated Counters (`tabular-nums`, Zero Re-renders)

Uses `useMotionValue` + Framer Motion's imperative `animate()` and writes directly to `ref.current.textContent`. **Zero React `useState` ticks per frame**, `450ms` `EASE_OUT_EXPO`, and instant jump when `useReducedMotion()` is active.

```tsx
import { useEffect, useRef } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { DURATION, EASE_OUT_EXPO } from "@/lib/motion";

export function AnimatedCounter({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  locale = "en-IN",
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(0);

  const format = (n: number) =>
    n.toLocaleString(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

  useEffect(() => {
    if (shouldReduceMotion) {
      motionValue.set(value);
      if (ref.current) ref.current.textContent = format(value);
      return;
    }

    const controls = animate(motionValue, value, {
      duration: DURATION.counter,
      ease: EASE_OUT_EXPO,
      onUpdate: (latest) => {
        if (ref.current) ref.current.textContent = format(latest);
      },
    });

    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, decimals, locale, shouldReduceMotion, motionValue]);

  return (
    <span className="tabular-nums">
      {prefix}
      <span ref={ref}>{format(shouldReduceMotion ? value : 0)}</span>
      {suffix}
    </span>
  );
}
```

> **Note:** For Indian legal portfolios and financial figures, `locale="en-IN"` formats numbers natively (e.g., `1,25,000`), while `tabular-nums` guarantees zero horizontal jitter as digits roll from `9` to `10`.

---

### 4.9 Display Board Live Sync Dot

Signals active eCourts synchronization using **only GPU-composited `transform` and `opacity`** on a crisp concentric ring—**zero neon `box-shadow` spread or blur halo**. Automatically renders static when `prefers-reduced-motion` is enabled or when the board is toggled to the **Closed / Weekend** state.

```tsx
import { motion, useReducedMotion } from "framer-motion";

export function LiveSyncIndicator({
  live,
  label = "LIVE · eCourts Sync",
  closedLabel = "Court Closed · Next Session",
}: {
  live: boolean;
  label?: string;
  closedLabel?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
      <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
        {live && !shouldReduceMotion && (
          <motion.span
            className="absolute inset-0 rounded-full bg-[var(--status-emerald)]"
            initial={{ scale: 1, opacity: 0.45 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              ease: [0.4, 0, 0.2, 1],
              repeatDelay: 0.4,
            }}
          />
        )}
        <span
          className={`relative h-2 w-2 rounded-full ${
            live ? "bg-[var(--status-emerald)]" : "bg-[var(--text-muted)]"
          }`}
        />
      </span>
      <span className="whitespace-nowrap">{live ? label : closedLabel}</span>
    </span>
  );
}
```

> **Yellow Alert Proximity Badge:** On Display Board cards where `myMatterItem` is within 3 serials of `currentItem`, keep the badge **static and high-contrast** (`--status-amber`), never blinking text or flashing card borders—urgency comes from color and iconography, not strobing.

---

### 4.10 Accordion Expansions (Zero-Thrash Cause List Court Halls)

#### Primary Pattern (Recommended): CSS Grid `0fr → 1fr` + Framer Motion Chevron
Runs without JavaScript height measurement (`offsetHeight` / `ResizeObserver`), eliminating layout thrashing even when 10+ court halls expand or filter on a laptop or mobile device.

```tsx
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { EASE_IN_OUT_SMOOTH } from "@/lib/motion";

export function AccordionSection({
  open,
  onToggle,
  header,
  panelId,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  header: React.ReactNode;
  panelId: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-2.5 px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
      >
        <motion.span
          animate={{ rotate: open ? 90 : 0 }}
          transition={{ duration: 0.18, ease: EASE_IN_OUT_SMOOTH }}
          className="flex shrink-0 text-[var(--text-muted)]"
          aria-hidden="true"
        >
          <ChevronRight className="h-4 w-4" />
        </motion.span>
        <div className="min-w-0 flex-1">{header}</div>
      </button>

      {/* Zero-JS-measure smooth row transition */}
      <div
        id={panelId}
        role="region"
        className={`grid transition-[grid-template-rows,opacity] duration-[220ms] ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-[var(--border-subtle)] px-4 py-3">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
```

#### Secondary Pattern: Short, Unmounted Accordions (`AnimatePresence`)
Use only for 1–3 standalone collapsible sections (e.g., an inline AI citation preview or filter group inside a drawer) where unmounting hidden DOM matters. **Always isolate padding onto an inner child `<div>`**, never on the animated wrapper, to prevent box-sizing jumps.

```tsx
<AnimatePresence initial={false}>
  {open && (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.2, ease: EASE_IN_OUT_SMOOTH }}
      style={{ overflow: "hidden" }}
    >
      {/* Padding lives strictly on this static inner wrapper */}
      <div className="px-4 py-3">{children}</div>
    </motion.div>
  )}
</AnimatePresence>
```

---

## 5. Mandatory `prefers-reduced-motion` Strategy

Reduced-motion compliance is **required**, not optional. Legixo enforces it in three layers:

### Layer 1: Global `<MotionConfig reducedMotion="user">`
Wrap the application root once inside `src/main.tsx` (or `src/App.tsx`):

```tsx
import { MotionConfig } from "framer-motion";

export function AppRoot({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
    </MotionConfig>
  );
}
```

What `reducedMotion="user"` handles automatically:
- **Suppressed:** All `transform` animations (`x`, `y`, `scale`, `rotate`), spring physics on position, and `layout` / `layoutId` spatial projection jumps instantaneously to the final state.
- **Preserved:** Low-risk `opacity` and color crossfades remain active so state transitions still communicate clearly without triggering vestibular discomfort.

### Layer 2: `useReducedMotion()` Explicit Fallbacks
`<MotionConfig>` does **not** automatically disable imperative `animate()` loops, infinite ring animations, or custom CSS classes. Every custom primitive must implement an explicit fallback:

| Component | Default Behavior | Reduced-Motion Fallback |
|---|---|---|
| `AnimatedCounter` | `450ms` `EASE_OUT_EXPO` roll-up | Renders final formatted value immediately (`0ms`) |
| `LiveSyncIndicator` | Infinite `2.2s` concentric ring pulse | Static solid emerald dot (no pulsing ring rendered) |
| `SlideOverDrawer` | Slides from `x: "100%"` in `320ms` | Pure opacity fade (`duration: 0.14s`), `x: 0` |
| `AccordionSection` | `220ms` `grid-template-rows` + chevron rotation | `motion-reduce:transition-none`, instant reveal |
| `KanbanCardShell` | `layoutId` glide + drag lift scale | Instant lane switch + opacity confirm |
| `InteractiveCard` | `-1px` hover lift + `0.99` tap scale | Border & surface tint shift only |
| Recharts charts | Smooth enter animation | Set `isAnimationActive={!shouldReduceMotion}` on `<Bar>`, `<Pie>`, `<Area>`, `<Line>` |

### Layer 3: Global CSS Guardrail (`src/index.css`)
Backstop non-Framer CSS transitions and smooth scrolling:

```css
@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }

  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

> **Optional UX refinement:** If a user opens Settings → Accessibility, you may allow choosing `System` (`"user"`), `Reduced` (`"always"`), or `Full` (`"never"`) on `<MotionConfig reducedMotion={pref}>`.

---

## 6. Anti-Patterns to Ban

Any PR, module, or component exhibiting these patterns fails the Legixo motion audit:

1. **Bouncy Cartoon Springs** — Never use damping ratios below `0.85` (e.g., `damping: 12`, `stiffness: 400`, or `bounce > 0`). Drawers, tabs, modals, and Kanban cards must settle cleanly with zero elastic wobble.
2. **Blocking Page Loaders & Choreographed Splash Screens** — Never show a full-screen spinner, brand-logo intro, or sequential card stagger that blocks interaction for `> 180ms`. Chambers staff switch screens dozens of times per hearing session.
3. **Layout-Thrashing Property Animations** — Never animate `width`, `height`, `top`, `left`, `right`, `bottom`, `margin`, or `padding` via React state or Framer Motion inside tables, Kanban boards, or long Cause List accordions. Use `transform`, `opacity`, `layoutId`, or CSS `grid-template-rows: 0fr → 1fr`.
4. **Zero-Offset Neon Glow Pulses** — Never use pulsing `box-shadow: 0 0 20px ...`, colored border strobes, or `filter: drop-shadow` halos around live dots, Yellow Alert badges, buttons, or AI triggers. The `LiveSyncIndicator` uses a flat `scale` + `opacity` ring only.
5. **Global Theme Crossfade Sluggishness** — Never put `transition: all` or `transition: background-color 300ms` on `*` or `body` when switching between Light, Dark, and System themes. Text-to-background contrast must stay crisp on every single frame.
6. **Unscoped `layoutId` Collisions** — Never mount two components using the same bare `layoutId` string without wrapping each group in a distinct `<LayoutGroup id="...">`. Cross-page flying pills break spatial trust.
7. **`useState` Frame Loops for Counters** — Never drive KPI counters with `setInterval` or `setState` inside `onUpdate`; it triggers 60 React reconciliations/sec. Use `useMotionValue` + `ref.current.textContent`.
8. **Blurry Scroll Containers** — Never place `backdrop-filter: blur(...)` on sticky table headers or persistent cards spanning long scrolling lists. Bound blur strictly to modal/drawer scrims (`blur(4px)`).
9. **Warped Text During Layout Projection** — Never put `layout` on a resizing box containing text without switching to `layout="position"` (or omitting `layout` on text nodes).
10. **Hover-Only Affordances Without Focus Parity** — Every animated hover state must have a visible `focus-visible` ring and identical functional access via keyboard.

---

## 7. Implementation & Verification Checklist

- [ ] Canonical tokens defined in `src/lib/motion.ts` (`EASE_OUT_EXPO`, `EASE_IN_OUT_SMOOTH`, `SPRING_SNAPPY`, `SPRING_DRAWER`, `DURATION`).
- [ ] Root wrapped in `<MotionConfig reducedMotion="user">`.
- [ ] Global `@media (prefers-reduced-motion: reduce)` rule present in `src/index.css`.
- [ ] Unique `<LayoutGroup id="...">` wrapping Sidebar nav, Theme segmented switcher, Documents tabs, Hearings tabs, Calendar view toggle, Cause List day strip, and Kanban board.
- [ ] Every drawer closes on `Escape` and scrim click; `backdrop-blur-[4px]` restricted to overlays.
- [ ] All KPI counters use `AnimatedCounter` with `tabular-nums` and zero React re-renders per frame.
- [ ] Recharts components honor `isAnimationActive={!useReducedMotion()}`.
- [ ] Display Board `LiveSyncIndicator` stops pulsing when reduced motion is enabled **or** when toggled to Closed/Weekend mode.
- [ ] Manual verification pass under OS **Reduce Motion = ON** confirms zero sliding/bouncing/pulsing remnants while all controls remain clear and responsive.
