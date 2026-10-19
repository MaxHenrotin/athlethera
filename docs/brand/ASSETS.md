# Floe assets wanted

What the app still needs from the Floe design system to finish the rebrand, and where each file goes in the repo.
Export from the design system rather than redrawing by hand (see `docs/PRODUCT.md`). Tick an item off when its file
lands.

Every SVG: optimised with SVGO, no embedded raster image, no font (text turned into paths), kebab-case file name.

## Needed for the next step (logo, icon, mascot, manifest)

- [ ] **Seal, 5 states**: neutral, happy, encourage, rest, celebrate (never sad). Square viewBox, transparent
  background, no text, readable from 96 to 160 px.
  → `src/assets/mascot/seal-neutral.svg`, `seal-happy.svg`, `seal-encourage.svg`, `seal-rest.svg`,
  `seal-celebrate.svg`
  Planned for: the done screen (celebrate), the empty Exercises tab (encourage), the rest screen (rest), the storage
  error screen (encourage).
- [ ] **App icon**: 512 × 512 SVG, no margin, solid cobalt background, the ball on its floe within the central 80 %
  so the maskable version does not crop it.
  → replaces `public/icon.svg` (the source of `npm run icons`)
- [ ] **Logo**: wordmark, reverse wordmark, ball mark.
  → `src/assets/brand/floe-wordmark.svg`, `floe-wordmark-reverse.svg`, `floe-ball.svg`

## Useful to go further

- [ ] **`tokens.json` exported from the design system**: the dark theme, radii, press edge height, type scale (sizes
  and weights for Fredoka and Nunito), spacing.
  → `docs/brand/tokens.json`, replacing the current one (typed in from `docs/PRODUCT.md`; `src/ui/theme.test.ts`
  checks `theme.css` against it)
- [ ] **Component specs**: Button, StreakChip, ProgressFloe, ExerciseCard, CoachBubble, FormFeedback (sizes, states,
  colours per state, press edge).
  → `docs/brand/components.md`, screenshots in `docs/brand/specs/`
- [ ] **Icons** (optional): 24 px, rounded strokes, one colour (`currentColor`), to replace the emoji 🔥 ☕ ⏱️ 💪 🗓️ 📲
  and the ▶ ✓ + ✎ glyphs.
  → `src/assets/icons/`

## Depending on open decisions (with Max)

- [ ] **The ball alone**, for the reward flying to the top bar, if the reward becomes the seal's ball (in place of, or
  next to, the Athlepolis chest).
  → `src/assets/brand/floe-ball.svg` (the ball mark may be enough)
- [ ] **The seal on a floe**, if the path moves from voxel floes to round floes with the seal on today's.
  → `src/assets/mascot/seal-on-floe.svg`
