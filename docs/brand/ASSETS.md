# Floe assets wanted

What the app still needs from the Floe design system to finish the rebrand, and where each file goes in the repo.
Export from the design system rather than redrawing by hand (see `docs/PRODUCT.md`). Tick an item off when its file
lands.

Every SVG: optimised with SVGO, no embedded raster image, no font (text turned into paths), kebab-case file name.

## Needed for the next step (logo, icon, mascot, manifest)

- [x] **Seal, 5 states**: neutral, happy, encourage, rest, celebrate (never sad). Square viewBox, transparent
  background, no text, readable from 96 to 160 px.
  → `src/assets/mascot/seal-neutral.svg`, `seal-happy.svg`, `seal-encourage.svg`, `seal-rest.svg`,
  `seal-celebrate.svg`
  Planned for: the done screen (celebrate), the empty Exercises tab (encourage), the rest screen (rest), the storage
  error screen (encourage).
  Landed, square viewBox (`30 -5 220 220`, same for every state so they line up), each seal on its floe. Bonus:
  `seal-idle-animated.svg` (neutral seal, 1.4 s bob, ball hop and blink in CSS inside the SVG, still under reduced
  motion).
- [x] **App icon**: 512 × 512 SVG, no margin, solid cobalt background, the ball on its floe within the central 80 %
  so the maskable version does not crop it.
  → replaces `public/icon.svg` (the source of `npm run icons`)
  Landed, full bleed (no rounded corners), the ball and floe inside the maskable safe circle. Still to do in code:
  set the `background` of `pwa-assets.config.ts` to `#2D5BFF` (it is still the old sky `#8fd6ff`), then
  `npm run icons` to regenerate the PNGs and the favicon.
- [x] **Logo**: wordmark, reverse wordmark, ball mark.
  → `src/assets/brand/floe-wordmark.svg`, `floe-wordmark-reverse.svg`, `floe-ball.svg`

## Useful to go further

- [x] **`tokens.json` exported from the design system**: the dark theme, radii, press edge height, type scale (sizes
  and weights for Fredoka and Nunito), spacing.
  → `docs/brand/tokens.json`, replacing the current one (typed in from `docs/PRODUCT.md`; `src/ui/theme.test.ts`
  checks `theme.css` against it)
  Landed as `docs/brand/floe-tokens.json` (the design system's own format: light and dark values, `line`,
  `line-strong`, `on-brand`, `coral-deep`, `on-coral`, the three `-soft` feedback fills, type scale, spacing, the
  three press edges). Folded in: `floe-tokens.json` is now the only token file, `theme.css` holds its light and dark
  values and `theme.test.ts` checks them; the typed-in `tokens.json` is gone.
- [x] **Component specs**: Button, StreakChip, ProgressFloe, ExerciseCard, CoachBubble, FormFeedback (sizes, states,
  colours per state, press edge).
  → `docs/brand/components.md`, screenshots in `docs/brand/specs/`
  Landed: `components.md`, with the reference CSS in `docs/brand/components.css` (no screenshots: the CSS gives the
  exact values).
- [x] **Icons** (optional): 24 px, rounded strokes, one colour (`currentColor`), to replace the emoji 🔥 ☕ ⏱️ 💪 🗓️ 📲
  and the ▶ ✓ + ✎ glyphs.
  → `src/assets/icons/`
  Landed: `streak` (the ball, for 🔥), `rest` (☕), `timer` (⏱️), `exercise` (💪), `calendar` (🗓️), `install` (📲),
  `play` (▶, filled), `check` (✓), `plus` (+), `edit` (✎), and `stop` for the Stop button. Stroke 2, `currentColor`:
  colour them with CSS `color`. The streak keeps its coral ball in the StreakChip (`floe-ball.svg`).

## Done since

- [x] **The ball alone**: `src/assets/brand/floe-ball.svg` (the ball mark). It is the streak's ball, and it flies from
  the exercise's cube to the streak when the streak goes up (the Athlepolis chest is gone).
- [x] **The seal on a floe**: not needed as a separate file, every seal already sits on its floe.

## Next wave: in-app rewards (see `docs/IDEAS.md`)

The currency is still to be named (proposal: fish). Same rules as above: SVG, SVGO, no raster, kebab-case. Reward
art uses coral (rewards only).

