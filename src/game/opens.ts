import { dayKey } from './clock';
import type { SaveState } from './state';

/** How long the app must stay out of sight for coming back to count as a new open. */
export const OPEN_GAP_MS = 30 * 60 * 1000;

/** Records that the player opened the app at `now`, with no exercise done yet. */
export const recordOpen = (state: SaveState, now: number): SaveState =>
  ({ ...state, opens: [...state.opens, { at: now, acted: false }] });

/** Marks the latest open as one that led to an exercise done; changes nothing when there is none or it already counts. */
export function markAction(state: SaveState): SaveState {
  const last = state.opens[state.opens.length - 1];
  if (!last || last.acted) return state;
  return { ...state, opens: [...state.opens.slice(0, -1), { ...last, acted: true }] };
}

/**
 * Whether the latest open is the first one on `today`: the player is back on a new day. Opens recorded less than
 * `OPEN_GAP_MS` apart are one and the same.
 */
export function firstOpenToday(state: SaveState, today: string): boolean {
  const last = state.opens[state.opens.length - 1];
  return !!last && dayKey(last.at) === today && !state.opens.some((o) => dayKey(o.at) === today && o.at <= last.at - OPEN_GAP_MS);
}
