# macOS Big Sur Web Simulator — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A browser-based, non-commercial educational simulator of macOS 11 Big Sur — boot → lock → desktop with menu bar, magnifying dock, window manager, Control Center, Spotlight/Launchpad/Mission Control, and 11 working apps.

**Architecture:** Single-page React app. Two state domains: `WindowManager` (React Context + reducer owning window rects/z-order/focus/minimize/maximize) and `SystemContext` (appearance, wallpaper, accent, dock prefs, volume/brightness — persisted to localStorage). Pure-logic modules (window reducer, virtual FS, terminal parser, calculator engine, spotlight ranker, calendar math) are separated from components and unit-tested with Vitest; visual fidelity is verified with Playwright screenshots. All chrome styling flows from CSS custom-property design tokens switched by `[data-theme]` on `<html>`.

**Tech Stack:** Vite 8 · React 19 · TypeScript · plain CSS (custom properties + BEM-ish classes; no Tailwind by design) · @fontsource-variable/inter (SF Pro fallback) · vitest (logic tests) · oxlint · Playwright MCP (visual QA).

**Constraints & conventions**
- Port: Vite default **5173** (PORT-REGISTRY: 8000/8001 owned, 9222/46537 reserved — untouched).
- Educational/non-commercial use of Apple imagery per project owner's instruction: real Apple wallpapers downloaded from public archives; app icons are hand-authored SVG recreations in the Big Sur squircle style.
- Font stack: `-apple-system, BlinkMacSystemFont, 'Inter Variable', 'Segoe UI', sans-serif`.
- Every task ends with `git commit`. Lint gate: `npm run lint` clean at each commit. Logic tasks follow TDD (test first); pure-visual tasks verify via screenshot.

---

## Design tokens (Big Sur measured values)

```css
:root {
  --menubar-h: 24px;
  --dock-icon-size: 52px;      /* adjustable 40–72 via Settings */
  --dock-radius: 22px;
  --win-radius: 10px;
  --titlebar-h: 28px;
  --accent: #007aff;

  --traffic-close:#ff5f57; --traffic-min:#febc2e; --traffic-zoom:#28c840;
  --traffic-idle:#dcdcdc;    /* unfocused window lights */

  --glass-light: rgba(255,255,255,.55);
  --glass-dark:  rgba(30,30,30,.55);
  --blur-chrome: blur(24px) saturate(180%);
  --text-light-theme:#1d1d1f; --text-dark-theme:#f5f5f7;

  --shadow-active:   0 22px 70px 4px rgba(0,0,0,.56), 0 0 0 .5px rgba(0,0,0,.25);
  --shadow-inactive: 0 8px 26px 2px rgba(0,0,0,.28), 0 0 0 .5px rgba(0,0,0,.18);

  --fs-ui: 13px;              /* global UI font size */
}
```

Dock magnification (pure fn, unit-tested):

```
scale(d) = 1 + A·exp(−d² / 2σ²),  A = 0.62, σ = 72px
d = |cursorX − iconCenterX|; icons also lift: translateY = −6·(scale−1)/A px
```

Spotlight ranking (pure fn): exact-prefix name match 100 > word-boundary 70 > substring 50 > file content hit 20; ties broken alphabetically.

Window z-order: array `zOrder: string[]` (front last). Focus = move id to end. zIndex assigned on render as index+10. Minimized windows excluded from zOrder rendering but kept in registry.

## File map

```
public/wallpapers/{bigsur-day,bigsur-night,bigsur-color-day,bigsur-color-night}.jpg
public/icons/<app>.svg            (finder, safari, mail?, photos, notes, music,
                                   calendar, settings, terminal, calculator,
                                   textedit, trash, launchpad, spotlight…)
src/
  main.tsx  App.tsx
  styles/tokens.css base.css shell.css apps.css
  os/types.ts                     AppId, WindowState, Rect, SystemState, FSNode…
  os/apps.tsx                     APP_REGISTRY: id→{name, icon, component, defaultRect, minSize, menus}
  os/windowReducer.ts             pure reducer + actions          [vitest]
  os/WindowContext.tsx            provider + useWindows() hook
  os/SystemContext.tsx            provider + useSystem() hook (persisted)
  os/fs.ts                        virtual filesystem tree + path utils  [vitest]
  hooks/useClock.ts useDrag.ts usePersistedState.ts useHotkeys.ts
  shell/BootScreen.tsx LockScreen.tsx MenuBar.tsx Dock.tsx WindowFrame.tsx
        Spotlight.tsx Launchpad.tsx MissionControl.tsx ControlCenter.tsx
        NotificationCenter.tsx ContextMenu.tsx DesktopIcons.tsx
  apps/Finder.tsx Terminal.tsx Calculator.tsx Notes.tsx TextEdit.tsx
       Photos.tsx Music.tsx Calendar.tsx Safari.tsx SystemPreferences.tsx AboutThisMac.tsx
  logic/calculator.ts logic/terminal.ts logic/spotlight.ts logic/calendar.ts  [vitest]
tests/ (vitest colocated *.test.ts next to modules)
docs/superpowers/plans/2026-08-22-macos-big-sur-simulator.md
README.md
```