- [x] **Currency icon** (fish): a 24 px icon in the icon set, and a coloured version for counters and rewards.
  → `src/assets/icons/fish.svg` (stroke 2, `currentColor`), `src/assets/brand/fish.svg` (coloured, square viewBox)
  Landed: the coloured fish is coral with the ball's white highlight, viewBox `0 0 120 120`.
- [x] **Floe chest**, closed and open (the bonus for today's goal), in the brand style, not the old wooden chest.
  → `src/assets/brand/chest-closed.svg`, `chest-open.svg` (same square viewBox, so they swap in place)
  Landed: coral chest on a floe, the open one shows two balls inside. ViewBox `0 0 120 120` for both.
- [x] **Ice block** (the streak freeze): an item for the shop, and an icon for a covered day on the path.
  → `src/assets/brand/ice-block.svg`, `src/assets/icons/freeze.svg`
  Landed: an ice cube on a floe (`0 0 120 120`), and a snowflake icon for the covered day.
- [x] **Seal costumes**, to buy with the currency: each one a transparent overlay drawn on the seal's own viewBox
  (`30 -5 220 220`) so it sits right on every state (hats, scarf, goggles, a swim cap, a medal...). Start with 4 to 6.
  → `src/assets/mascot/costumes/<name>.svg`, plus a 96 px shop thumbnail each (`<name>-thumb.svg`)
  Landed, 6: `scarf`, `bow-tie`, `medal`, `goggles`, `swim-cap`, `sweatband`. On `seal-rest` the head is 12px lower:
  shift the head costumes with `translate(0 12)` (see `costumes/README.md`).
- [x] **Custom balls**, to buy: variants of the ball mark on its viewBox (`0 0 120 120`), keeping the white highlight
  arc (stripes, a beach ball, gold for a long streak...). Start with 4 to 6.
  → `src/assets/brand/balls/<name>.svg`
  Landed, 6: `striped`, `beach`, `gold`, `ice`, `cobalt`, `tennis`.
- [x] **Streak milestones** (3, 7, 14, 30, 50, 100 days): a badge per milestone, or one badge with room for the number.
  → `src/assets/brand/milestones/`
  Landed: one badge with room for the number (`milestone-badge.svg`, coral) and a gold one for 100 days; the app
  writes the number in the centre (see `milestones/README.md`).

## Next wave: AI entry points ("coming soon" for now)

- [x] **AI icon**: 24 px, stroke 2, `currentColor` (a sparkle or similar), used on every AI entry point.
  → `src/assets/icons/ai.svg`
- [x] **Microphone icon**, for "describe the exercise out loud".
  → `src/assets/icons/mic.svg`
- [x] **Seal for the AI coach**: a thinking or listening state (still never sad), for the CoachBubble and the
  "coming soon" sheet.
  → `src/assets/mascot/seal-thinking.svg`
  Landed: eyes up, flipper on the chin, the ball resting beside it, a small bubble with three dots. Same viewBox as the
  other states.
- [x] **Exercise illustration library**, the reserve the AI picks from (and the fallback when there is no visual): one
  flat illustration per common home physio exercise, in the Floe style, same framing and viewBox for all, a neutral
  figure (not the seal). Start with about 20: glute bridge, clamshell, side plank, plank, calf raise, heel slide,
  straight leg raise, wall sit, squat, lunge, bird dog, cat-cow, dead bug, shoulder external rotation with a band,
  shoulder pendulum, wall push-up, chin tuck, hamstring stretch, quad stretch, ankle circles.
  → `src/assets/exercises/<exercise>.svg`, with a short `src/assets/exercises/README.md` listing them and the body
  area each one covers
  Landed, the 20 listed: a flat figure in `ink-muted` (far limbs lighter), props in `brand-soft`, the movement in
  `brand` arrows, viewBox `0 0 240 240`. A first pass: worth a check by the team's physio contacts.

## Later: quests from the physio

- [x] **Quest icon** (a flag or a clipboard), 24 px, `currentColor`, and a "set by your physio" badge.
  → `src/assets/icons/quest.svg`, `src/assets/brand/physio-badge.svg`
  Landed: a flag icon, and a cobalt badge with a clipboard and a check (the app writes "Set by your physio" next to it).
