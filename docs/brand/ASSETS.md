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

## Depending on open decisions (with Max)

- [x] **The ball alone**, for the reward flying to the top bar, if the reward becomes the seal's ball (in place of, or
  next to, the Athlepolis chest).
  → `src/assets/brand/floe-ball.svg` (the ball mark may be enough)
  Landed: the ball mark is the ball alone.
- [ ] **The seal on a floe**, if the path moves from voxel floes to round floes with the seal on today's.
  → `src/assets/mascot/seal-on-floe.svg`
  Not needed as a separate file: every seal already sits on its floe (the light pill under it).
