# Floe design

The app shows itself as **Floe**. The repo, the package, the Vercel URL and the IndexedDB database keep the name
"athlethera"; so does the code where it names the app.

This file describes the app as it is now. Update it whenever a rule, a screen or a visual changes.

## 1. What it is

Physio exercises only help if you do them every day, and most people stop after a week. Floe makes each
exercise easy to start and worth finishing. An exercise is timed or counted in reps: you start it, the app plays the
sets and the rests on its own, and you do your reps until each set ends (or you tap Done on a set counted in reps). You can
stop because of pain, which counts too. Each day with an exercise done extends a visible path and a
streak. The rewards live in the app: snow on the day's floe, fish, and the streak, kept up like the seal's
ball.

There are two ways to use it, chosen on the first screen. A **patient** whose physio set their exercises enters the
practice's code and gets that plan, stage by stage, with each exercise explained and pictured; they cannot change it.
A player **on their own** (rehab, strength, flexibility, a habit) creates their exercises freely. The practice pays
for its patients; players on their own will get a subscription, Floe Plus (see `docs/PRODUCT.md`).

The MVP is fully local: no backend, no account, no network calls, and one save in the browser's IndexedDB. The
physio's plan comes from a demo code whose plan ships with the app (`FLOE-DEMO`); real codes and practice accounts
need a backend.

The demo address, `/?demo` (behind "Try the demo" on the landing page), opens on a ready-made history
(`src/game/demo.ts`, a copy of a save in `demoSave.json`) moved so that its last day is the day of the visit: a 5-day
streak, with one of today's two exercises left to do. It lives in memory (`repositoryFor`, `src/app/bootstrap.ts`), so
it starts over on each visit and never touches what is saved on the device.

The app is a PWA served from its cache. When a new version is online, the service worker installs it on the next visit
and reloads the open pages once (`public/sw-reload.js`).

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
- There is no pause and no way to cut a timed set short: each countdown plays to its end. Only "Stop" (which cancels
  the run) and the stop for pain end a run early.
- Leaving the app (another app or tab, a locked screen) changes nothing: the countdowns keep their time, measured on
  the clock, and the run is where the time says when the player comes back.
- A run ends in one of three ways:
  - the last set ends (its countdown reaches zero, or Done is tapped);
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

### Costumes (`costumes.ts`)

- Six costumes for the seal (`COSTUMES`): scarf and bow tie (80 fish each), sweatband and swim cap (120), goggles
  (160) and medal (200), so the first one is within a couple of days of exercise. Each is bought once (`buyCostume`,
  refused without the fish or when already bought) and the seal wears it at once (`costume` in the save).
- The player can put on any costume they bought, or take it off (`wearCostume`); one at a time.

### Opens (`opens.ts`)

- For the team's tests, the save records each time the app is opened (`opens`): on load, and when it comes back in
  sight after 30 min or more out of it (`OPEN_GAP_MS`). An exercise validated marks the latest open as one that led
  to an action (`acted`). With the days in `days`, that answers the test's questions: does the player come back on
  2 days or more, and how many opens lead to an exercise. Nothing leaves the device unless the player downloads the
  file and sends it (see "Your data").
- The latest open is the day's first (`firstOpenToday`) when no other open happened earlier that day; opens recorded
  less than 30 min apart count as one. The seal hops to today's floe then.

### The seal (`seal.ts`)

- The seal on today's floe sleeps until the day's first exercise is done and its chest opened (`sealMood`). The first
  exercise collected wakes it up, then each one unlocks a move it plays now and then, at random: the ball at the 2nd,
  the dive at the 3rd, the swim at the 4th. On a shorter day the last exercise unlocks what is left (on a day of three,
  the 3rd gives the dive and the swim; on a day of one, the seal wakes up with every move). `sealUnlocks` says what a
  chest adds: the seal waking up, then each new move.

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

- The player picks how the app looks with the theme switch (in the rules bubble on the path, below the list in the
  simple list): Floe's round floes, or a simple list with no game at all. The choice stays until they change it, and a
  new save starts on the floes. It is there for testing: the team can compare the game against no game with real users.
  Saves from when the path could be floating islands read as the floes.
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
    days exercised and the stops for pain, the streak, fish, ice blocks and badges, how Floe is used, the goal, the theme
    and the seal's costumes, when Floe was opened and whether an exercise followed) and that clearing the site's data or
    removing Floe deletes it for good. "Download my data" (Quiet) saves the whole save as `floe-data-<day>.json` on
    the device, for the player to send to the team after a test. "Got it", Escape or a tap outside closes it.
