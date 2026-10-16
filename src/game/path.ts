import { chestsForStreak } from './chests';
import { addDays } from './clock';
import type { SaveState } from './state';
import { streakOn, todayStreak } from './streak';

/** How many locked days the path shows after today. */
export const FUTURE_DAYS = 7;

export type NodeStatus = 'done' | 'missed' | 'today' | 'locked';

export interface PathNode {
  day: string;
  status: NodeStatus;
  isToday: boolean;
  /** Streak bonus chests: earned (done), or to earn if every day until then gets an exercise (today, locked). */
  bonus: number;
}

/** One node per day, from the first day the app was opened to a week after today. */
export function pathNodes(state: SaveState, today: string): PathNode[] {
  const { days } = state;
  const streak = todayStreak(days, today);
  const nodes: PathNode[] = [];
  const last = addDays(today, FUTURE_DAYS);
  for (let day = state.firstDay ?? today, ahead = 0; day <= last; day = addDays(day, 1)) {
    const isToday = day === today;
    if (days[day]) nodes.push({ day, status: 'done', isToday, bonus: chestsForStreak(streakOn(days, day)) - 1 });
    else if (day < today) nodes.push({ day, status: 'missed', isToday, bonus: 0 });
    else nodes.push({ day, status: isToday ? 'today' : 'locked', isToday, bonus: chestsForStreak(streak + ahead) - 1 });
    if (day >= today) ahead++;
  }
  return nodes;
}
