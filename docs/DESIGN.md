# Floe design

The app shows itself as **Floe**. The repo, the package, the Vercel URL and the IndexedDB database keep the name
"athlethera"; so does the code where it names the app.

This file describes the app as it is now. Update it whenever a rule, a screen or a visual changes.

## 1. What it is

Physio exercises only help if you do them every day, and most people stop after a week. Floe makes each
exercise easy to start and worth finishing. An exercise is timed or counted in reps: you start it, the app plays the
sets and the rests on its own, and you do your reps until each set ends (or you tap Done). You can pause, finish a
set early, or stop because of pain, which counts too. Each day with an exercise done extends a visible path and a
streak. The rewards live in the app: snow or plants on the day's island, fish, and the streak, kept up like the seal's
ball.

There are two ways to use it, chosen on the first screen. A **patient** whose physio set their exercises enters the
practice's code and gets that plan, stage by stage, with each exercise explained and pictured; they cannot change it.
A player **on their own** (rehab, strength, flexibility, a habit) creates their exercises freely. The practice pays
for its patients; players on their own will get a subscription, Floe Plus (see `docs/PRODUCT.md`).

The MVP is fully local: no backend, no account, no network calls, and one save in the browser's IndexedDB. The
physio's plan comes from a demo code whose plan ships with the app (`FLOE-DEMO`); real codes and practice accounts
need a backend.

Not in the MVP: backend and accounts, the physio's side, notifications, exercise videos, per-weekday schedules,
sound.

## 2. Rules (`src/game/`)

### Days

- A day is the device's local calendar day (`dayKey`, `src/game/clock.ts`). Day arithmetic is calendar-only
  (`addDays`), so DST changes never skip or repeat a day.
- The path starts on the day the app was first opened (`firstDay`, written on the first load). Days before it do not
  exist for the app, so a new player never starts with missed days.

### Starting (`start.ts`)

- Until the player chooses how they use the app (`mode` null), the app shows the welcome screen only.
- On their own (`startSolo`): `mode` 'solo' and the goal they picked (`rehab`, `strength`, `mobility` or `habit`),
  nothing planned.
- A patient (`findPlan`, `startPlan`): the code is read loosely (case, spaces and dashes aside); the only one is the
  demo code (`DEMO_CODE`). Its plan has stages, each starting a number of days after the first (0, 7, 14) with its
  exercises, a name and the physio's note. From today, each stage's exercises go on the days it covers (one
  schedule entry per stage), its name and note in `stageNotes` under its first day. The exercises are `prescribed`
  (a patient cannot add, edit, pause or delete) and carry an `illustration` from the exercise library; one kept
  across stages stays one exercise. `mode` becomes 'patient', with the physio's name and practice.

### Exercises (`exercises.ts`, `schedule.ts`)

- An exercise has a name, a short instruction, a number of sets and a rest between sets in seconds. It is either
  timed, with a length per set in seconds (the player does as many good reps as they can in each set), or counted in
  reps, with a number of reps per set (`reps`, its `seconds` then 0). Exercises saved before reps existed are timed.
- Limits: a name is required; sets 1 to 20; seconds per set 1 to 999, or reps per set 1 to 999; rest 0 to 600 s;
  whole numbers only. Texts are trimmed. New exercises default to timed, 3 sets of 30 s with 30 s rest (10 reps per
  set in reps).
- A timed run lasts 2 min at least, sets and rests together (`MIN_EXERCISE_SECONDS`), so a day in the streak takes a
  couple of minutes in the app: "2 min at least in all." Exercises saved before this rule still run as they are, but
  saving a change to one asks for the 2 min. How long reps take is up to the player, so an exercise counted in reps has
  no such rule.
- An exercise never changes once saved. Changing its settings saves a new version that replaces it in the list; past
  days keep the version they had. A version knows the one it replaced (`replaces`) and keeps the date the exercise
  was first added (`addedAt`).
- Each day has its exercises (`schedule`): the save keeps an entry each time they change, and a day gets the entry
  with the latest key on or before it (`exercisesOn`). So past days keep the exercises they had, missed ones
  included.
- Each exercise is planned with two switches (`Plan`, `setPlan`): on today's island, and on the islands of the next
  days. "Next days" always changes freely. "Today" can always come on, except for a new version of an exercise
  already done today (it would count twice, `canJoinToday`). It can only go off for an exercise put on today
  today and not done yet (`canLeaveToday`): what was planned before today stays on today.
- To tell the two apart, the save keeps today's exercises as they stood before the first change made today
  (`planned`). A new version of an exercise that was planned counts as planned too, so editing it then switching it
  off cannot get around the rule.
