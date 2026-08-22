# macOS Big Sur — Web Simulator

An educational, non-commercial re-creation of **macOS 11 Big Sur** in the browser. Built as a single-page **Vite + React 19 + TypeScript** app with no backend — all state lives in React contexts and `localStorage`.

> **Disclaimer:** This is an unofficial fan project for educational purposes. *Apple*, *macOS*, *Big Sur* and all related trademarks are property of Apple Inc. Wallpapers sourced from 512 Pixels / iDownloadBlog archives; icons are hand-drawn SVG recreations in the Big Sur squircle style.

## Features

- **Boot → Lock → Desktop** phase flow (Apple logo progress, blurred lock screen with live clock)
- **Menu bar** (24 px, translucent): Apple menu, active-app menus, battery / Wi-Fi / Spotlight / Control Center / clock; dropdowns and keyboard focus
- **Dock**: floating translucent pill, magnification on hover (Gaussian falloff), running-dot indicators, bounce on launch, minimized-window slot, Trash
- **Window manager**: draggable (pointer capture), 8-handle resize, traffic-light buttons (close/minimize/zoom), focus/z-index, minimize to Dock, fullscreen-zoom (green button), double-click title to zoom, clamped to viewport & min sizes
- **Wallpapers**: 4 authentic 6016×6016 Big Sur wallpapers (Day / Night / Color Day / Color Night) with brightness dimming
- **Overlays**: Spotlight (⌘ Space), Launchpad (F4), Mission Control (F3), Control Center, Notification Center (click clock)
- **Desktop**: Macintosh HD icon, right-click context menu (New Folder, Change Background…)
- **Apps (11)**:
  - **Finder** — sidebar favorites, breadcrumbs, grid/list toggle, virtual filesystem (`Macintosh HD › Users › garvit › …`), file open routing, persisted “New Folder”
  - **Safari** — tabbed fake browser with start page, internal pages (apple.com clone, Big Sur wiki), 404
  - **Terminal** — working shell (`help, ls, cd, pwd, cat, echo, clear, whoami, date, uname, open -a, sudo, neofetch` + history ↑↓)
  - **Calculator** — full Big Sur dark calc with keyboard support
  - **Notes** & **TextEdit** — persisted via `localStorage`
  - **Photos** — wallpaper-backed gallery + lightbox
  - **Music** — playlist with simulated playback
  - **Calendar** — month grid (`monthMatrix` logic)
  - **System Preferences** — Wallpaper picker, Appearance (light/dark + accent swatches), Dock size/magnify, Sound volume, About → Reset
  - **About This Mac** — Apple-menu modal
- **System**: `localStorage` persistence (`macos:*`), light/dark themes via `data-theme`, accent color, global shortcuts, appearance-aware glass effects

## Shortcuts

| Shortcut | Action |
|---|---|
| `⌘ Space` / click 🔍 | Spotlight |
| `Esc` | Close any overlay |
| `F3` | Mission Control |
| `F4` | Launchpad |
| Click clock | Notification Center |
| Click ⧉ | Control Center |
| Right-click desktop | Context menu |
| Double-click title bar | Zoom window |
| Drag title bar | Move window |
| Drag edges/corners | Resize window |

> Browser reserves `⌘ W / ⌘ Q / ⌘ T` — those are not intercepted. Use traffic lights or menus instead.

## Tech stack

- **Vite 8**, **React 19**, **TypeScript 5.9**
- Plain CSS (custom properties + `backdrop-filter` glass) — no Tailwind by design
- `@fontsource-variable/inter` (SF Pro fallback via `-apple-system`)
- **Vitest** for pure-logic unit tests (window reducer, virtual FS, calculator, terminal, calendar, spotlight, dock math)
- **oxlint**, **Playwright** (screenshots for visual QA)

## Project structure

```
public/wallpapers/{bigsur-*.jpg}   4× 6016×6016 wallpapers
public/icons/*.svg               14 squircle icons
src/
  main.tsx  App.tsx              phase router + desktop shell
  styles/{tokens,base,shell,apps}.css
  os/{types,apps,windowReducer,WindowContext,SystemContext,fs}.ts
  hooks/{useClock,usePersistedState,useDrag}.ts
  logic/{calculator,terminal,spotlight,calendar}.ts   ← unit-tested
  shell/{BootScreen,LockScreen,MenuBar,Dock,WindowFrame,Spotlight,ControlCenter,NotificationCenter}.tsx
  apps/{Finder,TerminalApp,CalculatorApp,NotesApp,TextEditApp,PhotosApp,MusicApp,CalendarApp,SafariApp,SystemPreferencesApp,Placeholder}.tsx
```

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # vite build
npm run typecheck
npm run lint
npm test         # vitest run — 184 tests
```

Wallpapers are committed as static assets; no extra download step needed.

## Tests

```bash
npx vitest run                 # all 7 test files — 184 tests
npx vitest run src/os/windowReducer.test.ts
npx vitest run src/logic/calculator.test.ts
npx vitest run src/shell/dockMath.test.ts
```

## Ports

Dev server uses Vite default **5173**. Registry-reserved ports `8000/8001/9222/46537` are never touched (see `/home/garvit/projects2/PORT-REGISTRY.md`).

## Credits

- Wallpapers: 512 Pixels default-wallpapers archive & iDownloadBlog WWDC set
- Inspiration: *windows-10-sim* (sibling project at `projects2/windows-10-sim`)
- Design reference: Apple’s [macOS Big Sur design resources](https://developer.apple.com/design/human-interface-guidelines/macos)
