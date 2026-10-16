# Athlethera design

This file describes the app as it is now. Update it whenever a rule, a screen or a visual changes.

## 1. What it is

Physio exercises only help if you do them every day, and most people stop after a week. Athlethera makes the daily
session short to start and rewarding to finish: one tap on today's node starts it, the app counts the sets and the
rest for you, and every finished day extends a visible path and a streak. The reward lives outside the app: finished
sessions earn chests in Athlepolis, a separate game where players collect real athletes (section 3).

The MVP is fully local: no backend, no account, no network calls, and one save in the browser's IndexedDB.

Not in the MVP: backend and accounts, notifications, sharing with a physio, exercise videos, per-weekday schedules,
streak freezes, sound.

## 2. Rules (`src/game/`)

### Days

- A day is the device's local calendar day (`dayKey`, `src/game/clock.ts`). Day arithmetic is calendar-only
  (`addDays`), so DST changes never skip or repeat a day.
- The path starts on the day the app was first opened (`firstDay`, written on the first load). Days before it do not
  exist for the app, so a new player never starts with missed days.

### Exercises (`exercises.ts`)

- An exercise has a name, a short instruction, a type (`reps` or `time`), a number of sets, an amount per set
  (reps, or seconds), a rest between sets in seconds, and an `active` flag.
- Limits: a name is required; sets 1 to 20; amount 1 to 999; rest 0 to 600 s; whole numbers only. Texts are
  trimmed. New exercises default to 3 sets of 10 reps with 30 s rest (30 s per set for a timed exercise).
- The list order is the session order. Exercises move one place up or down.
- A paused exercise (`active: false`) stays in the list but is left out of new sessions.
- Deleting an exercise also takes it out of a running session. Past days keep their record.

### The session (`session.ts`)

- Today's session holds every active exercise, in list order, frozen when it starts (`queue`).
- Each exercise is a series of sets, validated one at a time. A rest countdown runs between two sets of the same
  exercise (not after the last set, not between exercises), and can be skipped. A timed set has a countdown with
  start and pause; the set counts as done when it reaches zero.
- "Skip" moves to the next exercise and marks the current one as skipped. "Previous" goes back one exercise, which
  is then done again from its first set (it leaves the done and skipped lists). There is no "Previous" on the first
  exercise.
- The session ends after the last exercise is done or skipped:
  - with at least one exercise done, the day is finished: it gets a record (`days[day]`) with the exercises done,
    the ones skipped, and the chests earned;
  - with every exercise skipped, nothing is recorded (no streak, no chest) and the player can start again.
- Closing the app or the session screen keeps the progress (exercise and sets done) in the save. Opening today's
  node resumes it. Rest and timers start again from the full time on resume.
- At midnight an unfinished session is dropped: that day counts as missed. A step taken after midnight on
  yesterday's session drops it instead of finishing it.
- One session per day: once today is finished, today's node shows the recap again instead of a new session.

### Streak (`streak.ts`)

- The streak is the number of finished days in a row. It is computed from `days`; the save stores no counter.
- The streak shown today counts up to today when today is finished, otherwise up to yesterday. So it holds all day
  while today's session is still to do, and drops to 0 once a whole day is missed.

### Chests (`chests.ts`)

- Finishing the day's session earns chests based on the streak that day reaches:
  - every 30th day (30, 60, 90...): 3 chests;
  - every 7th day (7, 14, 21...): 2 chests;
  - any other day: 1 chest.
- A day never gives more than 3 chests (`MAX_CHESTS_PER_DAY`), which is also the most Athlepolis accepts per day.
- The count is decided once, when the day is finished, and stored in that day's record.

### The path (`path.ts`)

- One node per day, from `firstDay` to 7 days after today (`FUTURE_DAYS`).
- Statuses: `done` (a record exists), `missed` (a past day without one), `today`, `locked` (days to come).
- Each node carries a chest count: what a done day earned, and for today and the locked days what they would earn if
  every session until then is finished. The path shows it when it is more than 1, so upcoming streak bonuses are
  visible in advance.

## 3. The Athlepolis contract