- A new version takes the old one's place on the next days, and today too unless the old one is already done today.
  Changing only the switches saves no new version.
- A day has 7 exercises at most (`MAX_ACTIVE_EXERCISES`), today and every day to come. A change that would break
  that is refused: "7 active exercises at most."
- Deleting an exercise takes it out of the list and of the next days; past days keep it, and so does today unless it
  may leave today (`removeExercise`).
- The Exercises tab lists the exercises of the next days, newest first, then the others (`exerciseList`).

### A run (`run.ts`)

- There is no session. Each day, the player does the exercises they want, in any order, each one on its own, from
  the path.
- A run of an exercise is a fixed series of steps (`phases`): 3 s to get ready (`READY_SECONDS`), then every set, with
  a rest between two sets (none when the rest is 0 s). They play back to back. A timed set is a countdown; a set
  counted in reps has none and waits for the player to tap Done. Rests are always timed. There is no going back.
- The player can pause at any step and resume where they paused. They can finish a timed set early: the rest of its
  time is skipped and the run goes on to the rest (or ends after the last set), without being cancelled.
- Leaving the app (another app or tab, a locked screen) changes nothing: the countdowns keep their time, measured on
  the clock, and the run is where the time says when the player comes back.
- A run ends in one of three ways:
  - the last set ends (its countdown reaches zero, it is finished early, or Done is tapped);
  - the player stops because of pain: it counts like a finished run, and the day's record remembers it (`pain`);
  - the player gives up ("Stop"): the run is cancelled and counts for nothing. Exercises validated before stay
    validated.
- A finished run, or one stopped because of pain, counts only when it was started from today's island on an exercise
  of today not yet validated (`runOutcome`): the exercise is validated for today (`validateExercise`). Any other run
  (an exercise already done today, or one from another day, even if the same exercise is also on today) can be done
  but changes nothing.
- A run lives only on screen; the save holds no running state. Reloading or closing the page during a run loses it.
- A day's record (`days[day]`) is created by its first validated exercise. It lists the exercises validated that day,
  each once, whether the day's goal was reached, and which of them were stopped because of pain.

### Streak (`streak.ts`)

- The streak is the number of days in a row with at least one exercise validated. It is computed from `days`; the
  save stores no counter.
- The streak shown today counts up to today once an exercise is validated today, otherwise up to yesterday. So it
  holds all day while nothing is validated yet, and drops to 0 once a whole day is missed.

### Today's progress (`progress.ts`)

- Today's "done/total" (`todayProgress`): the exercises validated today, out of today's exercises plus any validated
  today without being one of them.

### Fish, today's goal and the chest (`fish.ts`, `chest.ts`)

- Fish are the currency, apart from the streak (the streak is the ball). They reward showing up, not doing more.
- Each exercise validated pays 10 fish (`FISH_PER_EXERCISE`), for the first 3 of a day only (`PAID_EXERCISES_PER_DAY`).
- Today's goal is reached when every exercise of the day is done (`goalReached`, from `todayProgress`). The
  exercise that reaches it also earns the goal's bonus: 15, 20, 25 or 30 fish, drawn from the day (`goalBonus`), so the
  same every time. A day's goal pays once (`goal` in its record), even if an exercise joins the day afterwards.
- What an exercise earns goes into the chest (`chest` in the save, one `Reward` per exercise: its day, whether it was
  the day's first, its fish, the goal's bonus and the badge it earned). The streak and the badge count at once, so a
  chest left closed never costs a streak; only the fish wait. Opening the chest (`openChest`) pays them all. When the
  day turns (on load and at midnight), what earlier days left in it is paid on its own (`settleChest`), so it only
  ever holds today's.
- The save keeps the balance (`fish`); opening the chest adds to it, and the shop spends it.

### Ice blocks (`freeze.ts`)

- An ice block costs 50 fish (`FREEZE_PRICE`); the player holds 2 at most (`MAX_FREEZES`, `freezes` in the save).
  `buyFreeze` refuses without the fish or the room.
- Ice blocks are used on their own (`coverMissedDays`, when the app loads and when the day changes): the missed days
  just before today are each covered by one, but only when that saves a streak (there is one, and ice blocks enough
  for every missed day in a row). Otherwise none is spent. Covered days go to `frozen`.
- A covered day keeps the streak going without counting in it (`streakOn`, `currentStreak`).

### Milestones (`milestones.ts`)

- Badges at 3, 7, 14, 30, 50 and 100 days of streak (`MILESTONES`), each earned once (`milestones` in the save), with
  10, 20, 30, 50, 75 and 100 fish (`milestoneBonus`, paid through the chest). The day's first exercise earns it when it
  brings the streak to a milestone not earned yet.

### Stages (`stages.ts`)

