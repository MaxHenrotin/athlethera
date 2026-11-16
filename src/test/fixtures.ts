import type { DayRecord, Exercise, SaveState } from '../game/state';
import { createInitialState } from '../game/state';

export const exercise = (id: string, over: Partial<Exercise> = {}): Exercise => ({
  id, name: `Exercise ${id}`, instruction: 'Slowly', sets: 3, seconds: 30, restSeconds: 30, addedAt: 0, replaces: null, ...over,
});

export const rec = (done = ['a'], goal = false, pain: string[] = []): DayRecord => ({ done, goal, pain });

/** A save of a player on their own, whose exercises are all in the list and on every day since `from`. */
export const stateWith = (over: Partial<SaveState> & { active?: Exercise[]; from?: string } = {}): SaveState => {
  const { active = [], from = '2026-10-01', ...rest } = over;
  const ids = active.map((e) => e.id);
  return {
    ...createInitialState(), mode: 'solo', firstDay: '2026-10-01',
    exercises: active, list: ids, schedule: ids.length ? { [from]: ids } : {},
    ...rest,
  };
};
