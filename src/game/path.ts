import { addDays } from './clock';
import { canLeaveToday } from './exercises';
import { exercisesOn } from './schedule';
import type { SaveState } from './state';

/** How many locked days the path shows after today. */
export const FUTURE_DAYS = 21;

export type DayStatus = 'done' | 'missed' | 'frozen' | 'today' | 'locked';
/** `pain`: done, but stopped because of pain. */
export type ExerciseStatus = 'done' | 'pain' | 'missed' | 'todo' | 'locked';

export interface PathDay {
  day: string;
  /**
   * `done` once an exercise is validated that day (today included), `missed` for a past day without one, `frozen` for
   * a missed day an ice block covered.
   */
  status: DayStatus;
  isToday: boolean;
  /** The exercises of the day, then any validated that day without being one of them; `fresh` when put on today
   *  today and still to do (it may still leave today). */
  exercises: { id: string; status: ExerciseStatus; fresh: boolean }[];
}

/** One entry per day, from the first day the app was opened to three weeks after today. */
export function pathDays(state: SaveState, today: string): PathDay[] {
  const { days, schedule } = state;
  const list: PathDay[] = [];
  const last = addDays(today, FUTURE_DAYS);
  for (let day = state.firstDay ?? today; day <= last; day = addDays(day, 1)) {
    const isToday = day === today;
    const done = days[day]?.done ?? [];
    const pain = days[day]?.pain ?? [];
    const ids = [...new Set([...exercisesOn(schedule, day), ...done])];
    const missing: ExerciseStatus = day < today ? 'missed' : isToday ? 'todo' : 'locked';
    const of = (id: string): ExerciseStatus => (pain.includes(id) ? 'pain' : done.includes(id) ? 'done' : missing);
    const exercises = ids.map((id) => ({ id, status: of(id), fresh: isToday && canLeaveToday(state, id, today) }));
    const past: DayStatus = state.frozen.includes(day) ? 'frozen' : 'missed';
    const status: DayStatus = days[day] ? 'done' : day < today ? past : isToday ? 'today' : 'locked';
    list.push({ day, status, isToday, exercises });
  }
  return list;
}
