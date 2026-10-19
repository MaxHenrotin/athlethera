import { addDays } from './clock';
import type { SaveState } from './state';
import { streakOn } from './streak';

/** What an ice block costs, and how many can be held. */
export const FREEZE_PRICE = 50;
export const MAX_FREEZES = 2;

/** Buys an ice block with fish, when there is room for one and fish enough; otherwise changes nothing. */
export function buyFreeze(state: SaveState): SaveState {
  if (state.freezes >= MAX_FREEZES || state.fish < FREEZE_PRICE) return state;
  return { ...state, fish: state.fish - FREEZE_PRICE, freezes: state.freezes + 1 };
}

/**
 * Covers the missed days just before `today` with ice blocks, one each, so the streak holds. Only when that saves a
 * streak: there is one to save, and ice blocks enough for every missed day in a row; otherwise none is spent.
 */
export function coverMissedDays(state: SaveState, today: string): SaveState {
  const kept = (d: string) => !!state.days[d] || state.frozen.includes(d);
  const gap: string[] = [];
  let last = addDays(today, -1);
  while (!kept(last)) {
    if ((state.firstDay && last < state.firstDay) || gap.length === state.freezes) return state;
    gap.unshift(last);
    last = addDays(last, -1);
  }
  if (!gap.length || !streakOn(state.days, last, state.frozen)) return state;
  return { ...state, frozen: [...state.frozen, ...gap], freezes: state.freezes - gap.length };
}
