import { addDays } from './clock';
import { FUTURE_DAYS } from './path';
import { exercisesOn } from './schedule';
import type { SaveState } from './state';

/** A plan change that lasts fewer days than this is a tweak, folded into the stage around it. */
export const MIN_STAGE_DAYS = 3;

/** A stretch of the path where the plan stays the same: a stage of the player's rehab or training. */
export interface Stage {
  /** 1 for the first stage. */
  index: number;
  /** Its first and last days, within the path. */
  from: string;
  to: string;
  /** The exercises of the stage. */
  ids: string[];
  status: 'past' | 'now' | 'next';
  /** What the physio called the stage and said about it, when they did. */
  name: string | null;
  note: string | null;
}

/** The exercise that `id` is a version of: editing an exercise keeps the stage. */
function rootOf(state: SaveState, id: string): string {
  let e = state.exercises.find((x) => x.id === id);
  while (e?.replaces) {
    const prev = state.exercises.find((x) => x.id === e?.replaces);
    if (!prev) break;
    e = prev;
  }
  return e?.id ?? id;
}

/**
 * The stages of the path, from its first day to its last: a new one starts each time the plan changes, unless the
 * change lasts under MIN_STAGE_DAYS. Days with nothing planned belong to the stage before them (or the first one).
 */
export function stages(state: SaveState, today: string): Stage[] {
  const first = state.firstDay ?? today;
  const last = addDays(today, FUTURE_DAYS);
  const days: { day: string; key: string }[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) {
    const ids = exercisesOn(state.schedule, day);
    days.push({ day, key: ids.map((id) => rootOf(state, id)).sort().join(' ') });
  }
  // Empty days take the plan before them; the empty days at the start take the first plan.
  let seen = '';
  for (const d of days) {
    d.key ||= seen;
    seen = d.key;
  }
  const firstKey = days.find((d) => d.key)?.key ?? '';
  for (const d of days) if (!d.key) d.key = firstKey;

  type Run = { from: string; to: string; key: string; at: string; length: number };
  const runs: Run[] = [];
  for (const { day, key } of days) {
    const run = runs.at(-1);
    if (run && run.key === key) Object.assign(run, { to: day, length: run.length + 1 });
    else runs.push({ from: day, to: day, key, at: day, length: 1 });
  }
  const merged: Run[] = [];
  for (const run of runs) {
    const prev = merged.at(-1);
    if (!prev) merged.push({ ...run });
    else if (prev.length < MIN_STAGE_DAYS) Object.assign(prev, { to: run.to, key: run.key, at: run.at, length: prev.length + run.length });
    else if (run.length < MIN_STAGE_DAYS || run.key === prev.key) Object.assign(prev, { to: run.to, length: prev.length + run.length });
    else merged.push({ ...run });
  }
  return merged.map((run, i) => {
    const noted = Object.keys(state.stageNotes).sort().find((d) => d >= run.from && d <= run.to);
    const note = noted ? state.stageNotes[noted] : null;
    return {
      index: i + 1,
      from: run.from,
      to: run.to,
      ids: exercisesOn(state.schedule, run.at),
      status: run.to < today ? 'past' : run.from > today ? 'next' : 'now',
      name: note?.name ?? null,
      note: note?.note ?? null,
    };
  });
}