---

## Tasks

### Task 0 — Scaffold
- [ ] `npm create vite@latest . -- --template react-ts` inside empty repo dir; `git init`
- [ ] Install: `@fontsource-variable/inter`; dev: `vitest`, `oxlint`; add scripts `test: vitest run`, `lint: oxlint src`
- [ ] Strip template boilerplate; set `index.html` title "macOS Big Sur", favicon = Apple-ish SVG
- [ ] Verify `npm run dev` serves :5173, `npm run build` passes; commit `chore: scaffold vite react-ts`

### Task 1 — Assets
- [ ] Download 4 wallpapers (512pixels.net archive links) into `public/wallpapers/`; verify each is a JPEG ≥ 500KB via `file`; any failure → retry alternate mirror, else generate matching CSS-gradient placeholder
- [ ] Author SVG icon set (squircle 1024-grid, gradients matched to Big Sur originals) into `public/icons/`
- [ ] Commit `feat: big sur wallpapers + svg icon set`

### Task 2 — Tokens, phases, boot & lock
- [ ] Write `tokens.css/base.css` (values above), `[data-theme="dark"]` overrides
- [ ] `App.tsx` phase machine: `boot → lock → desktop` (types in `os/types.ts`)
- [ ] `BootScreen`: black bg, white Apple glyph (Unicode  from Inter/system fallback or inline SVG), progress bar animates width over ~2.8 s then phase=lock
- [ ] `LockScreen`: wallpaper blurred 30px/darkened, top-center live clock (useClock), avatar circle "G", password field accepts anything → Enter/click unlocks to desktop fade-in
- [ ] Visual check both screens; commit `feat: boot + lock screens`

### Task 3 — SystemContext + persistence
- [ ] `os/types.ts`: `Appearance='light'|'dark'`, `WallpaperId`, `SystemState {appearance, wallpaper, accent, dockSize, dockMagnify, brightness, volume, wifi, bluetooth, dnd}`
- [ ] `SystemContext` + `usePersistedState('macos.', …)` hook (+ test: writes/reads JSON round-trip)
- [ ] Commit `feat: system context w/ persisted prefs`

### Task 4 — Window manager core (TDD)
- [ ] Test-first `windowReducer.test.ts`: OPEN assigns id/rect/z-top & focus; CLOSE removes+refocuses next; FOCUS reorders; MINIMIZE keeps registry out of render list; TOGGLE_MAXIMIZE stores prevRect & fills workspace rect; MOVE/RESIZE clamp to minSize & viewport rescue
- [ ] Implement `windowReducer.ts` (actions OPEN/CLOSE/FOCUS/MINIMIZE/MAXIMIZE/MOVE/RESIZE/SET_TITLE)
- [ ] `WindowContext.tsx` provider exposing `{windows, activeId, dispatch}`; workspace rect helper (viewport − menubar − dock)
- [ ] `npx vitest run` green; commit `feat: window manager reducer + context`

### Task 5 — WindowFrame chrome
- [ ] Traffic lights: focused→colored, hover→glyphs ×−＋, unfocused→gray; close/min/max wired to dispatch
- [ ] Drag via pointer capture on titlebar (`useDrag`), clamped y ≥ menubar; 8 resize handles honoring minSize; double-click titlebar = zoom toggle; shadow/focus states from tokens
- [ ] Manual: open two overlapping test windows, drag/resize/focus cycle; commit `feat: window chrome`

### Task 6 — MenuBar
- [ ] Left: Apple logo menu (About This Mac, Sleep→lock, Restart/Shut Down→replay boot, Lock Screen) + focused-app menu titles with dropdowns (File/Edit/View/Window/Help; functional items: Close/Minimize/Zoom)
- [ ] Right status: battery %, Wi-Fi icon, Spotlight 🔍, Control Center ⧉, date-time (ticks every 15s)
- [ ] Glass style per tokens; active-app highlight; commit `feat: menu bar`

### Task 7 — Dock
- [ ] Floating glass panel bottom-center; items from APP_REGISTRY dockOrder; running dot under open apps
- [ ] Magnification: mousemove sets cursorX; per-item scale/lift via formula above (unit test the scale fn: center≈1.62, edge→1.00 monotonic decay); transform-origin bottom
- [ ] Launch bounce keyframe on open; click behavior: closed→open, open-unfocused→focus, minimized→restore, focused→leave; separator + Trash (opens Finder at Trash); minimized windows slot before Trash
- [ ] Right-click item menu: Open/Quit/(Show in Finder decorative)
- [ ] Commit `feat: dock w/ magnification`

### Task 8 — App registry + generic launching
- [ ] `os/apps.tsx` lazy-loading components; defaultRect cascade offset (×24 per open); dock order: Finder Safari Photos Calendar Notes Music | Settings Terminal Calculator TextEdit | Trash
- [ ] Wire dock/menus/AboutThisMac through one `openApp(id)` helper
- [ ] Placeholder window body until apps built ("coming online" splash); commit `feat: app registry + launch pipeline`

