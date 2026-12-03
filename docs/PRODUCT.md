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
  names keep "athlethera": the repo, the package, the Vercel URL and the IndexedDB database (renaming it would lose
  every save).
- Reward (revised the same day, with Max): rewards live in the app, Duolingo-style but
  rewarding regularity, never intensity. The streak and the currency stay two different things, as in Duolingo: the
  **ball is the streak** ("keep the ball up"); the currency is open (proposal: **fish**, to buy seal costumes and
  custom balls). Plan and ideas in `docs/IDEAS.md`.
- Path: **round floes** (revised the same day): the island engine keeps each day's shape and placement, drawn as
  round SVG floes, with the seal on today's. The path is grouped in **stages** of the rehab or training: a stage is a
  stretch where the plan stays the same, so it works without AI; the physio names and explains them in their plan,
  and AI will name and explain them for players on their own (shown as coming soon).
- Seasons (Max, 2026-11-16; replaced by the themes below): the path alternated two worlds, a week each, changing on Mondays and the same for every
  player: Floe's round floes, then Athlethera's floating voxel islands (grass, trees, bushes and flowers, voxel
  clouds). A missed day is calm in both, never dead. The seal, the fish and every other reward stay the same in both.
- Themes instead of seasons (Max, 2026-12-01): for A/B testing, a switch at the top left lets each player pick the
  floes, the floating islands or a simple list without any game (no path, seal, streak, fish or rewards; the rules
  keep running underneath). The weekly alternation is gone. Without instrumentation, which theme people prefer has to
  come from asking them.
- Floes only (Max, 2026-12-03): the floating islands are gone; the path is the floes. The simple list stays as the
  control group, and its switch moved into the rules bubble (and below the list).
- Costumes and measurement (Max, 2026-12-03): fish now buy the six seal costumes in the shop (custom balls stay "soon").
  The app records each open on the device and whether an exercise followed; a player can download their data as a
  file and send it to the team after a test. Nothing is sent automatically (FADP).
- Chest (Max, 2026-12-01): an exercise done earns a chest at the top right instead of its rewards. Opening it plays
  them: the snow or plants, the fish, the ball flying to the streak. The streak itself counts at once, so a forgotten
  chest never costs one.
- Red: only for pain and safety. Missed days are neutral (a calm floe, a muted grey cross instead of a red one) and the copy
  carries no guilt ("Stop", "One exercise a day keeps your streak going.").
- AI: show where AI will plug in (creating an exercise from the physio's description, help while doing one, a
  visual of an exercise), even before it works, as "coming soon" entry points. Keep it framed as a prototype and
  pointing back to the physio (see the medical-device and FADP note above).
- Two ways to use Floe (2026-10-19): the first screen asks whether the physio set the player's exercises.
  - **Patient** (B2B2C, the primary target): the player enters the code their practice gave them and gets the plan
    the physio prepared, stage by stage, each exercise explained and pictured, and cannot change it. For now the only
    code is a demo (`FLOE-DEMO`) whose plan ships with the app: real codes, practice accounts and the physio's side
    need a backend and accounts, and the health data they carry falls under the FADP. That is a decision for the
    team (and Max), not something to build quietly.
  - **On their own** (B2C, adjacent): rehab, strength, flexibility or a habit; the app as it was, free to create
    exercises.

## Business model (hypotheses, 2026-10-19)

Nothing here is evidenced yet; each line is a hypothesis to test.

- **Patients: the practice pays** (B2B2C), per practice or per active patient. The patient never pays and never sees
  a paywall ("Free for you: your practice covers Floe."). What a practice would pay for: adherence it can see, less
  time re-explaining exercises. Test: interviews with physios on willingness to pay, and whether they would hand out
  codes.
- **Players on their own: freemium with a subscription, Floe Plus** (Duolingo-style): the daily loop stays free;
  Plus would add the AI coach, every costume, no limits. Shown as "Soon" in the shop for players on their own only.
  Test: how many open it, once there is instrumentation.
- **No ads** (recommended): in a health app they cost trust, and ad SDKs would share health-adjacent data, a problem
  under the FADP. To confirm with the team.