- A stage is a stretch of the path where the plan stays the same (`stages`): a new one starts each day the set of
  exercises changes. A new version of an exercise is the same exercise, so editing one starts no stage. A change
  that lasts fewer than 3 days (`MIN_STAGE_DAYS`) is a tweak, folded into the stage before it (or, at the start,
  into the one after). Days with nothing planned belong to the stage before them, or to the first one.
- Each stage has its number, first and last days, exercises, a status (`past`, `now`, `next`) and, when the
  physio's plan gives them, a name and a note.

### Themes (`theme` in the save)

- The player picks how the app looks with the switch at the top left: Floe's round floes, Athlethera's floating voxel
  islands, or a simple list with no game at all. The choice stays until they change it, and a new save starts on the
  floes. It is there for testing: the team can compare the two worlds, and the game against no game, with real users.
- The rules are the same under every theme. The simple list only hides the game: exercises done still count, and the
  streak, fish, chests and badges still add up underneath, so they are all there when the player switches back.

### The path (`path.ts`)

- One island per day, from `firstDay` to 21 days after today (`FUTURE_DAYS`). The path cannot be scrolled further.
- Day statuses: `done` (an exercise validated that day, today included), `missed` (a past day without one), `frozen`
  (a missed day an ice block covered), `today`
  (nothing validated yet), `locked` (days to come).
- Each day lists its exercises (those of its schedule entry, then any validated that day without being in it), each
  `done`, `pain` (done, but stopped because of pain), `missed` (a past day), `todo` (today) or `locked`.

## 3. Screens

There is no router. `uiStore` holds the tab (`path` or `exercises`), the overlay (`run` or `done`, with their data,
or none), the exercise being edited and the notice shown over the path. An overlay replaces the tabs and the bottom
bar.

