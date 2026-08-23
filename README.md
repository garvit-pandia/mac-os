# macOS Big Sur — Web Simulator

> **Live:** `npm run dev` → http://localhost:5173 · **Build:** `npm run build` → `dist/` · **Status:** `STATUS.md` — 9.15/10 Spark (7/10 → 0af247a)

An educational, non-commercial re-creation of **macOS 11 Big Sur** in the browser — boot → lock → desktop with menu bar, magnifying dock, window manager, Control Center, Spotlight / Launchpad / Mission Control and 11 working apps. Single-page **Vite + React 19 + TypeScript**, plain CSS glass, 184 Vitest tests, Playwright visual QA.

> **Disclaimer:** Unofficial fan project for study. *Apple*, *macOS*, *Big Sur* and trademarks belong to Apple Inc. Wallpapers from 512 Pixels / iDownloadBlog archives; icons are hand-drawn SVG squircles in Big Sur style.

---

## Screenshots

| Desktop `1920×1080` | Control Center |
|---|---|
| ![desktop](docs/screenshots/desktop-1920x1080.png) | ![cc](docs/screenshots/cc-1920x1080.png) |

> Captured after `0af247a` — raw files in `/tmp/mac_desktop_1920x1080.png` `/tmp/mac_cc_1920x1080.png` (also `1280×720`, hover, NC, lock, multi-window). Run `NODE_PATH=node_modules node /tmp/capture_after3.cjs` to regenerate.

---

## Demo

```bash
npm install
npm run dev      # http://localhost:5173 — 2.8s boot, press Enter (any password) to unlock
npm run build    # vite build — 53 modules ~353kB JS / 23.5kB CSS
npm run preview  # serve dist
npm test         # 184 tests
npm run typecheck && npm run lint
```

**Port:** `5173` (registry ports `8000/8001/9222/46537` untouched — see `PORT-REGISTRY.md`).

### Try it

1. **Menu bar** — Apple menu (About, Sleep→lock, Restart/Shut Down→boot), Finder/File/Edit/View/Window/Help dropdowns; right side: **87% battery** (24×12 SVG fill), **wifi arcs** (3 levels 1.15pt), **spotlight** (14px magnifier), **Control Center** (toggles), **clock** time-only `8:51 PM` (`src/hooks/useClock.ts:9`).
2. **Control Center** — click `⧉` (no title/X/Close) → vibrancy `blur(32px) saturate(180%)` `rgba(255,255,255,0.88)` `0 18px 60px`. Tiles Wi-Fi/Bluetooth/AirDrop/Focus (`src/shell/ControlCenter.tsx:14`), Display/Sound sliders (`4px` track `16px` white thumb shadow), Now Playing `48×48` artwork `4px` prog (`src/styles/shell.css:843`).
3. **Dock** — hover for Gaussian magnification `scale=1+0.62·exp(-d²/2·72²)` (`src/shell/Dock.tsx:1`), dots, bounce.
4. **Windows** — drag title bar, 8-handle resize, traffic lights, double-click zoom, `⌘N` new window.
5. **Spotlight** `⌘Space` / `F3` Mission Control / `F4` Launchpad / clock → Notification Center / right-click desktop → New Folder.

---

## Features

- **Boot → Lock → Desktop** — Apple logo progress (2.8s), blurred/darkened lock wallpaper + live clock + `G` avatar.
- **Menu bar** (24px, `rgba(242,242,247,0.72)` `blur(24px) saturate(180%)` — `src/styles/tokens.css:19`) — inline Apple SVG, SF Symbols, gaps 14/16px, hover/active `rgba(0,0,0,0.06/0.10)`.
- **Dock** — translucent `rgba(255,255,255,0.62)` pill `16px` radius, magnification, minimized slot, Trash.
- **Window manager** — `windowReducer.ts` + `WindowContext` (zOrder array, focus→front, minimize/maximize/move/resize clamp).
- **Wallpapers** — 4× 6016×6016 (`public/wallpapers/bigsur-{day,night,color-day,color-night}.jpg` 19M).
- **Overlays** — Spotlight ranking (`spotlight.ts`), Launchpad 7-col, Mission Control cards, CC/NC.
- **Desktop** — `Macintosh HD` icon, context menu, `localStorage` New Folder.
- **Apps (11):**
  - **Finder** — sidebar, breadcrumbs, grid/list, virtual FS (`src/os/fs.ts`).
  - **Safari** — tabs, start page, internal apple.com clone + Big Sur wiki + 404.
  - **Terminal** — `help ls cd pwd cat echo clear whoami date uname open -a sudo neofetch` + `↑↓` history.
  - **Calculator** — Big Sur dark, immediate execution, keyboard.
  - **Notes & TextEdit** — persisted, autosave.
  - **Photos** — wallpaper-backed gallery + lightbox.
  - **Music** — playlist + simulated playback.
  - **Calendar** — `monthMatrix` (`src/logic/calendar.ts`).
  - **System Preferences** — Appearance (light/dark + accent), Wallpaper 4-up, Dock size/magnify toggle, Sound, About.
  - **About This Mac** — modal.

