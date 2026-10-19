# Athlethera: notes for Claude Code

Read `README.md` (setup, scripts, layout) and `docs/DESIGN.md` (current rules, screens, visuals) first.

@docs/PRODUCT.md

`docs/PRODUCT.md` holds the product context: the problem, the evidence so far, the guardrails, and the Floe brand
with the decisions taken on it (the app shows "Floe"; technical names keep "athlethera"). Check product and visual
changes against its guardrails.

## Commands
- `npm test` (Vitest, `TZ=Europe/Brussels`) · `npm run typecheck` · `npm run build`
- Visual checks: `npm run dev` (port 5174), then `npm run shots` (Playwright, system Chrome, four phone sizes into
  `shots/`; fails on horizontal scroll). Look at the screenshots before reporting a visual change as done.

## Conventions
- `src/game/` stays pure (no React, no DOM, no `Date.now()`: rules take `now` or a day key). Rules go there, with tests.
- TDD: write the failing test first. TypeScript is strict with no unused locals or params.
- Components stay thin; every save change goes through a `saveStore` action (one atomic `repo.update()`).
- Changing the save format: bump `STATE_VERSION` and make `migrate()` read the old version, with a test.
- Keep `docs/DESIGN.md` in sync when a rule, a screen or a visual changes (it describes the current app only).
- Code, comments, UI copy and commits in English. The owner speaks French (answer in French).
- Git: local branches, commits and merges into `main` are fine. The remote is `origin`, a private GitHub repo
  (MaxHenrotin/athlethera): never push without asking. A push to `main` deploys production on Vercel
  (https://athlethera.vercel.app), so run the tests, typecheck and build first.

## Dev server
- `npm run dev` keeps port 5174 (`strictPort`) because `npm run shots` expects it. The live app is
  https://athlethera.vercel.app. The app used to link to the Athlepolis game for its rewards; that link was removed
  (2026-10-19, with Max), and the rewards now live in the app.

## Pitfalls
- Days follow the device's local time zone. Tests pin it to Europe/Brussels through the `npm test` script; running
  `npx vitest` directly skips that and can fail around midnight or DST.
- UI tests run in jsdom (`// @vitest-environment jsdom` at the top of the file) and use fake timers for the
  countdowns (`vi.useFakeTimers({ shouldAdvanceTime: true })`). `src/test/renderApp.tsx` renders the whole app over a
  `MemoryRepository`.
- `scripts/shots.ts`: tsx compiles named functions with an `__name` helper, so callbacks passed to `page.evaluate`
  need `window.__name` defined in the page (done with `addInitScript`).
- `npm install` on a fresh checkout without `package-lock.json` crashed npm 10.8 ("Cannot read properties of null
  (reading 'edgesOut')"). The committed lockfile avoids it; keep it.
