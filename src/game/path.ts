import { chestsForStreak } from './chests';
import { addDays, dayKey } from './clock';
import { exercisesOn } from './schedule';
import type { SaveState } from './state';
import { streakOn, todayStreak } from './streak';

/** How many locked days the path shows after today. */
export const FUTURE_DAYS = 21;

export type DayStatus = 'done' | 'missed' | 'today' | 'locked';
export type ExerciseStatus = 'done' | 'missed' | 'todo' | 'locked';

export interface PathDay {
  day: string;
  /** `done` once an exercise is validated that day (today included), `missed` for a past day without one. */
  status: DayStatus;
  isToday: boolean;
  /** Streak bonus chests: earned (done), or to earn if every day until then gets an exercise (today, locked). */
  bonus: number;
  /** The exercises of the day, then any validated that day without being one of them; `fresh` when first added today
   *  and still to do. */
  exercises: { id: string; status: ExerciseStatus; fresh: boolean }[];
}

/** One entry per day, from the first day the app was opened to three weeks after today. */
export function pathDays(state: SaveState, today: string): PathDay[] {
  const { days, schedule } = state;
  const addedOn = (id: string, day: string) => state.exercises.some((e) => e.id === id && dayKey(e.addedAt) === day);
  const streak = todayStreak(days, today);
  const list: PathDay[] = [];
  const last = addDays(today, FUTURE_DAYS);
  for (let day = state.firstDay ?? today, ahead = 0; day <= last; day = addDays(day, 1)) {
    const isToday = day === today;
    const done = days[day]?.done ?? [];
    const ids = [...new Set([...exercisesOn(schedule, day), ...done])];
    const missing: ExerciseStatus = day < today ? 'missed' : isToday ? 'todo' : 'locked';
    const exercises = ids.map((id) => ({ id, status: done.includes(id) ? 'done' as const : missing, fresh: isToday && !done.includes(id) && addedOn(id, today) }));
    if (days[day]) list.push({ day, status: 'done', isToday, bonus: chestsForStreak(streakOn(days, day)) - 1, exercises });
    else if (day < today) list.push({ day, status: 'missed', isToday, bonus: 0, exercises });
    else list.push({ day, status: isToday ? 'today' : 'locked', isToday, bonus: chestsForStreak(streak + ahead) - 1, exercises });
    if (day >= today) ahead++;
  }
  return list;
}