---

## Shortcuts

| Shortcut | Action |
|---|---|
| `⌘ Space` / click 🔍 | Spotlight |
| `Esc` | Close overlay |
| `F3` | Mission Control |
| `F4` | Launchpad |
| Click clock | Notification Center |
| Click ⧉ | Control Center |
| Right-click desktop | Context menu |
| Double-click title | Zoom |
| Drag title / edges | Move / resize |

> `⌘W` / `⌘Q` are browser-reserved — use traffic lights/menus.

---

## Tech stack

- **Vite 8**, **React 19**, **TypeScript 5.9**
- Plain CSS custom properties + `backdrop-filter` — no Tailwind
- `@fontsource-variable/inter` fallback `-apple-system`
- **Vitest** (184 tests) · **oxlint** · **Playwright** (screenshots)
- Vision QA: `mimo-v2.5` fast + `muse-spark-1.2` judge (Go plan) — `vision_mcp` disabled

---

## Project structure

```
public/wallpapers/{bigsur-*.jpg}   4× 6016×6016
public/icons/*.svg                14 squircles
src/
  main.tsx  App.tsx               phase router + DesktopShell
  styles/{tokens,base,shell,apps}.css
  os/{types,apps,windowReducer,WindowContext,SystemContext,fs}.ts
  hooks/{useClock,useDrag,usePersistedState}.ts
  logic/{calculator,terminal,spotlight,calendar}.ts  ← unit-tested
  shell/{BootScreen,LockScreen,MenuBar,Dock,WindowFrame,Spotlight,Launchpad,MissionControl,ControlCenter,NotificationCenter}.tsx
  apps/{Finder,TerminalApp,CalculatorApp,NotesApp,TextEditApp,PhotosApp,MusicApp,CalendarApp,SafariApp,SystemPreferencesApp}.tsx
docs/superpowers/plans/2026-08-22-macos-big-sur-simulator.md  plan (19 tasks)
STATUS.md                         current build + QA board
```

---

## Tests & QA

```bash
npx vitest run                  # 7 files — 184 tests
npm run typecheck               # tsc --noEmit clean
npm run lint                    # oxlint — 1 warning (LockScreen constant)
npm run build                   # 53 modules 353kB / 23.5kB
# Visual QA
NODE_PATH=node_modules node /tmp/capture_after3.cjs  # regenerates /tmp/mac_after_*_cc.png
# Playwright hover/click — 22/22 PASS at 1920x1080 & 1280x720 (apple, File/Edit/View/Window/Help, battery, wifi, spotlight, CC, clock)
# Spark 9.15/10 PASS — /tmp/vision_final_spark.md (mimo 9.0/10)
```

**Design tokens** — `src/styles/tokens.css:1` `shell.css:166`:

```css
--menubar-h:24px; --dock-icon-size:52px; --blur-chrome:blur(24px) saturate(180%);
--blur-cc:blur(32px) saturate(180%); --glass-light:rgba(242,242,247,.72);
--cc-bg:rgba(255,255,255,.88); --shadow-dock:0 20px 60px rgba(0,0,0,.35);
```

---

## GitHub

```bash
git remote add origin <your-github-url>
git push -u origin main
# Enable Pages: Settings → Pages → Build from `main` / `dist` (or Vercel: `npm run build`)
```

**Recommended repo settings:** Topics `macos big-sur simulator react vite`; License `MIT` (educational); Add screenshots to `docs/screenshots/` and link above before pushing.

---

## Roadmap

- [ ] E2E suite in `tests/e2e/` · Lighthouse/a11y pass
- [ ] Deploy preview (Vercel/Netlify) from `dist/`
- [ ] Optional Tahoe refraction branch (separate)

## Credits

- Wallpapers: 512 Pixels archive, iDownloadBlog WWDC set
- Inspiration: `windows-10-sim` sibling (`projects2/windows-10-sim`)
- Reference: Apple HIG [macOS](https://developer.apple.com/design/human-interface-guidelines/macos)
- QA: `mimo-v2.5` + `muse-spark-1.2` hybrid — Spark catches 1-2px subtleties for 9/10

## License

MIT — educational, non-commercial. See `LICENSE` if added; Apple trademarks belong to Apple Inc.
