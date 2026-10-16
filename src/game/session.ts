import { chestsForStreak } from './chests';
import { addDays, dayKey } from './clock';
import type { Exercise, SaveState, Session } from './state';
import { streakOn } from './streak';

/** Today's running session; one left from an earlier day no longer counts. */
export function todaySession(state: SaveState, now: number): Session | null {
  return state.session?.day === dayKey(now) ? state.session : null;
}

export function currentExercise(state: SaveState): Exercise | null {
  const s = state.session;
  const id = s?.queue[s.index];
  return state.exercises.find((e) => e.id === id) ?? null;
}

/** Starts today's session on the active exercises, or keeps the one already running. Once today is finished, or
 *  without an active exercise, nothing changes. */
export function startSession(state: SaveState, now: number): SaveState {
  const day = dayKey(now);
  if (todaySession(state, now) || state.days[day]) return state;
  const queue = state.exercises.filter((e) => e.active).map((e) => e.id);
  if (queue.length === 0) return state;
  return { ...state, session: { day, queue, index: 0, setsDone: 0, done: [], skipped: [] } };
}

/** Applies a step to today's session. A session left from an earlier day is dropped instead: that day is over. */
function step(state: SaveState, now: number, fn: (s: Session) => Session): SaveState {
  if (!state.session) return state;
  const s = todaySession(state, now);
  if (!s) return { ...state, session: null };
  const next = fn(s);
  return next.index < next.queue.length ? { ...state, session: next } : finish(state, next, now);
}

/** Ends the session. The day counts (streak and chests) when at least one exercise was done. */
function finish(state: SaveState, s: Session, now: number): SaveState {
  if (s.done.length === 0) return { ...state, session: null };
  const chests = chestsForStreak(streakOn(state.days, addDays(s.day, -1)) + 1);
  return { ...state, days: { ...state.days, [s.day]: { finishedAt: now, chests, done: s.done, skipped: s.skipped } }, session: null };
}

const next = (s: Session, list: 'done' | 'skipped'): Session => {
  const id = s.queue[s.index];
  return { ...s, index: s.index + 1, setsDone: 0, [list]: [...s[list], id] };
};

/** Validates one set of the current exercise; after its last set, moves to the next exercise. */
export function completeSet(state: SaveState, now: number): SaveState {
  const sets = currentExercise(state)?.sets ?? 1;
  return step(state, now, (s) => (s.setsDone + 1 >= sets ? next(s, 'done') : { ...s, setsDone: s.setsDone + 1 }));
}

export function skipExercise(state: SaveState, now: number): SaveState {
  return step(state, now, (s) => next(s, 'skipped'));
}

/** Goes back to the previous exercise, to do it again from its first set. */
export function previousExercise(state: SaveState, now: number): SaveState {
  if (state.session?.index === 0) return state;
  return step(state, now, (s) => {
    const id = s.queue[s.index - 1];
    return { ...s, index: s.index - 1, setsDone: 0, done: s.done.filter((x) => x !== id), skipped: s.skipped.filter((x) => x !== id) };
  });
}
