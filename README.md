# macOS Big Sur — Web Simulator

> **Live demo: [mac-os-gules.vercel.app](https://mac-os-gules.vercel.app/)**

An educational, non-commercial re-creation of **macOS 11 Big Sur** in the browser: boot → lock → desktop with a vibrancy menu bar, magnifying dock, window manager, Control Center, Spotlight, Launchpad, Mission Control — and 11 working apps.

Single-page **Vite + React 19 + TypeScript**, plain CSS (no Tailwind), 184 unit tests.

> **Disclaimer:** Unofficial fan project built for study. *Apple*, *macOS*, and *Big Sur* are trademarks of Apple Inc. Wallpapers from the 512 Pixels / iDownloadBlog archives; icons are hand-drawn SVG squircles in the Big Sur style.

## Screenshots

| Desktop (1920×1080) | Control Center |
|---|---|
| ![Desktop](docs/screenshots/desktop-1920x1080.png) | ![Control Center](docs/screenshots/cc-1920x1080.png) |

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173 — ~3s boot animation, press Enter (any password) to unlock
```

```bash
npm run build      # production bundle → dist/ (~353kB JS / 23.5kB CSS)
npm run preview    # serve the build
npm test           # 184 vitest tests
npm run typecheck  # tsc --noEmit
npm run lint       # oxlint
```

## What's inside

**Shell**

- Boot sequence → lock screen (live clock, blurred wallpaper) → desktop
- 24px vibrancy menu bar — Apple menu + app menus, battery, Wi-Fi, Spotlight, Control Center toggles, clock
- Dock with Gaussian hover magnification, running-app dots, minimized-window slot, Trash
- Window manager (`windowReducer`) — drag, 8-handle resize, traffic lights, minimize/zoom, focus z-order, cascade placement
- Overlays — Spotlight (ranked search), Launchpad, Mission Control, Control Center, Notification Center
- Desktop icons with right-click context menu → New Folder (persisted)

**Apps (11)**

| App | Highlights |
|---|---|
| Finder | Virtual FS (`src/os/fs.ts`), sidebar, breadcrumbs, grid/list views |
| Safari | Tabs, internal apple.com clone + Big Sur wiki page, 404 |
| Terminal | `help ls cd pwd cat echo clear whoami date uname open -a sudo neofetch` + ↑↓ history |
| Calculator | Big Sur dark UI, immediate execution, keyboard input |
| Notes · TextEdit | Persisted with autosave |
| Photos | Wallpaper-backed gallery + lightbox |
| Music | Playlist + simulated playback |
| Calendar | Month grid (`monthMatrix`) |
| System Preferences | Appearance (light/dark + accent), wallpapers, dock size/magnification, sound, reset |
| About This Mac | Modal |

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `⌘ Space` (`Ctrl+Space` off-Mac) | Spotlight |
| `Esc` | Close overlay |
| `F3` | Mission Control |
| `F4` | Launchpad |
| Click clock | Notification Center |
| Click ⧉ | Control Center |
| Right-click desktop | Context menu |
| Double-click title bar | Zoom |

> `⌘W` / `⌘Q` are browser-reserved — close windows with the traffic lights or menus.

## Project structure

```
public/wallpapers/   4 Big Sur wallpapers (6016×6016)
public/icons/        14 hand-drawn squircle SVGs
src/
  App.tsx            phase router (boot → lock → desktop) + desktop shell
  styles/            tokens.css (design tokens) + base / shell / apps
  os/                app registry, window reducer, contexts, virtual FS
  hooks/             useClock, useDrag, usePersistedState
  logic/             pure, unit-tested logic (calculator, terminal, spotlight, calendar)
  shell/             chrome components (MenuBar, Dock, WindowFrame, overlays…)
  apps/              the 11 apps
```

- **Design system** — CSS custom properties in `src/styles/tokens.css`; glass/vibrancy via `backdrop-filter` + translucent rgba; dark mode via `data-theme="dark"` on `<html>`.
- **Persistence** — `localStorage` under the `macos:` prefix; System Preferences → Reset wipes every `macos:*` key.
- **Testing** — Vitest in a node environment; all 184 tests are pure logic colocated with their modules (`*.test.ts`).

## Docs

- [`STATUS.md`](STATUS.md) — current build + QA board
- [`AGENTS.md`](AGENTS.md) — guidance for coding agents working in this repo

## Credits & license

- Wallpapers: 512 Pixels archive, iDownloadBlog WWDC set
- Reference: [Apple HIG — macOS](https://developer.apple.com/design/human-interface-guidelines/macos)
- MIT — educational, non-commercial. Apple trademarks belong to Apple Inc.