- **Journey** (home tab, under the floes): a top bar with the streak chip (the coral ball with a
  small white flame in it, and the number) on the left, then the fish counter (the coral fish and
  the number, a button that opens the shop) and today's progress (Floe's ProgressFloe: "Today", a floe track filled
  in brand, "1/3" and the Floe chest). The chest is closed and faded while empty, and open once today's goal is reached
  and collected. While it holds rewards, it is a button ("Open your chest"): bigger, on a coral-soft disc, hopping. Under 380 px the word
  "Today" is left out. The top bar floats
  over the path,
  which scrolls under the whole screen, so the floes pass under it. On a pale ice-blue background (`--ice`), the
  path is one round floe of ice per day, on a dotted
  floe-blue trail, scrolled so today is centred
  on open, with the date on a white pill above each island ("Today" in white on brand).
  - An island is drawn from its day (`src/ui/island.ts`): a lumpy, round shape that never changes for that day (a
    smooth curve through 36 points of its edge, `roundPath`), with a lighter patch on top, a side that deepens toward
    the water and its shadow in the water, in SVG. It grows with the exercises of the day, so they always fit (7 at
    most).
  - The seal sits on today's floe, clear of the cubes, or on its rim when they leave no room. It is alive
    (`LiveSeal`, moved by `sealMotion`): the mascot's own shapes cut into parts (body, head, flipper, eyes, ball), drawn
    over the whole day so it can leave the floe for the water. Asleep (`sealMood`), it lies as in `seal-rest`, the ball
    beside it, breathing, with little blue bubbles rising. Awake, it bobs with its ball and blinks as in
    `seal-idle-animated`, and every 6 to 14 s plays one of its unlocked moves at random, then comes back to its spot:
    the ball bounced on its nose; a dive on the floe's open side (it jumps in, a shadow and bubbles move under the
    water, it comes back up in front of the floe and jumps back); a swim, two laps up and down beside the floe with
    the ball on its head and ripples behind it. On the day's first open (`firstOpenToday`) it hops in from
    yesterday's floe, once per visit to the app. Back from a run that counted, it celebrates (a jump, the ball thrown
    up, confetti in coral and blues). When the chest unlocks a move, it plays it at once. A tap on it says hello (happy
    eyes, a waving flipper). With reduced motion it holds still.
  - Stages: once the plan has changed (more than one stage), or when the physio named the stage, a sign above the
    floe of each stage's first day gives its number and name ("Stage 2" without a name, with the AI icon), brand for
    the stage under way, white otherwise (the number on good-soft for a past one). A tap opens a sheet with the
    physio's note, or, without one, the AI coming soon: "A new stage starts each time your plan changes. Soon the AI
    will read your exercises and tell you what each stage works on, and why." Screen readers get "Stage 1: Mobility,
    under way" ("done", "to come").
  - Its look is the day's status, so a day done and a day missed never look alike. Today, before anything is done:
    pale ice and nothing on it. Once an exercise is done that day: bright ice blue under snow that piles in round drifts
    (`drifts`: white over a bluish underside that shows their thickness, kept inside the floe). They cover the share of
    the day's exercises done (`snow`), spreading from a spot drawn from the day, so the snow of one exercise stays where
    it lay when the next one adds to it: a patch for one of three, then wider, and once they are all done the floe is
    white to its edge, the drifts adding relief, with a snowman in a coral scarf on it (`snowman`). For each exercise done, small and discreet: a pale ice spire
    (`spires`, two rounded peaks, at a spot drawn from the day and the exercise). A past day without
    any: a calm grey-blue floe with nothing on it, never dead (missed days stay neutral); one an ice block covered is
    glassy cyan ice, with the ice block on its date. The days to come: pale white floes, faded to half (more in the dark).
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
    coral-soft card, each icon (the ball, ❄️, the fish, the open chest, the badge) on a surface disc, each line
    dropping in: "Streak +1" (when the day's first exercise is in it), "Snow piling up", what the seal gets (on the
    happy seal: "Your seal wakes up", then "New trick: diving", "New tricks: diving and swimming", or "Your seal learned
    new tricks" for all three at once), "+20 fish" (the exercises' fish together, left out when they paid none), "Today's goal: +20
    fish" and "7-day badge: +20 fish". "Collect" (Floe's Reward button, coral, or Escape) pays the fish and closes it,
    and every reward plays on today's island at once, a single time (`uiStore.rewards`), scrolled into view. The
    new spire and the snowman of a day just completed shoot up on today's floe to twice their
    final size over 4 s, then shrink back to it in the last second, while the new drifts of snow land one after the
    other, each popping up from nothing. After the day's first exercise, the floe turns from pale to bright ice blue over the same 5 s. The fish counter pops to the new balance. When the day's first exercise was in it, the ball pops out of that exercise's cube and flies to the ball
    of the streak chip, which holds the old number until it lands, then pops to the new one. Leaving the path stops
    it.
  - An exercise put on today today wears a small "New" tag (brand-deep on brand-soft) on its cube until it is done.
  - With no exercise today and nothing done, today's island holds a single "+" cube, which opens the Exercises tab.
  - A tap on the streak pill opens a bubble under it, "How Floe works", with a line behind each icon (the
    exercise icon, ❄️, the happy seal, the fish, the ball, calendar, install icon), titled with the Floe wordmark, then the six badges
    (`Badge`: the coral badge, gold for 100, the number in its white disc; faded until earned; screen readers get "3
    days: earned" or "7 days: not yet"), then: "Add simple exercises to do every day, for your shape or your therapy. Ask your physio
    which ones.", "Each exercise done piles up snow on today's floe. Do them all for a snowman.", "The seal sleeps until
    your first exercise, then learns new tricks as you go." (on the happy seal), "It fills the chest at the top right with 10 fish, 3
    times a day, and more once all of today's are done. Tap it to collect.", "One exercise a
    day keeps your streak going. Badges at 3, 7, 14, 30, 50 and 100 days.", "Today's exercises are locked in, except "new" ones. Removing one takes effect tomorrow." and, in a browser tab only
    (not once installed, `display-mode: standalone`), "Add Floe to your home screen: Share › Add to Home Screen
    on iPhone, menu › Install app on Android." A tap anywhere else, or on the pill again, closes it. Until the rules
    are opened once (`rulesSeen` in the save), the pill wears a blue "!" on its corner, so the player knows it can be
    tapped. At the bottom of the bubble, under a rule, "Theme" and the theme switch: two options in one pill, "Floes"
    and "Simple list", the chosen one in brand (screen readers get radio buttons in a "Theme" group); on a short screen the bubble's content scrolls. Only one bubble
    is open at a time: opening a cube's closes it, and the other way round.
  - The floes float on the sea (`--sea`: a light blue, deep navy in the dark). Around each one, small, faint white waves
    behind the trail and the floes (`seaWaves`): five per day, three on the open water beside it (the side it sways away
    from), when there is room, and two in the gap below it, on the side the next floe leaves free. Their spots are drawn from the
    day; each wave swells, drifts 16 px and fades away in a 6 s loop (`WAVE_LOOP`), each on its own beat, and stays
    still under reduced motion. No ring circles the floes.
  - Below the last island, the trail fades out.
  - The shop (from the fish counter, `Shop`): "Shop", the balance, then the ice block (what it does, "1 of 2" held,
    and a coral Reward button with the fish and 50, greyed out without the fish or the room), then "Seal costumes":
    six tiles, three to a row, each with the seal wearing it (its thumbnail), its name and a coral Reward button with
    the fish and its price ("Buy the scarf for 80 fish", greyed out without the fish); once bought, a Quiet "Wear", and
    on the costume worn (its tile on brand-soft with a brand border) "Take off". Then "Custom balls" (the gold ball),
    tagged "Soon", for a player on their own "Floe Plus" ("The AI coach, every costume, no limits.", tagged "Soon"; a
    patient's practice pays, so they never see it), and "Close". The sheet opens at its top (the focus starts on the
    sheet). Escape or a tap outside closes it.
- **Today** (home tab, under the simple list theme, named "Today" in the bottom bar with the calendar icon): "Today"
  and a card per exercise of the day, in the path's order: the time column, the name, the summary
  chips and, on the right, a blue ▶ button ("Start Bridge") while it is to do, or a pill once it is done: "Done" (good
  green on good-soft) or "Stopped for pain" (pain colours). A done exercise cannot be started again from here. With
  nothing today: "Nothing planned today." and "Add your exercises", which opens the second tab. No path, no seal, no
  streak, fish, today's progress, shop, rules or rewards. Below the list, centred, the theme switch.
- `ComingSoon` draws the "coming soon" sheets: the seal, a title, what it will do, "Got it". Escape or a tap outside
  closes it, without closing what is behind.
- **AI, coming soon**: where AI will plug in is shown now, each a Quiet button that opens a `ComingSoon` sheet with
  the thinking seal and an "AI" tag (the AI icon), closed by "Got it" without closing what is behind. In the exercise
  editor, under its title: "Describe it" (microphone: "Describe it out loud", AI fills in the exercise from the
  physio's words) and "Make a visual" ("A picture of the move", from Floe's exercise library). In a run, the
  encouraging seal leans against the disc's lower right, sized with the screen (about a third of its width, between
  100 and 160 px, the disc leaving it room), with a white speech bubble above its head holding only the AI's sparkles
  (screen readers get "Ask the seal"): help on how to do it, pointing back to the physio. It is left out during a rest
  and in the simple list; the run keeps going behind the sheet.
- **Run** (overlay): a "Stop" button (Floe's Stop: red outline and icon, never filled, never moving), a progress bar
  and the time left ("2:29"). For a timed exercise the bar fills over the whole run's time; for one counted in reps it
  fills set by set, and there is no time left to show.
  Below, straight on the page (no card), the picture of the move on a small white tile when the exercise has one (a
  physio's plan), the exercise's name as a big title ("Rest" during a rest) over its instruction in muted text, then the
  countdown on a flat white disc: the time drains along its rim in a brand arc over a `--floe` track, the time in big
  Fredoka in the middle, leaving room beside it for the seal (for a set counted in reps, the disc with the reps,
  "12 reps", and no countdown). Under it, one dot per set (done and current in brand, to do in white; screen
  readers get "Set 2 of 3") and a cue in big letters.
  Every text is centred. On short phones (under 700 px tall) the picture, the title, the instruction and the disc shrink so
  the whole run fits above the controls. The title sits halfway between the top bar and the disc, the cue halfway between the dots
  and the bottom bar. The bottom bar stays in sight, even when the screen scrolls: "Done" (primary) during a set
  counted in reps only, then "Stop because of pain" (orange, like the cube it leaves on the path, with `--on-pain`
  text, as wide as Done), over one small muted line: "Unusual pain or symptoms? Stop and see a health professional." The bar and the disc's arc move
  at an even pace (CSS animations, kept under reduced motion since they show the time).
  The cue says what to do: "Get in position" to get ready, "Do your reps" during a set, "Breathe and shake it out"
  during a rest. During a rest the run goes out on the sea of the path (`--sea`, with a few white waves swelling and drifting) and "Up next: set 3 of 3" shows on a white tag under "Rest"; the resting seal (`seal-rest`, not in the simple list) sleeps on the disc, the time below it. The
  last 3 seconds of every countdown stand out: one short beep each, the arc turns good green, the time gives way to one big
  digit that pops in, and the cue becomes "Almost there!" in a set or "Get in position" in a rest. A longer, higher
  beep and a vibration (where supported) mark the end. Sound goes through Web Audio, unlocked by the tap on ▶ (a
  phone's silent mode can still mute it). "Stop" asks first ("Stop Bridge?", "Keep going" as the primary button or "Yes,
  stop" as a Stop button); the countdown keeps running behind the question. "Stop because of pain" asks nothing: it
  ends the run at once and goes to the done screen. While a run is on screen, the app asks the
  browser to keep the screen on (Wake Lock, where supported, taken again when the page comes back in sight) and to
  warn before the tab is closed or reloaded (the browser's own message; mobile browsers often skip it).
- **Done** (overlay), centred on the screen: the big seal (`seal-celebrate` for a run that counted, `seal-neutral` otherwise) over "Bridge
  done!", then, for a run that counted, the closed chest and "Your chest is waiting at the top right." on a coral-soft
  card, and "Back to path" (primary), after which the seal on the path celebrates. A run that changed nothing shows why ("Already done today." or "Only today's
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
  border, 24 px round. The streak chip is coral-soft with the streak ball (`streak-ball.svg`: the ball, its highlight kept, with a small white
  flame in its lower half, so it reads as a streak) and the count in coral-ink; the same ball flies to it and stands for the streak in the rules and the chest;
  today's progress is a surface pill with a `--line` border. The bottom bar is surface over a `--line`
  rule, the active tab brand on brand-soft. Switches are brand when on, floe when off; steppers have round 48 px −
  and + buttons; sheets are surface over a 60 % ink veil; the summary chips are pills (sets on brand-soft); the time
  column sits on floe, in ink.
- Icons are the Floe set in `src/assets/icons/` (24 px, stroke 2), drawn by `Icon` (`src/ui/components/Icon.tsx`)
  as a CSS mask over `currentColor`, so they take the text colour and the theme. Only ❄️ (snow) and ✕ (close) are
  still characters. Rewards use the coloured art of `src/assets/brand/`: the ball, the fish, the chest (closed and
  open), the ice block, the streak ball; the shop shows the costumes' thumbnails and a custom ball. The exercise library
  (`src/assets/exercises/`, `illustrationUrl`) pictures a physio's exercises and the goals on the welcome screen; the
  physio badge marks the patient's side. The quest icon is not used yet.
- The seal (`src/assets/mascot/`) appears, except in the simple list theme, on the welcome screen, today's floe, the done screen, the empty Exercises
  tab, the rest card and the storage error, never sad. Everywhere but the welcome screen and the storage error it wears
  the costume the player picked (`Seal`: the costume's overlay on the seal's own viewBox, 12 units lower on the resting
  seal except the medal; on today's floe, inside the live seal's head, or its body for the medal, so it follows). The wordmark (`src/assets/brand/`) titles the welcome screen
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
  the snow, the cubes' edges), which stay the same in both themes; the sea has its own colour in each theme (`--sea`), and
  the waves and the days to come fade, more in the dark (`--path-wave`, `--path-later`). `npm run shots` takes the light screenshots; `SHOTS_SCHEME=dark npm run
  shots` takes the same in dark (`shots/dark-*`).
- Focus shows as a 3 px `--focus` (brand) ring, 2 px off the control.
- The path is the memorable part: a chain of round floes, grouped in stages, where the seal waits on today's and snow
  covers each day as its exercises are done, calm when a day is missed. Each floe is one small SVG (its shadow in the
  water, side, top with a bright rim, patch) drawn from the same path, and its snow one more (its drifts,
  clipped to the floe). So even a long path stays light. The floes' colours live in
  `PathScreen.tsx` (`PALETTE`), the snow piles', the snowman's and the waves' in `PathScreen.module.css`.
- The app icon (`public/icon.svg`, from the Floe design system) is the coral ball over its floe bar on a full-bleed
  cobalt square, both inside the maskable safe circle. `npm run icons` turns it into the favicon and the PWA and
  home-screen icons (`pwa-assets.config.ts`, cobalt `#2D5BFF` behind them). The browser bar is ice in the light theme
  and the dark ice `#0B1A2B` in the dark one (`index.html`); the PWA manifest keeps ice.
- Layout: portrait phones first, 360 px wide and up; the path is laid out on 360 px (`PATH_WIDTH`) and centred, so
  wider screens just get more sea. Safe areas (notch, home bar) are respected. Motion is limited to the cubes still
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
  `MemoryRepository` is for the demo address and tests. A read error rejects: it must never look like an empty save,
  or the next write would wipe the real one.
- `src/state/saveStore.ts` wraps the repository: every action is one `update()`, and a failed read or write switches
  the app to the storage error screen. `uiStore` holds what is on screen only (tab, overlay, editor, the notice over
  the path, the rewards to play) and is never saved.
- Components stay thin: they read the stores through `useSave`, `useUi` and `useToday` (the day key, re-read every
  30 s so the app turns over at midnight) and call store actions.

### Save format (version 13)

```ts
{
  version: 13,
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
  theme: 'floes' | 'plain',            // how the app looks, from the theme switch ('islands' reads as 'floes')
  chest: { day, id, first, fish, goal, milestone }[],  // what the exercises earned, paid when the chest is opened
  costumes: ('scarf' | 'bow-tie' | 'sweatband' | 'swim-cap' | 'goggles' | 'medal')[],  // bought, in order
  costume: string | null,              // the one the seal wears, one of costumes
  opens: { at: number, acted: boolean }[],  // each open (ms), and whether an exercise was done before the next
}
```

`migrate()` (`src/persistence/repository.ts`) checks every stored value and drops what it cannot read (a fresh save if
nothing is left). It also reads the older versions. Version 12 had no costumes and no opens: none bought, none
recorded. Version 11 had no chest: the fish were paid at once, so it starts empty. Version 10 had no theme: it reads as the floes. Version 9 had no exercise counted in reps and no stop for pain
(`pain` empty). Version 8 had one way to use the app: it reads as a player on
their own (`mode` 'solo', no goal, no physio). Version 7 had no ice blocks and no badges. Version 6 had no `goal` (false) and no `fish`: an older save is credited
with what its days' exercises would have paid (10 for each of the first 3 a day, no chests). Version 5 also kept the chests of each day (dropped). Version 4 had no `rulesSeen` (false). Version 3 had no `replaces` (none is known) and no `planned`.
Version 2 had an `active` flag on each exercise and no schedule: every exercise goes in the list and the active ones
(the first 7) are on every day since `firstDay`. Version 1 also had exercises counted in reps (dropped), the time per
set in `amount`, more fields in each day's record, and a running session (dropped). A save with a higher version
throws `UnsupportedSaveVersionError` and is never overwritten. A format change bumps `STATE_VERSION` and teaches
`migrate()` to read the previous version.