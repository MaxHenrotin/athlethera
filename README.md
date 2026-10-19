# Athlethera (shown as Floe)

A mobile-first PWA that helps you do your physio exercises every day. You enter the exercises your physio gave you,
each one as timed sets, and the app runs the timers and the rests for you. Every exercise you see through to the end
earns a chest, up to 3 a day, which you collect in the game [Athlepolis](https://athlepolis.com) through a single
link. Each day is a floating voxel floe of ice on a Duolingo-style path, with a cube per exercise: it turns green and
snow piles up on the floe for each exercise done, while a missed day stays calm and neutral. Days with at least one
exercise grow a streak. The look follows the Floe brand (`docs/PRODUCT.md`), applied step by step.

- React 19, TypeScript, Vite, Zustand, IndexedDB (through `idb-keyval`). Installable and works offline.
- Fully local: no backend, no account, no network calls. The save stays in the browser.
- UI in English. The rules, the screens and the Athlepolis link contract are in **[docs/DESIGN.md](docs/DESIGN.md)**.

## Quick start

```bash
npm install
npm run dev            # http://localhost:5174
npm test               # unit + UI tests (Vitest, jsdom)
npm run build          # typecheck + production build (PWA) into dist/
```

Node ^20.19 or >=22.12 (Vite 8). Tests always run in `TZ=Europe/Brussels`, so day changes and DST are the same on
every machine.

The dev server always runs on port 5174 (`strictPort`), which `npm run shots` expects. After collecting chests,
Athlepolis sends players back to the live app, https://athlethera.vercel.app.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `preview` | Vite dev server / production build / serve `dist/` |
| `npm test` / `test:watch` | Vitest (node, and jsdom for the UI tests) |
| `npm run typecheck` | `tsc --noEmit` (strict, no unused locals or params) |
| `npm run shots` | Playwright screenshots of every screen on four phone sizes into `shots/`; fails if a screen scrolls sideways (needs `npm run dev` running). `SHOTS_SCHEME=dark` takes them in the dark theme |
| `npm run icons` | Regenerates the PWA icons and favicon from `public/icon.svg` |

The screenshots use the system Chrome (`/usr/bin/google-chrome`; set `CHROME_PATH` to use another one).

## Configuration

| Variable | Where | Value |
|---|---|---|
| `VITE_ATHLEPOLIS_URL` | `.env.development` | `https://athlepolis.com` (the live game, also in development) |
| | `.env.production` | `https://athlepolis.com` |

Both files are committed: they hold no secrets. Put personal overrides in `.env.development.local` (git-ignored).

## Deployment

The app is live at **https://athlethera.vercel.app** (Vercel project `athlethera`). Vercel builds it with
`npm run build` into `dist/` and redeploys production on every push to `main` of the GitHub repo
(`MaxHenrotin/athlethera`, private). There is nothing to configure: the app has no router, and the production build
reads `VITE_ATHLEPOLIS_URL` from `.env.production`.

## Project layout

```
src/
  main.tsx          entry: fonts, theme, stores, render <App/>
  app/              App shell (which screen shows), bootstrap (creates the stores)
  game/             PURE rules, no React or DOM: day keys, streak, chests and the collect link, an exercise's run,
                    the path, the exercise list. Each file has its tests next to it.
  persistence/      SaveRepository interface, migrate(), IndexedDB and in-memory implementations
  state/            Zustand stores (the save, the UI) and the React hooks to read them
  ui/               screens/ (Path, Run, Done, Exercises, ExerciseSheet, StorageError), components/ (buttons,
                    streak pill, collect link, stepper, switch, bottom nav), island.ts (each day's island),
                    theme.css (design tokens), formatters, the countdown hook
  assets/           images bundled by Vite: the wooden chest, the Floe logo (brand/), the seal (mascot/), the icons
  test/             test helpers: fixtures, renderApp (the whole app over an in-memory save)
public/             icon.svg (the logo) and the generated PWA icons
scripts/shots.ts    the Playwright screenshots
docs/DESIGN.md      the current design: rules, screens, visuals, the Athlepolis contract
docs/IDEAS.md       ideas the owner parked for later (nothing in there is built)
```

## Where to start reading

1. `docs/DESIGN.md` for what the app does.
2. `src/game/` with its tests: every rule lives there.
3. `src/state/saveStore.ts`, then `src/app/App.tsx` and the screens.