Athlepolis (https://athlepolis.com) is an external game. Athlethera only knows the one link below and what
Athlepolis promises to do with it. The contract is owned by the project owner: do not change it without them.

### The link

```
<ATHLEPOLIS_URL>/?reward=athlethera&today=<n>
```

- `ATHLEPOLIS_URL` comes from `VITE_ATHLEPOLIS_URL`: `https://athlepolis.com` in development and in production
  (`.env.development`, `.env.production`).
- `n` is the **total** number of chests Athlethera gave **today**, an integer from 1 to 3. It is not the number of
  new chests: if today's record says 2 chests, the link says `today=2`.
- Before today's session is finished, no chest was given yet: the link is just `<ATHLEPOLIS_URL>/`, with no reward.
- It opens in the same tab: a plain link, never `target="_blank"`.
- Built by `collectUrl()` in `src/game/chests.ts`, shown by `CollectLink`.

### What Athlepolis does with it

- It opens the chests still missing: `today` minus the ones it already received from Athlethera that day, at most 3 a
  day. They are always wooden chests.
- They go to Google accounts only. A guest is asked to sign in with Google, and the chest waits for them.
- Then it shows a "Back to Athlethera" button that leads to `http://localhost:5174` (fixed for now, hence the fixed dev
  port).

### What this means for Athlethera

- The link is safe to open again: it never gives more than what is missing.
- Athlethera does not track whether chests were collected. There is no "collected" state in the save.
- If something fails on the Athlepolis side (lost connection, Google sign-in cancelled), the player taps the same
  button again.
- The "Chests earned today" button is always in the path's top bar, and on the end screen. It shows the chests
  earned today out of the most today can give (`0/2` before a 7th day's session, `2/2` after it).

## 4. Screens

There is no router. `uiStore` holds the tab (`path` or `exercises`), the overlay (`session`, `end` or none) and the
exercise being edited. An overlay replaces the tabs and the bottom bar.

- **Path** (home tab): a top bar with the streak pill (🔥 and the number) on the left and, on the right, the
  "Chests earned today" button (wooden chest, text, earned/max) that links to Athlepolis. Below it, the
  vertical path of day nodes, scrolled so today is centred on open. Today's node is the only button; its speech bubble
  says what a tap does:
  - START: starts today's session;
  - RESUME: a session is running;
  - ADD EXERCISES: no active exercise, so the tap opens the Exercises tab;
  - no bubble once today is finished: the tap shows the end screen again.
- **Exercises** (second tab): "My exercises" with an "+ Add" button and a card per exercise: name, summary ("3 sets of
  10 reps, 30 s rest"), instruction (two lines at most), an "In sessions / Paused" switch, ↑ and ↓ to reorder, ✎ to
  edit. The empty state explains what to add and has the Add button.
- **Exercise editor** (modal sheet): name, instruction, a Reps/Time toggle, steppers for sets, reps or seconds per set
  (steps of 1 or 5) and rest (steps of 5), Save, and Delete for an existing exercise (asks first: "Delete X?", Cancel
  or "Yes, delete"). Errors show under the fields. Escape or a tap outside closes it.
- **Session** (overlay): a close button (progress is kept), a progress bar (exercises and sets done), "Exercise 2 of
  4", the name, the instruction card, one dot per set (done, current, to do) and "Set 2 of 3", then:
  - reps: the number of reps in large type and a green "Set done" button;
  - time: a countdown ring and a "Start timer" / "Pause timer" button.

  "← Previous" and "Skip →" sit at the bottom. During a rest the whole screen turns deep green with "Rest", a
  countdown ring, "Next: set 3 of 3" and "Skip rest". The phone vibrates (where supported) when a timer or a rest ends.
- **End** (overlay): "Session complete!", the streak pill, the wooden chest dropping in with ×n, "You earned 2 chests"
  and the bonus reason ("7-day streak bonus"), the "Chests earned today" button, a line explaining that tapping it
  again is safe, the recap list (✓ done, – skipped), and "Back to path". With every exercise skipped it says "No exercise
  done" instead, with "Try again" and "Back to path".
- **Storage error**: shown when the save cannot be read or written, or was written by a newer version; a Reload button.

## 5. Visual direction

- Chunky game UI: 3 px ink outlines (`--ink`), solid bottom shadows that press down on tap, Lilita One for titles
  and Nunito for text, both bundled with `@fontsource` for offline use. Tokens are in `src/ui/theme.css`, shared
  button and card styles in `src/ui/components/chunky.module.css`.
- Colours: a mint meadow (`--mint #58c9a8`, also the PWA theme colour) behind the path and the end screen, paper
  (`--paper`) behind the lists and the session, leaf green (`--leaf`) for done and the "Set done" button, sun yellow
  (`--sun`) for today and the main buttons, stone grey (`--stone`) for missed days, deep green (`--mint-deep`) for the
  trail and the rest screen.
- The path is the memorable part. Nodes sit on a wide translucent trail with green dots, swaying left and right in a
  snake. Done days are glossy green with a check, missed days are smaller grey stones with a cross, locked days are
  translucent with a padlock. Today is bigger, yellow, with a pulsing halo and a bobbing speech bubble. Day names sit
  on the side facing the middle; a bonus chest (×2, ×3) sits on the outer side. A "You started here" tag marks the top.
- The wooden chest image (`src/assets/chest-wood.webp`) is the one Athlepolis uses for the chests it opens, so the
  player recognises it there.
- Layout: portrait phones first, 360 px wide and up; the path column is 300 px and centred, so wider screens just get
  more meadow. Safe areas (notch, home bar) are respected. Motion is limited to today's node, the chest drop and
  button presses, and `prefers-reduced-motion` turns it off.
- Every visual change is checked with `npm run shots` (360×640, 375×667, 390×844, 430×932), which also fails on
  horizontal scroll.

## 6. Architecture

- `src/game/` is pure TypeScript (no React, no DOM) and holds every rule, with its tests next to it. Functions take
  the save and return a new one; the time comes in as a parameter (`now`), never from `Date.now()` inside a rule.
- `src/persistence/`: `SaveRepository` has `load()` and `update(fn)`, an atomic read-modify-write. `IndexedDbRepository`
  (database `athlethera`, store `kv`, key `state`) runs it in one IndexedDB transaction; `MemoryRepository` is for tests.
  A read error rejects: it must never look like an empty save, or the next write would wipe the real one.
- `src/state/saveStore.ts` wraps the repository: every action is one `update()`, and a failed read or write switches
  the app to the storage error screen. `uiStore` holds navigation only.
- Components stay thin: they read the stores through `useSave`, `useUi` and `useToday` (the day key, re-read every
  30 s so the app turns over at midnight) and call store actions.

### Save format (version 1)

```ts
{
  version: 1,
  exercises: Exercise[],               // list order = session order
  days: Record<'YYYY-MM-DD', { finishedAt, chests, done: string[], skipped: string[] }>,
  firstDay: 'YYYY-MM-DD' | null,       // set on the first load
  session: { day, queue, index, setsDone, done, skipped } | null,
}
```

`migrate()` (`src/persistence/repository.ts`) checks every stored value and drops what it cannot read (a fresh save
if nothing is left). A save with a higher version throws `UnsupportedSaveVersionError` and is never overwritten. A
format change bumps `STATE_VERSION` and teaches `migrate()` to read the previous version.
