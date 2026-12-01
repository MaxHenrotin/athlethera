# Athlethera (shown as Floe)

A mobile-first PWA that helps you do your physio exercises every day. A patient enters their physio's code and gets
the plan the physio prepared (a demo code for now); a player on their own enters their exercises. Each exercise runs
as timed sets or sets of reps, and the app runs the timers and the rests for you (with a pause, and a stop for pain).
Each day is an island on a Duolingo-style path
grouped in stages, with the seal on today's and a cube per exercise. A switch at the top left picks the theme. With
the floes, the islands are round floes of ice, where snow piles up for each exercise done and a missed day stays calm.
With the islands, they are floating voxel islands, which turn green and grow a tree or a bush and flowers for each
exercise done, and stay calm and bare when a day is missed. The simple list drops the game and shows today's
exercises only, so the team can test the app with and without it. Days with at least one exercise keep the streak (the seal's ball) up. The look follows the Floe
brand (`docs/PRODUCT.md`).

- React 19, TypeScript, Vite, Zustand, IndexedDB (through `idb-keyval`). Installable and works offline.
- Fully local: no backend, no account, no network calls. The save stays in the browser.
- UI in English. The rules, the screens and the visuals are in **[docs/DESIGN.md](docs/DESIGN.md)**.

## Quick start

```bash
npm install
npm run dev            # http://localhost:5174
npm test               # unit + UI tests (Vitest, jsdom)
npm run build          # typecheck + production build (PWA) into dist/
```

Node ^20.19 or >=22.12 (Vite 8). Tests always run in `TZ=Europe/Brussels`, so day changes and DST are the same on
every machine.

The dev server always runs on port 5174 (`strictPort`), which `npm run shots` expects.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `preview` | Vite dev server / production build / serve `dist/` |
| `npm test` / `test:watch` | Vitest (node, and jsdom for the UI tests) |
| `npm run typecheck` | `tsc --noEmit` (strict, no unused locals or params) |
| `npm run shots` | Playwright screenshots of every screen on four phone sizes into `shots/`; fails if a screen scrolls sideways (needs `npm run dev` running). `SHOTS_SCHEME=dark` takes them in the dark theme |
| `npm run icons` | Regenerates the PWA icons and favicon from `public/icon.svg` |

The screenshots use the system Chrome (`/usr/bin/google-chrome`; set `CHROME_PATH` to use another one).

## Deployment

The app is live at **https://athlethera.vercel.app** (Vercel project `athlethera`). Vercel builds it with
`npm run build` into `dist/` and redeploys production on every push to `main` of the GitHub repo
(`MaxHenrotin/athlethera`, private). There is nothing to configure: the app has no router and no environment variables.

## Project layout

```
src/
  main.tsx          entry: fonts, theme, stores, render <App/>
  app/              App shell (which screen shows), bootstrap (creates the stores)
  game/             PURE rules, no React or DOM: day keys, streak, today's progress, an exercise's run,
                    the path, the exercise list. Each file has its tests next to it.
  persistence/      SaveRepository interface, migrate(), IndexedDB and in-memory implementations
  state/            Zustand stores (the save, the UI) and the React hooks to read them
  ui/               screens/ (Path, Run, Done, Exercises, ExerciseSheet, StorageError), components/ (buttons,
                    streak pill, today's progress, icon, stepper, switch, bottom nav), island.ts (each day's island),
                    theme.css (design tokens), formatters, the countdown hook
  assets/           images bundled by Vite: the Floe logo (brand/), the seal (mascot/), the icons
  test/             test helpers: fixtures, renderApp (the whole app over an in-memory save)
public/             icon.svg (the logo) and the generated PWA icons
scripts/shots.ts    the Playwright screenshots
docs/DESIGN.md      the current design: rules, screens, visuals
docs/IDEAS.md       ideas the owner parked for later (nothing in there is built)
```

## Where to start reading

1. `docs/DESIGN.md` for what the app does.
2. `src/game/` with its tests: every rule lives there.
3. `src/state/saveStore.ts`, then `src/app/App.tsx` and the screens.
