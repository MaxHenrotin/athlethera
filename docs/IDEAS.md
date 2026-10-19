# Ideas for later

Things the owner liked but parked. None of them is built; `DESIGN.md` describes the app as it is.

## Voxel islands on the path

- Animals: a rabbit or a bird shows up on the islands of a long streak.
- A waterfall pours off the edge of an island once every exercise of that day is done.

## Safe exits and smaller steps (from the Floe guardrails in PRODUCT.md)

- A "Stop: it hurts" exit in a run that never counts as a failure, in the only red (`--stop`), with a short safety
  line. Today "Stop" cancels the run and it counts for nothing, like leaving the app.
- A safe minimum action when the player is tired or short of time: a shorter version of an exercise, or "later
  today", rather than nothing.

## In-app rewards, Duolingo-style (next, after the Athlepolis link was removed)

Reward showing up, never intensity. The streak and the currency are two things, as in Duolingo.

- The streak is the ball (already in the app): days in a row with at least one exercise.
- A currency (proposal: fish 🐟, the seal's food), a few per exercise done, capped per day so doing more does not
  pay more. It buys **costumes for the seal** and **custom balls** (which change how the streak looks).
- Today's goal: the plan of the day done opens a Floe chest in the app, with a bonus of fish (the bonus drawn from
  the day, so it can be tested).
- The ice block (streak freeze), bought with fish, 2 at most: a missed day is covered and its floe shows frozen.
- Streak milestones (3, 7, 14, 30... days): a short celebration with the seal and a bonus.
- Later, to test: a comeback bonus after a gap; quests.
- Not to copy: leagues and leaderboards (intensity), hearts or lives (punishment).

## Quests from the physio

The physio sets quests for a patient ("10 days of shoulder rotations this month", "try the new exercise 3 times this
week"), shown next to the app's own. Needs the physio side (accounts, sharing), so after the MVP.

## AI entry points

Show them in the app now, as "coming soon", so testers see where AI will plug in:

- **Create an exercise from the physio's words**: the physio (or the patient) describes it out loud, and AI fills in
  the name, the instruction, the sets and the times. In the exercise editor.
- **Help with an exercise**: ask the seal (CoachBubble) how to do it, while looking at it or during a rest. Answers
  stay general and point back to the physio.
- **A visual of the exercise**: AI picks or draws a picture of the movement. Likely built on a library of exercise
  illustrations in the Floe style (see `docs/brand/ASSETS.md`).
- Later: suggest a smaller step on a hard day (the safe minimum action), summarise the week for the physio.
