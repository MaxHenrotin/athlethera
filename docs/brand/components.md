# Floe components

Specs exported from the Floe design system. The reference CSS is `docs/brand/components.css` (classes `fl-*`, built
on the tokens of `docs/brand/floe-tokens.json`): port the values into the app's CSS modules, do not import that file
as is (it loads Google Fonts from the network, and the app is offline-first with @fontsource).

## Shared rules

- Everything is round. No blurred shadows: pressable things sit on a solid edge and drop 4px when pressed
  (`transform: translateY(4px); box-shadow: none`, 80 ms).
- Focus: 3px solid `focus` (= `brand`) ring, 2px offset, on every interactive element.
- Minimum touch height 48px.

## Button

One primary button per screen, for the thing the screen is for. Labels: verb first, 1 to 3 words, sentence case, no
exclamation marks. `font: 800 16px/20px Nunito`, letter-spacing .01em, padding 0 24px, radius `radius-md` (16px).

| Variant | Fill | Text | Edge | Use |
|---|---|---|---|---|
| Primary | `brand` | `on-brand` | `press-brand` 0 4px 0 `brand-deep` | start or continue the exercise |
| Quiet | `surface`, 2px `line-strong` border | `ink` | `press-quiet` 0 3px 0 `line` | the way out or the alternative ("Not today", "Later") |
| Reward | `coral` | `on-coral` | `press-coral` 0 4px 0 `coral-deep` | only on celebration screens, to collect a reward |
| Stop | `surface`, 2px `stop` border | `stop` | none | always visible while an exercise runs; outline only, never filled, never animated; never counted as a failure |

Full width on phone screens (`width: 100%`). Icon 18px, gap 8px.

## StreakChip

The streak counter, top right of the Today screen. Pill (`radius-pill`), `coral-soft` fill, `coral-ink` text,
800 15px/20px, padding 6px 14px 6px 6px, gap 8px. Left: the ball (24px `coral` circle with a white highlight arc,
or `src/assets/brand/floe-ball.svg`). A missed day resets the count silently: no red, no broken ball, no sad seal.

## ProgressFloe

A rounded track: 14px high, `radius-pill`, `floe` background, filled with `brand`. Needs current and target counts
and an accessible label. The target always comes from the physio's plan, never from the app.

## ExerciseCard

`surface`, `radius-lg` (24px), 16px padding, 2px `line` border. Title in `heading` (Nunito 800 20px/26px). Shows the
exercise name, the prescription line as the physio wrote it, and the safe minimum action in an inset row (`ice`
background, `radius-md`, 12px padding, gap 12px). The minimum action is always visible.

## CoachBubble

The seal answers (AI replies, support messages). Seal image 72px on the left, bubble on `brand-soft`, `ink` text,
radius 24px 24px 24px 6px, padding 12px 16px. Max 2 short sentences. Seal state `seal-neutral` by default,
`seal-encourage` for a nudge. The seal speaks as "I" only inside this bubble. Health questions end by pointing back
to the physio.

## FormFeedback

The live cue under the rep counter, one at a time. Pill, padding 8px 16px 8px 10px, 800 15px/20px, gap 8px, always
icon + word, never colour alone. Never "wrong", "bad" or "failed".

| State | Fill | Text | When |
|---|---|---|---|
| Good | `good-soft` | `good` | form is right; show briefly, then fade |
| Adjust | `adjust-soft` | `adjust` | one concrete correction, max 4 words, body part first ("Elbow a bit higher") |
| Stop | `stop-soft` | `stop` | only on reported pain or a safety doubt |

## BarrierPicker

Shown on "Not today". Four chips: Tired (minimum version), Busy (pick a time later today), Not feeling it (the ball
reward or a message to a friend), Not set up (one prep step under 30 s). Chip: `surface`, 2px `line-strong`, pill,
700 15px, padding 8px 16px, `press-quiet`. Selected (`aria-pressed="true"`): `brand-soft` fill, `brand` border, no
edge. Never ask why twice in one day.

## Type and labels

- Fredoka 600 for `display` (48/52), `title` (30/36) and `number` (40/44, `font-variant-numeric: tabular-nums`).
  Never below 24px, never more than one line of running text.
- Nunito for the rest: `heading` 800 20/26, `body` 400 16/24, `body-strong` 700 16/24, `button` 800 16/20,
  `label` 700 13/18 +.04em (the only uppercase style, `ink-muted`), `caption` 400 13/18 `ink-muted`.

## Motion

150 to 300 ms ease-out for UI; the idle seal loops at 1.4 s (`seal-idle-animated.svg`). The ball hops when a rep or
a day is counted. Celebrations under 2 s and skippable. Nothing moves on Stop or the pain check. Reduced motion: the
seal holds still.
