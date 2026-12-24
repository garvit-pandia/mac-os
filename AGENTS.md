# AGENTS.md

macOS Big Sur web simulator — single-page Vite + React 19 + TS app, plain CSS. Status board: `STATUS.md`.

## Commands

```bash
npm run dev                      # port 5175 — boot ~3s, then Enter (any password) unlocks
npm run typecheck                # tsc --noEmit
npm run lint                     # oxlint src (NOT eslint)
npm test                         # vitest run (no watch script; use `npx vitest` to watch)
npx vitest run src/logic/terminal.test.ts   # single file
npm run build && npm run preview # serve dist/
```

- Lint has one pre-existing warning (constant condition in `src/shell/LockScreen.tsx`) — intentional, don't "fix" it.
- Full check order: `typecheck` + `lint` + `test` + `build`.

## Subagents

- For delegated subagent work always use `opencode-go/deepseek-v4.1-flash#high` (DeepSeek V4.1 Flash 1214, high reasoning).
- For broad audits, spawn up to 5 subagents in parallel with disjoint file ownership.

## Testing quirks

- Vitest runs in **node** environment (`vite.config.ts`) — no jsdom/DOM. All 184 tests are pure logic (`calculator`, `terminal`, `calendar`, `spotlight`, `fs`, `windowReducer`, `dockMath`). Component/DOM tests will not run; verify UI manually or via Playwright screenshots.
- Pattern: put new logic in pure modules under `src/logic/` with a colocated `.test.ts` (vitest only picks up `src/**/*.test.*`), keep React components thin shells.

## Architecture

- `src/App.tsx` is the phase router (boot → lock → desktop) and composes the shell.
- New app checklist: add the id to `AppId` (`src/os/types.ts`), fill every `Record<AppId, …>` map in `src/os/apps.tsx` (a missed entry fails typecheck), add a component in `src/apps/` and an SVG in `public/icons/` (icon is a runtime path string — a missing file is a broken image, not a type error), and add it to `DOCK_ORDER` in `apps.tsx` or it won't show in the dock (About This Mac is intentionally excluded; Trash is a separate slot, not an AppId).
- Window state: `windowReducer` + `WindowContext`; system prefs/appearance: `SystemContext`.
- Persistence: `localStorage` keys must use the `macos:` prefix (via `usePersistedState`) — System Preferences "reset" wipes all `macos:*` keys.
- Theme is a `data-theme` attribute on `<html>`; dark mode = `[data-theme='dark']` overrides.

## Styling

- No Tailwind. Plain CSS custom properties in `src/styles/tokens.css` (+ `base/shell/apps.css`); use existing tokens instead of ad-hoc values. Glass/vibrancy = `backdrop-filter` + translucent rgba.

## Gotchas

- Dev port is **5175** (`strictPort` in `vite.config.ts`); full table in `../PORT-REGISTRY.md` — read it + run `ss -ltnp` before binding/killing ANY port.
- `docs/screenshots/*.png` is gitignored except 4 whitelisted files — new screenshots won't be committed unless whitelisted in `.gitignore`.
- `public/wallpapers/*.jpg` are 4× ~4.8MB (~19MB total, 6016×6016) — keep them out of code changes and the JS bundle lean (~353kB total today).
- tsconfig uses `verbatimModuleSyntax` + `noUnusedLocals/Parameters` + strict — type-only imports must use `import type`, and unused code fails typecheck, not just lint.
