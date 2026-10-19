# Product and brand context

Why the app exists, what the team has learned so far, and where the brand is heading. `docs/DESIGN.md` describes the
app as it is now; this file describes the context around it. When the two disagree, DESIGN.md is the truth about the
code, and the gap is a decision for the team, not something to fix silently.

## Course and team

- EPFL CS-500 AI Product Management (MA3, autumn 2026), Group 12. 14 weeks: Discovery (W1-5, done), Development
  (W6-10, now), Delivery (W11-13), Demo Day (W14).
- Team: Adrien Buttier (product, branding), Max Henrotin (MVP code and interaction logic, repo owner), Meixi "Mecy"
  Chen, Niccholas Reiz, Qing "Queenie" Chen, Riccardo Lussana.
- Graded on evidence discipline more than polish: the app is a build-to-learn tool. A feature is worth building when
  it lets the team test a hypothesis with real users.

## Problem

- Low adherence to home physiotherapy exercises (about 35% adhere). Interviewees miss 80-95% of sessions when busy.
- It is an execution gap, not a knowledge gap: people know why it matters and intend to do it, but fail to start or
  to resume. The real cost of a "10 min" exercise is larger (changing, space, rescheduling).
- Target: people with a recurring, predefined home routine. Primary: physio patients. Adjacent: people who want a
  regular stretching or exercise habit.
- The physio is the authority and the distribution channel (B2B2C first, B2C later). The app never prescribes and
  never replaces a prescription.

## Evidence so far

- A3 (6 interviews): 5/6 had a modifiable barrier. Hypothesis H1 supported.
- A4 (proxy test): barrier-matched support 7/7 symbolic starts vs generic reminder 4/7.
- A5 (field test of a web tool, 6 participants): 8 of 10 due opportunities never opened, 1 real action. H2
  (barrier-matched support beats a generic reminder) inconclusive. **Activation and return are the bottleneck**, which
  is why the MVP is a Duolingo-style daily loop.
- Next test success criteria: at least 4/6 participants return on 2+ days, at least 50% of opens lead to a real
  action, median perceived burden at most 2/5. Instrumentation that measures these is worth more than polish.

## Product principles (guardrails)

- "Duolingo's energy without the guilt": reward showing up, not intensity.
- Pain and safety exits are never failures. A Stop control is always reachable. Missed days use neutral language.
- Safe minimum action: when the user is tired, busy, unmotivated or unprepared, offer a smaller step (minimum
  version, later today, a reward or a message to a friend, one prep step under 30 s) rather than nothing.
- App copy in English.

## Ideas not yet evidenced (treat as hypotheses)

- Camera-based technique guidance (pose estimation) and Q&A. Correcting rehab exercises edges toward a medical
  device (Swiss MedDO / EU MDR), and health data falls under the FADP: keep anything like this clearly framed as a
  prototype, local-first.
- Community and social features: in tension with "reward showing up, not intensity" (no intensity leaderboards).

## Brand: Floe (being applied, branch `feat/floe-brand`)

The team's brand work happened after the MVP was built. It is being applied step by step on `feat/floe-brand`:
tokens, type, components and screens are done; logo, app icon and mascot come next. `docs/DESIGN.md` says what is
in the code. The decisions below were taken on 2026-10-19.

- Name: **Floe**. Mascot: a seal (no name yet) with states neutral, happy, encourage, rest (never
  sad), celebrate. The reward is the seal's ball.
- Logo: lowercase "floe" in Fredoka SemiBold, the o replaced by a coral ball, on a floe bar. Variants: wordmark,
  reverse, app icon (ball on a floe on a cobalt square), ball mark.
- Type: Fredoka (display, titles, numbers) + Nunito (everything else; already in the app).
- Shape: everything round (radius 10 / 16 / 24 / pill), no blurry shadows, a solid "press" edge under buttons.
- Palette "Océan" (light theme; a dark theme exists in the design system):

| Token | Hex | Use |
|---|---|---|
| ice | #EAF4FB | page background |
| surface | #FFFFFF | cards |
| floe | #CFE6F7 | soft fills |
| ink | #0E2A47 | text |
| ink-muted | #3B5673 | secondary text |
| brand | #2D5BFF | primary actions |
| brand-deep | #1A3FCC | press edge, pressed state |
| brand-soft | #DCE5FF | soft brand fills |
| coral | #FF6B57 | **rewards only** |
| coral-soft | #FFE3DE | reward backgrounds |
| coral-ink | #8A2416 | text on coral-soft |
| good | #0A7360 | positive feedback |
| adjust | #8F4E00 | "adjust" feedback |
| stop | #C42B2B | the only red: pain and safety |

- Source of truth: the Floe design system artifact (tokens, logos, mascot SVGs, components such as Button,
  StreakChip, ProgressFloe, FormFeedback, BarrierPicker, ExerciseCard, CoachBubble). Ask Adrien for exported assets
  rather than recreating logos or the mascot by hand.

### Decisions (2026-10-19)

- Name: the app is **Floe** wherever a player sees it (the UI, the page title, the PWA manifest, the icons). Technical
  names keep "athlethera": the repo, the package, the Vercel URL, the IndexedDB database (renaming it would lose every
  save) and the `reward=athlethera` parameter of the Athlepolis link. Athlepolis's "Back to Athlethera" button is on
  their side: ask Max to rename it "Back to Floe".
- Reward (revised the same day, with Max): the **Athlepolis link is removed**: it was a separate app, with its own
  sign-in, for a reward that had little to do with the habit. Rewards live in the app instead, Duolingo-style but
  rewarding regularity, never intensity. The streak and the currency stay two different things, as in Duolingo: the
  **ball is the streak** ("keep the ball up"); the currency is open (proposal: **fish**, to buy seal costumes and
  custom balls). Plan and ideas in `docs/IDEAS.md`.
- Path: **voxel floes** for now: the island engine stays, coloured as ice, with snow piling up instead of trees.
  Round floes with the seal can come later.
- Red: only for pain and safety. Missed days are neutral (a calm floe, a dot instead of a red cross) and the copy
  carries no guilt ("Stop", "One exercise a day keeps your streak going.").
- AI: show where AI will plug in (creating an exercise from the physio's description, help while doing one, a
  visual of an exercise), even before it works, as "coming soon" entry points. Keep it framed as a prototype and
  pointing back to the physio (see the medical-device and FADP note above).