### Task 9 — Virtual FS + Finder
- [ ] `os/fs.ts` tree (Macintosh HD → Users/garvit → Desktop/Documents/Downloads/Pictures/Music + Applications aliasing APP_REGISTRY) with resolvePath/list/mkdir (+ tests)
- [ ] Finder: sidebar favorites, toolbar back-forward, icon/list views, breadcrumb path bar, double-click folder nav, opens files → routed app (txt→TextEdit, image→Photos viewer)
- [ ] Commit `feat: virtual fs + finder`

### Task 10 — Terminal (TDD)
- [ ] `logic/terminal.test.ts` then `terminal.ts`: parse line → tokens; commands help ls cd pwd cat echo clear whoami date uname open -a sudo(neofetch-style ASCII Apple banner)
- [ ] UI: black translucent window, Menlo-ish mono, prompt `garvit@macbook-pro ~ %`, history ↑↓, autoscroll
- [ ] Commit `feat: terminal`

### Task 11 — Calculator (TDD)
- [ ] `logic/calculator.test.ts`: digit/AC/±/%/operator chains, immediate-execution semantics, divide-by-zero "Error"
- [ ] Big Sur dark calculator UI (orange operators column), keyboard events; commit `feat: calculator`

### Task 12 — Notes + TextEdit
- [ ] Notes: folders sidebar, note list, editable body, auto-save via usePersistedState, new/delete
- [ ] TextEdit: opens/edits FS text nodes; Cmd-S-free autosave note in doc header; commit `feat: notes + textedit`

### Task 13 — Photos, Music, Calendar
- [ ] Photos: grid (wallpapers as library), click → fullscreen viewer with ‹› nav
- [ ] Music: playlist rows, simulated playback (progress timer), play/pause/skip, volume slider bound to system state
- [ ] Calendar: `logic/calendar.ts monthMatrix(y,m)` (+ test), month grid, today ring, prev/next
- [ ] Commit `feat: photos music calendar`

### Task 14 — Safari
- [ ] Tabs, address bar, start page (favorites grid + background art), loading progress animation; internal pages only (apple.com-style landing, wikipedia-style "Big Sur" article, 404) since external iframes are blocked; commit `feat: safari`

### Task 15 — Overlays: Spotlight, Launchpad, Mission Control
- [ ] Spotlight: ⌘Space/🔍; `logic/spotlight.ts` ranked search (apps+files+notes) + safe math evaluator (+ tests); ↑↓ navigate, ↵ launch, Esc close
- [ ] Launchpad: F4/dock icon; blurred wallpaper backdrop; 7-col grid, type-to-filter; Esc/click-out closes
- [ ] Mission Control: F3; dim desktop + scaled snapshot cards (icon+title+rect preview); click focuses/restores
- [ ] Commit `feat: spotlight launchpad mission control`

### Task 16 — Control Center + Notification Center
- [ ] CC panel: connectivity group (Wi-Fi/BT/AirDrop pills), Focus tile, Display & Sound sliders (brightness dims desktop overlay), Now Playing stub
- [ ] NC slide-in right: date widget, weather widget (static), mini calendar, dismissible notification cards
- [ ] Commit `feat: control center + notification center`

### Task 17 — Desktop, context menus, hotkeys polish
- [ ] DesktopIcons: Macintosh HD + user folders; dbl-click opens Finder; New Folder creates desktop folder (persisted)
- [ ] Desktop right-click menu (New Folder, Get Info, Change Wallpaper…→Settings); global hotkeys incl. graceful handling of browser-reserved ⌘W/⌘Q (document limitation, Esc alternatives)
- [ ] Offscreen-window rescue on resize; commit `feat: desktop icons + hotkeys`

### Task 18 — System Preferences
- [ ] Panes: Appearance (light/dark/accent swatches), Wallpaper (4-up picker), Dock (size slider, magnification toggle), Sound (volume), Date&Time (live), About
- [ ] Everything persists; dark-mode audit pass across all components; commit `feat: system preferences + dark mode audit`

### Task 19 — QA + docs
- [ ] Playwright screenshots @1280×720 & 1920×1080: boot, lock, desktop light/dark, multiwindow, dock-magnified, spotlight, launchpad, CC, each app; compare against Big Sur references; fix deltas
- [ ] `npm run lint && npm run build && npx vitest run` all green
- [ ] README (features, shortcuts, disclaimer: unofficial educational demo, Apple trademarks belong to Apple Inc.)
- [ ] Final commit `feat: qa pass + readme`

## Self-review notes (cross-check)
- Spec coverage: every feature listed in conversation maps to Tasks 0–19 ✓
- Type consistency: names used across tasks (`WindowFrame`, `useWindows`, `APP_REGISTRY`, `openApp`) defined once in Tasks 3–8 ✓
- Known simplifications declared: Mission Control uses snapshot cards (not live-scaled DOM); Safari is internal-pages-only; chime omitted v1; ⌘W/⌘Q may be intercepted by browser ✓
