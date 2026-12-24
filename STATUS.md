# Status — macOS Big Sur Simulator

**Last updated:** 2026-08-23 `0af247a`  
**Head:** `0af247a feat: harden menubar + Control Center to 9.15/10 — SF Symbols, vibrancy, sliders` (prev `03e6e0e` 7/10)  
**Workspace:** `projects2/mac-os-simulator` — dev `http://localhost:5175` (Vite 5175, `npm run dev`)  
**Plan:** `docs/superpowers/plans/2026-08-22-macos-big-sur-simulator.md` (19 tasks, all done)  
**Stack:** Vite 8 · React 19 · TS 5.9 · plain CSS tokens · Vitest · Playwright · oxlint

## Current build

| Check | Result |
|-------|--------|
| `tsc --noEmit` | clean |
| `vite build` | 53 modules — `index-BafeCGWQ.css 23.55kB` / `index-CuHQE-gJ.js 353.39kB` (gzip 5.60/97kB) |
| `vitest run` | 7 files — **184/184 passing** (windowReducer, fs, calculator, terminal, calendar, spotlight, dockMath) |
| `oxlint src` | 1 warning only (`LockScreen.tsx:28` constant condition — intentional) |
| Playwright hover/click | **22/22 PASS** at `1920x1080` & `1280x720` (apple, File/Edit/View/Window/Help, battery, wifi, spotlight, CC, clock — active/dropdown/panel + Esc/close) |
| Vision QA | **mimo-v2.5 9.0/10** · **Spark 9.15/10 PASS** vs Big Sur 11 — `/tmp/mac_desktop_1920x1080.png` `/tmp/mac_cc_1920x1080.png` |

## Task board (19/19 done)

- [x] **0 Scaffold** — Vite React-TS, Inter, vitest/oxlint
- [x] **1 Assets** — 4× 6016×6016 wallpapers (`public/wallpapers/`) + 14 squircle SVGs (`public/icons/`)
- [x] **2 Tokens/boot/lock** — `tokens.css/base.css`, `BootScreen` 2.8s, `LockScreen` blur 30px + live clock
- [x] **3 SystemContext** — `SystemState` + `localStorage macos:*` + `data-theme`
- [x] **4 Window manager (TDD)** — `windowReducer` OPEN/CLOSE/FOCUS/MINIMIZE/MAXIMIZE/MOVE/RESIZE, `WindowContext`
- [x] **5 Window chrome** — traffic lights, pointer-drag, 8 handles, shadows `tokens.css:23`
- [x] **6 MenuBar** — Apple inline SVG `MenuBar.tsx:9`, SF Symbols battery 24×12 87% `MenuBar.tsx:20`, wifi 3 arcs 1.15 `MenuBar.tsx:39`, spotlight 14px `MenuBar.tsx:49`, CC toggles `MenuBar.tsx:58`, clock time-only `useClock.ts:9`, gaps 14/16 `shell.css:176`, vibrancy `rgba(242,242,247,0.72)` `blur(24px) saturate(180%)`
- [x] **7 Dock** — Gaussian `scale(d)=1+0.62·exp(-d²/2·72²)`, bounce, running dots, `rgba(255,255,255,0.62)` blur
- [x] **8 Registry** — `APP_REGISTRY` 11 apps, cascade `×24`, single `openApp`
- [x] **9 Finder + FS** — `fs.ts` virtual tree, Finder grid/list/breadcrumb
- [x] **10 Terminal (TDD)** — `terminal.ts` parser, 184 tests cover `help ls cd pwd cat echo clear whoami date uname open -a sudo`
- [x] **11 Calculator (TDD)** — `calculator.ts` immediate-exec, Big Sur dark UI
- [x] **12 Notes + TextEdit** — persisted, autosave
- [x] **13 Photos/Music/Calendar** — `monthMatrix`, viewer, playback timer
- [x] **14 Safari** — tabs, internal apple.com/wiki pages
- [x] **15 Overlays** — Spotlight ranking, Launchpad 7-col, Mission Control cards
- [x] **16 CC + NC** — CC: `ControlCenter.tsx:1` no title/X/Close, `320→340px` `16px` `rgba(255,255,255,0.88)` `blur(32px)` `0 18px 60px`, tiles `0.06/#007aff`, sliders `4px/16px` white thumb, Now Playing `48×48` `4px`. NC: date/weather/mini-calendar/notifications
- [x] **17 Desktop/polish** — `DesktopIcons`, context menu, hotkeys (⌘Space/F3/F4/Esc)
- [x] **18 System Preferences** — Appearance/Wallpaper/Dock/Sound/About, dark audit
- [x] **19 QA/docs** — screenshots at `1920x1080`/`1280x720` (boot/lock/desktop/finder/multi/spotlight/CC/NC/hover), `0af247a` 9.15/10, this doc + README

## Visual QA — what 9.15 means

**Priority Fix Order (handoff) all cleared:** 1) CC X/Close/title removed ✅ 2) vibrancy `blur(32px) saturate(180%)` `rgba(255,255,255,0.88)` `0 18px 60px` ✅ 3) slider thumbs `16px` white shadow track `4px` ✅ 4) SF Symbols battery/wifi/spotlight/CC ✅ 5) inactive tile `0.06` / Now Playing `48×48` `4px` ✅ 6) clock time-only spacing `14-16px` Apple inline ✅ 7) dock `0.62` spacing/font fine-tune ✅

Spark harsh residuals <1.5px / 0.04 alpha — ship-ready.

## Known limitations (declared)

- Mission Control = snapshot cards, not live-scaled DOM
- Safari = internal pages only (iframes blocked)
- Chime omitted v1
- ⌘W/⌘Q intercepted by browser — use traffic lights/menus (documented)
- Vision MCP disabled — using native mimo-v2.5 (fast) + Spark 1.2 (judge) per Go plan

## Next steps (optional)

- Lighthouse + a11y audit (focus ring, aria)
- E2E Playwright suite checked in (`tests/e2e/`)
- Deploy preview (Vercel/Netlify) — `npm run build` → `dist/`
- Optional Tahoe refraction experiment (separate branch)

## How to run

```bash
npm install
npm run dev      # http://localhost:5175 — wait 3.5s boot, Enter to unlock
npm run build && npm run preview
npm test         # 184 tests
npm run typecheck && npm run lint
```

## References

- Plan: `docs/superpowers/plans/2026-08-22-macos-big-sur-simulator.md`
- Handoff: `/tmp/opencode/handoff-macos-big-sur-2026-08-22.md`
- Screenshots: `/tmp/mac_desktop_1920x1080.png` `/tmp/mac_cc_1920x1080.png` `/tmp/mac_after_*`
- Vision reports: `/tmp/vision_final_spark.md` `/tmp/vision_after_mimo.md`
