import { chestsForStreak } from './chests';
import { addDays } from './clock';
import type { SaveState } from './state';
import { streakOn } from './streak';

/** How many locked days the path shows after today. */
export const FUTURE_DAYS = 7;

export type NodeStatus = 'done' | 'missed' | 'today' | 'locked';

export interface PathNode {
  day: string;
  status: NodeStatus;
  isToday: boolean;
  /** Chests earned (done), or to earn if every session until then is finished (today, locked); 0 when missed. */
  chests: number;
}

/** One node per day, from the first day the app was opened to a week after today. */
export function pathNodes(state: SaveState, today: string): PathNode[] {
  const { days } = state;
  // The streak today's session reaches: the one it already reached, or yesterday's + 1.
  const todayStreak = days[today] ? streakOn(days, today) : streakOn(days, addDays(today, -1)) + 1;
  const nodes: PathNode[] = [];
  const last = addDays(today, FUTURE_DAYS);
  for (let day = state.firstDay ?? today, ahead = 0; day <= last; day = addDays(day, 1)) {
    const isToday = day === today;
    if (days[day]) nodes.push({ day, status: 'done', isToday, chests: days[day].chests });
    else if (day < today) nodes.push({ day, status: 'missed', isToday, chests: 0 });
    else nodes.push({ day, status: isToday ? 'today' : 'locked', isToday, chests: chestsForStreak(todayStreak + ahead) });
    if (day >= today) ahead++;
  }
  return nodes;
}