- **Welcome** (until a way is chosen, no bottom bar): the happy seal, the wordmark, "How will you use Floe?" and two
  big choices (white cards on a `--line` edge, art on the left): "My physio set my exercises" ("Enter the code from
  your practice.", the physio badge) and "I'm training on my own" ("Rehab, strength, flexibility: you set your
  exercises.", the exercise icon).
  - On their own: "What do you want to work on?", four choices with a picture from the exercise library ("Recover
    from an injury", "Get stronger", "Gain flexibility") or the ball ("Build a daily habit"). A tap starts the app.
  - A patient: "Your physio's code" ("Your practice gives it to you with your plan."), a Code field (Fredoka,
    uppercase), "Continue" (greyed out while empty), "Trying Floe? Use the demo code" (fills it in) and a Quiet
    "Sign in to my practice account", which opens a "Practice accounts" coming-soon sheet. A code with no plan: "No
    plan matches this code. Check it with your physio." Then "Your plan is ready": who set it, the stages numbered
    ("Starts today" or "From Mon 26", and how many exercises), "Free for you: your practice covers Floe." on
    good-soft, and "Start my plan". Each step has a Quiet "Back".
  - Under the two choices, the privacy line (`PrivacyNote`): "🔒 Your data stays on this device." and a "What's
    stored" link that opens "Your data", a sheet that says where the data lives (this browser, on this device; no
    account, never sent anywhere), lists what the save holds (the exercises or the physio's plan and their name, the
    days exercised and the stops for pain, the streak, fish, ice blocks and badges, how Floe is used, the goal and the theme) and
    that clearing the site's data or removing Floe deletes it for good. "Got it", Escape or a tap outside closes it.
- **Path** (home tab, under the floes and the floating islands): a top bar with the streak chip (the coral ball and the
  number) on the left, the theme switch under it (a round white button showing ❄️, 🌱 or 📋 over the browser's own
  picker, "Floes", "Islands" or "Simple list"; screen readers get "Theme"), then the fish counter (the coral fish and
  the number, a button that opens the shop) and today's progress (Floe's ProgressFloe: "Today", a floe track filled
  in brand, "1/3" and the Floe chest). The chest is closed and faded while empty, and open once today's goal is reached
  and collected. While it holds rewards, it is a button ("Open your chest"): bigger, on a coral-soft disc, hopping. Under 380 px the word
  "Today" is left out. The top bar floats
  over the path,
  which scrolls under the whole screen, so the islands pass under it. On a pale ice-blue background (`--ice`), the
  path is one island per day, in the theme's world (a round floe of ice or a floating voxel island), on a dotted
  floe-blue trail, scrolled so today is centred
  on open, with the date on a white pill above each island ("Today" in white on brand).
  - An island is drawn from its day (`src/ui/island.ts`): a lumpy, round shape that never changes for that day (a
    smooth curve through 36 points of its edge, `roundPath`), with a lighter patch on top, a side that deepens toward
    the water and its shadow in the water, in SVG. On the floating islands, the same edge is filled with 16 px voxels,
    with an 8 px side and rock showing below it, then two narrower rows of rock, the first squeezed to three quarters
    then under half its width, as on the app icon. It grows with the exercises of the day, so they always fit (7 at
    most).
  - The seal (`seal-idle-animated`) sits on today's floe, clear of the cubes, or on its rim when they leave no room;
    it jumps three times when the day's first exercise is done. As the days pass, it moves on to the next floe.
  - Stages: once the plan has changed (more than one stage), or when the physio named the stage, a sign above the
    floe of each stage's first day gives its number and name ("Stage 2" without a name, with the AI icon), brand for
    the stage under way, white otherwise (the number on good-soft for a past one). A tap opens a sheet with the
    physio's note, or, without one, the AI coming soon: "A new stage starts each time your plan changes. Soon the AI
    will read your exercises and tell you what each stage works on, and why." Screen readers get "Stage 1: Mobility,
    under way" ("done", "to come").
  - Its look is the day's status. Today, before anything is done: pale ice and nothing on it. Once an exercise is done
    that day: bright ice blue, and for each exercise done an ice spire or a snow mound plus three white, blue or coral
    sparkles (drawn from the day and the exercise), so snow piles up on the floe as the day goes. A past day without
    any: a calm grey-blue floe with nothing on it, never dead (missed days stay neutral); one an ice block covered is
    pale icy white, with the ice block on its date. The days to come: white
    clouds.
  - A floating island follows the same statuses. Today, before anything is done: pale, yellowish grass. Once an
    exercise is done: green grass, and for each exercise done a tree or a bush plus three pink, yellow or white flowers.
    A past day without any: calm sage grass with nothing on it, never dead. One an ice block covered is the same pale
    icy white as a floe. The days to come are white voxel clouds.
  - Each exercise of the day is a round-cornered cube standing on the island, with no outline: white with a blue ▶
    and hopping when it is still to do today, good green with ✓ once done, orange with ✓ when stopped because of pain
    (screen readers get "stopped because of pain"), pale grey-blue with a muted cross when a past
    day missed it (never red), a dashed outline on the days to come. Cubes stand at random spots (tried again until
    they all fit), so they never touch. Snow never hides them, but stands in front of them when they overlap (snow
    piling up).
  - A tap on a cube opens a bubble above it with the time column, the name, the summary chips and a blue ▶ button
    that starts the run. A tap anywhere else closes it. Every cube of today and of past days can be started.
  - Back on the path after a run that counted, the cube shows its ✓ and today's progress its new count, but the rest
    waits in the chest: today's island stays as it was (pale until a reward is collected), and the streak and the fish
    keep their numbers. A tap on the chest opens "Your chest" (`ChestSheet`): the open chest, then what it holds in one
    coral-soft card, each icon (the ball, ❄️ or 🌱, the fish, the open chest, the badge) on a surface disc, each line
    dropping in: "Streak +1" (when the day's first exercise is in it), "Snow piling up" ("Plants growing" on the
    floating islands), "+20 fish" (the exercises' fish together, left out when they paid none), "Today's goal: +20
    fish" and "7-day badge: +20 fish". "Collect" (Floe's Reward button, coral, or Escape) pays the fish and closes it,
    and every reward plays on today's island at once, a single time (`uiStore.rewards`), scrolled into view. The
    new spire or mound and its sparkles (or tree or bush and its flowers) shoot up on today's island to twice their
    final size over 4 s, then shrink back to it in the last second. After the day's first exercise, the floe turns
    from pale to bright ice blue (the island from sand to green) over the same 5 s. The fish counter pops to the new balance. When the day's first exercise was in it, the ball pops out of that exercise's cube and flies to the ball
    of the streak chip, which holds the old number until it lands, then pops to the new one. Leaving the path stops
    it.
  - An exercise put on today today wears a small "New" tag (brand-deep on brand-soft) on its cube until it is done.
  - With no exercise today and nothing done, today's island holds a single "+" cube, which opens the Exercises tab.
  - A tap on the streak pill opens a bubble under it, "How Floe works", with a line behind each icon (💪, a
    exercise icon, ❄️ or 🌱, the ball, blue ▶, calendar, install icon), titled with the Floe wordmark, then the six badges
    (`Badge`: the coral badge, gold for 100, the number in its white disc; faded until earned; screen readers get "3
    days: earned" or "7 days: not yet"), then: "Add simple exercises to do every day, for your shape or your therapy. Ask your physio
    which ones.", "Each exercise done piles up snow on today's island." ("grows plants" on the floating islands), "It fills the chest at the top right with 10 fish, 3
    times a day, and more once all of today's are done. Tap it to collect.", "One exercise a
    day keeps your streak going. Badges at 3, 7, 14, 30, 50 and 100 days.", "An ice block from the shop covers a missed
    day, so the streak holds.", "Do each exercise to the end. You can pause it.", "Today's exercises are locked in, except "new" ones. Removing one takes effect tomorrow." and, in a browser tab only
    (not once installed, `display-mode: standalone`), "Add Floe to your home screen: Share › Add to Home Screen
    on iPhone, menu › Install app on Android." A tap anywhere else, or on the pill again, closes it. Until the rules
    are opened once (`rulesSeen` in the save), the pill wears a blue "!" on its corner, so the player knows it can be
    tapped. Only one bubble is open at a time: opening a cube's closes it, and the other way round.
  - Beside each island, on the side it sways away from, a white cloud floats in the sky, a little faded and
    behind the trail and the islands (`skyClouds`): round over the floes, made of voxels (white on top, shaded
    underneath, in one of two shapes) over the floating islands. It is drawn from the day, so it never moves.
  - Below the last island, the trail fades out.
  - The shop (from the fish counter, `Shop`): "Shop", the balance, then the ice block (what it does, "1 of 2" held,
    and a coral Reward button with the fish and 50, greyed out without the fish or the room), "Seal costumes" (the
    scarf thumbnail) and "Custom balls" (the gold ball) each tagged "Soon", for a player on their own "Floe Plus" ("The
    AI coach, every costume, no limits.", tagged "Soon"; a patient's practice pays, so they never see it), and
    "Close". Escape or a tap outside closes it.
- **Today** (home tab, under the simple list theme, named "Today" in the bottom bar with the calendar icon): the theme
  switch, "Today" and a card per exercise of the day, in the path's order: the time column, the name, the summary
  chips and, on the right, a blue ▶ button ("Start Bridge") while it is to do, or a pill once it is done: "Done" (good
  green on good-soft) or "Stopped for pain" (pain colours). A done exercise cannot be started again from here. With
  nothing today: "Nothing planned today." and "Add your exercises", which opens the second tab. No path, no seal, no
  streak, fish, today's progress, shop, rules or rewards.
- `ComingSoon` draws the "coming soon" sheets: the seal, a title, what it will do, "Got it". Escape or a tap outside
  closes it, without closing what is behind.
- **AI, coming soon**: where AI will plug in is shown now, each a Quiet button that opens a `ComingSoon` sheet with
  the thinking seal and an "AI" tag (the AI icon), closed by "Got it" without closing what is behind. In the exercise
  editor, under its title: "Describe it" (microphone: "Describe it out loud", AI fills in the exercise from the
  physio's words) and "Make a visual" ("A picture of the move", from Floe's exercise library). In a run, under the
  instruction: "Ask the seal" (help on how to do it, pointing back to the physio; not in the simple list); the run keeps
  going behind it.
- **Run** (overlay): a "Stop" button (Floe's Stop: red outline and icon, never filled, never moving), a progress bar
  and the time left ("2:29"). For a timed exercise the bar fills over the whole run's time; for one counted in reps it
  fills set by set, and there is no time left to show.
  Below, one white card with the picture of the move when the exercise has one (a physio's plan), the exercise's name as a big title ("Rest" during a rest) over its instruction, a
  countdown ring (a brand arc on a white disc around the time; for a set counted in reps, the white disc with the
  reps, "12 reps", and no countdown), one dot per set (done in good green, current in
  brand, to do in white; screen readers get "Set 2 of 3") and a cue in big letters.
  Every text is centred. The card sits halfway between the top bar and the ring, the cue halfway between the dots
  and the bottom bar. The bottom bar stays in sight, even when the screen scrolls: "Pause" (Quiet; "Resume" as a
  primary button while paused) next to "Finish set" for a timed set or "Done" for a set counted in reps (greyed out
  while getting ready or paused, left out during a rest), then "Stop because of pain" (orange, like the cube it leaves on the path, with `--on-pain` text) beside "Stop if
  you feel unusual pain or symptoms, and see a health professional." The bar and the ring move
  at an even pace (CSS animations, kept under reduced motion since they show the time), and hold still while paused.
  The cue says what to do: "Get in position" to get ready, "Do your reps" during a set, "Breathe and shake it out"
  during a rest, "Paused" while paused. During a rest the whole screen turns deep blue (`--brand-deep`) and the card shows the resting seal (`seal-rest`, not in the simple list) above "Rest" and adds "Up next: set 3 of 3" under its title; the bar fills in white there. The
  last 3 seconds of every countdown stand out: one short beep each, the ring turns good green, the time gives way to one big
  digit that pops in, and the cue becomes "Almost there!" in a set or "Get in position" in a rest. A longer, higher
  beep and a vibration (where supported) mark the end. Sound goes through Web Audio, unlocked by the tap on ▶ (a
  phone's silent mode can still mute it). "Stop" asks first ("Stop Bridge?", "Keep going" as the primary button or "Yes,
  stop" as a Stop button); the countdown keeps running behind the question. "Stop because of pain" asks nothing: it
  ends the run at once and goes to the done screen. While a run is on screen, the app asks the
  browser to keep the screen on (Wake Lock, where supported, taken again when the page comes back in sight) and to
  warn before the tab is closed or reloaded (the browser's own message; mobile browsers often skip it).
- **Done** (overlay): the seal (`seal-celebrate` for a run that counted, `seal-neutral` otherwise) over "Bridge
  done!", then, for a run that counted, the closed chest and "Your chest is waiting at the top right." on a coral-soft
  card, and "Back to path" (primary). A run that changed nothing shows why ("Already done today." or "Only today's
  exercises count.") and a Quiet "Back to path".
  In the simple list: no seal and no chest, only "Bridge done", why it changed nothing when it did, and "Back". What
  the run earned still goes into the chest, which waits for the path if the player switches back the same day.
  After a stop for pain there is no celebration and no list of rewards: the resting seal (`seal-rest`) over "Take it
  easy", then "Don't push through pain. Rest, and talk to a physio or a doctor about it." on a pain-soft card,
  "Bridge still counts for today." when the run counted, and "Back to path" (primary); what it earned waits in the chest. In
  the simple list the seal is left out and the button says "Back".
- **Exercises** (second tab, for a player on their own): "My exercises" with an "Add" button (plus icon) and a card per exercise, those of the next days
  first and newest first: the time column, name in Nunito 800 (with an uppercase "NEW" tag on brand-soft when it was put on today today and is not done yet), summary
  chips, instruction (two lines at most), its state ("Active", "From tomorrow", "Paused from tomorrow" or "Paused", good green on good-soft
  when it is on the next days), and a big Quiet button with the edit icon, centred on the right. A paused exercise's card fades,
  except its edit button. Cards and the path's bubble share two pieces. On the left, a full-height floe-blue column:
  the timer icon over the whole run's time in m:ss ("2:30", sets and rests, getting ready aside), even for
  a single set; for an exercise counted in reps, the exercise icon over the reps of all its sets ("36" over "reps").
  Then the summary chips: "3 × 30 s" (or "3 × 12 reps") on brand-soft and the rest icon with "30 s", left out for a
  single set or a rest of 0 s. Screen readers get "3 sets of 30 s, 30 s rest" (or "3 sets of 12 reps, 30 s rest") and
  "2:30 in all" (or "36 reps in all"). The empty state shows the encouraging seal (left out in the simple list)
  (`seal-encourage`) over "No exercises yet" and a big "Add" button. The privacy line closes the tab.
- **My plan** (a patient's second tab, named so in the bottom bar): "My plan", the physio badge with "Set by Alex
  Martin, Floe demo practice", then each stage under way or to come: its number on brand-soft, its name, "Now" (good
  green on good-soft) or "From Mon 26", the physio's note, and a card per exercise with its picture from the library,
  name, summary chips and instruction. No Add, no edit, no switches. At the bottom: "Your physio plans your
  exercises. Something feels wrong? Stop and tell them." and the privacy line.
- **Exercise editor** (modal sheet): name, instruction, a "Time" or "Reps" choice (two options in one pill, the chosen
  one in brand; screen readers get radio buttons), steppers for sets (steps of 1), seconds per set (steps of 5) or
  reps per set (steps of 1), and rest (steps of 5), then a box with the "Today" and "Next days" switches (both on for a new exercise). A "Today" the rules
  lock is simply greyed out. Changed settings on an exercise done today add "Changes start tomorrow." Then Save, and
  for an existing exercise "Delete now" (when it may leave today) or "Delete from tomorrow", which asks first ("Delete
  X?", Cancel or "Yes, delete"). Errors show under the fields; "7 active exercises at most." when the switches go over
  the limit. Escape or a tap outside closes it.
- **Storage error**: shown when the save cannot be read or written, or was written by a newer version: a title
  ("Your progress can't be loaded", "Your progress can't be saved", "Floe was updated") under the encouraging seal, and a Reload button.

## 4. Visual direction

- Copy is as short as it can be while staying clear. A control that is greyed out explains itself, with no sentence
  saying why.

- Floe shapes: everything round, flat and without blurry shadows. Fredoka SemiBold for titles and numbers and Nunito
  for text, both bundled with `@fontsource` for offline use. Tokens are in `src/ui/theme.css`, shared button and card
  styles in `src/ui/components/chunky.module.css`.
- The shared pieces follow the Floe components (`docs/brand/components.md`) and have no ink outline. Buttons are at
  least 48 px tall, labelled in Nunito 800 16 px, and stand on a solid edge that goes away on tap: Primary (brand,
  `--on-brand` text, brand-deep edge), Quiet (surface, 2 px `--line-strong` border, `--line` edge: the way out or
  the alternative), Reward (coral, `--on-coral` text, coral-deep edge: only to collect a reward) and Stop (surface,
  2 px `--stop` border and text, no edge, no motion: the safety exit). Cards are surface with a 2 px `--line`
  border, 24 px round. The streak chip is coral-soft with the ball (`floe-ball.svg`) and the count in coral-ink;
  today's progress is a surface pill with a `--line` border. The bottom bar is surface over a `--line`
  rule, the active tab brand on brand-soft. Switches are brand when on, floe when off; steppers have round 48 px −
  and + buttons; sheets are surface over a 60 % ink veil; the summary chips are pills (sets on brand-soft); the time
  column sits on floe, in ink.
- Icons are the Floe set in `src/assets/icons/` (24 px, stroke 2), drawn by `Icon` (`src/ui/components/Icon.tsx`)
  as a CSS mask over `currentColor`, so they take the text colour and the theme. Only ❄️ (snow) and ✕ (close) are
  still characters. Rewards use the coloured art of `src/assets/brand/`: the ball, the fish, the chest (closed and
  open), the ice block; the shop shows a costume thumbnail and a custom ball. The exercise library
  (`src/assets/exercises/`, `illustrationUrl`) pictures a physio's exercises and the goals on the welcome screen; the
  physio badge marks the patient's side. Costumes on the seal and the quest icon are not used yet.
- The seal (`src/assets/mascot/`) appears, except in the simple list theme, on the welcome screen, today's floe, the done screen, the empty Exercises
  tab, the rest card and the storage error, never sad. The wordmark (`src/assets/brand/`) titles the welcome screen
  and the rules bubble, reversed in the dark theme.
- Colours, radii and spacing are the Floe tokens of `docs/brand/floe-tokens.json`, written out as custom properties in
  `src/ui/theme.css`; `theme.test.ts` fails when the two differ. Main colours: `--ice` (page background, also the
  PWA theme colour), `--surface` (cards), `--floe` (soft fills, tracks), `--line` and `--line-strong` (dividers,
  control borders), `--ink` and `--ink-muted` (text), `--brand`, `--brand-deep`, `--brand-soft` and `--on-brand`
  (actions), `--coral`, `--coral-deep`, `--coral-soft`, `--coral-ink` and `--on-coral` (rewards only), `--good`,
  `--adjust` and `--stop` with their `-soft` fills (`--stop`, the only red, is for pain and safety). Radii
  `--radius-sm/md/lg/pill` (10, 16, 24, pill), spacing `--space-1` to `--space-12`, and `--press` for the edge.
- Light and dark themes: the dark values apply when the system asks for dark, unless `<html>` carries
  `data-theme="light"`; `data-theme="dark"` forces dark. Besides them, `theme.css` has the pain colours, the same in both themes and outside the
  Floe tokens: `--pain` (orange), `--pain-deep`, `--pain-soft` and `--on-pain`, for the pain button, the cube of an
  exercise stopped because of pain and the advice after it. The only other colours are the path's own shades (the ice,
  the snow, the floating islands' grass, rock and plants, the cubes' edges), which stay the same in both themes; on the dark ice the sky's clouds and the days to
  come fade (`--path-cloud`, `--path-later`). `npm run shots` takes the light screenshots; `SHOTS_SCHEME=dark npm run
  shots` takes the same in dark (`shots/dark-*`).
- Focus shows as a 3 px `--focus` (brand) ring, 2 px off the control.
- The path is the memorable part: a chain of islands, grouped in stages, where the seal waits on today's. Under one
  theme they are round floes where snow piles up as exercises are done, calm when a day is missed; under the other
  they are floating voxel islands that turn green and bloom, calm and bare when a day is missed. Each floe is one small SVG (shadow,
  side, top, patch) drawn from the same path; each layer of a floating island is one zero-size element whose box
  shadows are its voxels. So even a long path stays light. The islands' colours live in `PathScreen.tsx` (`PALETTE`,
  by world), the snow's, the plants' and the clouds' in `PathScreen.module.css`.
- The app icon (`public/icon.svg`, from the Floe design system) is the coral ball over its floe bar on a full-bleed
  cobalt square, both inside the maskable safe circle. `npm run icons` turns it into the favicon and the PWA and
  home-screen icons (`pwa-assets.config.ts`, cobalt `#2D5BFF` behind them). The browser bar is ice in the light theme
  and the dark ice `#0B1A2B` in the dark one (`index.html`); the PWA manifest keeps ice.
- Layout: portrait phones first, 360 px wide and up; the path is laid out on 360 px (`PATH_WIDTH`) and centred, so
  wider screens just get more sky. Safe areas (notch, home bar) are respected. Motion is limited to the cubes still
  to do, the chest while it holds rewards, the rewards it gives (its list dropping in, the island growing, the ball flying to the
  streak and its count popping) and button presses, and `prefers-reduced-motion` turns it off
  (delays included).
- Every visual change is checked with `npm run shots` (360×640, 375×667, 390×844, 430×932), which also fails on
  horizontal scroll. It runs with reduced motion, so the screenshots are steady and the hopping cubes can be tapped.

## 5. Architecture

- `src/game/` is pure TypeScript (no React, no DOM) and holds every rule, with its tests next to it. Functions take
  the save and return a new one; the time comes in as a parameter (`now`), never from `Date.now()` inside a rule.
- `src/persistence/`: `SaveRepository` has `load()` and `update(fn)`, an atomic read-modify-write.
  `IndexedDbRepository` (database `athlethera`, store `kv`, key `state`) runs it in one IndexedDB transaction;
  `MemoryRepository` is for tests. A read error rejects: it must never look like an empty save, or the next write
  would wipe the real one.
- `src/state/saveStore.ts` wraps the repository: every action is one `update()`, and a failed read or write switches
  the app to the storage error screen. `uiStore` holds what is on screen only (tab, overlay, editor, the notice over
  the path, the rewards to play) and is never saved.
- Components stay thin: they read the stores through `useSave`, `useUi` and `useToday` (the day key, re-read every
  30 s so the app turns over at midnight) and call store actions.

### Save format (version 12)

```ts
{
  version: 12,
  mode: 'patient' | 'solo' | null,     // how the app is used; null shows the welcome screen
  goal: 'rehab' | 'strength' | 'mobility' | 'habit' | null,  // a solo player's goal
  physio: { name, practice } | null,   // who set a patient's plan
  stageNotes: Record<'YYYY-MM-DD', { name, note }>,  // the physio's stages, by their first day
  exercises: { id, name, instruction, sets, seconds, reps?, restSeconds, addedAt, replaces, illustration?, prescribed? }[],  // every version ever saved; reps: counted in reps (seconds 0)
  list: string[],                       // the Exercises tab: current versions, active or paused
  schedule: Record<'YYYY-MM-DD', string[]>,  // the exercises of each day, from that key on
  days: Record<'YYYY-MM-DD', { done: string[], goal: boolean, pain: string[] }>,  // pain: the exercises of done stopped because of pain
  firstDay: 'YYYY-MM-DD' | null,       // set on the first load
  planned: { day, ids } | null,        // today's exercises before the first change made today
  rulesSeen: boolean,                  // the rules were opened once: the streak drops its "!"
  fish: number,                        // the balance of fish
  freezes: number,                     // ice blocks held, 0 to 2
  frozen: string[],                    // the missed days an ice block covered
  milestones: number[],                // the streak badges earned
  theme: 'floes' | 'islands' | 'plain',  // how the app looks, from the switch at the top left
  chest: { day, id, first, fish, goal, milestone }[],  // what the exercises earned, paid when the chest is opened
}
```

`migrate()` (`src/persistence/repository.ts`) checks every stored value and drops what it cannot read (a fresh save if
nothing is left). It also reads the older versions. Version 11 had no chest: the fish were paid at once, so it starts empty. Version 10 had no theme: it reads as the floes. Version 9 had no exercise counted in reps and no stop for pain
(`pain` empty). Version 8 had one way to use the app: it reads as a player on
their own (`mode` 'solo', no goal, no physio). Version 7 had no ice blocks and no badges. Version 6 had no `goal` (false) and no `fish`: an older save is credited
with what its days' exercises would have paid (10 for each of the first 3 a day, no chests). Version 5 also kept the chests of each day (dropped). Version 4 had no `rulesSeen` (false). Version 3 had no `replaces` (none is known) and no `planned`.
Version 2 had an `active` flag on each exercise and no schedule: every exercise goes in the list and the active ones
(the first 7) are on every day since `firstDay`. Version 1 also had exercises counted in reps (dropped), the time per
set in `amount`, more fields in each day's record, and a running session (dropped). A save with a higher version
throws `UnsupportedSaveVersionError` and is never overwritten. A format change bumps `STATE_VERSION` and teaches
`migrate()` to read the previous version.