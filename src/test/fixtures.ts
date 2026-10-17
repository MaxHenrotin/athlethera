import type { DayRecord, Exercise, SaveState } from '../game/state';
import { createInitialState } from '../game/state';

export const exercise = (id: string, over: Partial<Exercise> = {}): Exercise => ({
  id, name: `Exercise ${id}`, instruction: 'Slowly', sets: 3, seconds: 30, restSeconds: 30, addedAt: 0, replaces: null, ...over,
});

export const rec = (chests = 1, done = ['a']): DayRecord => ({ done, chests });

/** A save whose exercises are all in the list and on every day since `from`. */
export const stateWith = (over: Partial<SaveState> & { active?: Exercise[]; from?: string } = {}): SaveState => {
  const { active = [], from = '2026-10-01', ...rest } = over;
  const ids = active.map((e) => e.id);
  return {
    ...createInitialState(), firstDay: '2026-10-01',
    exercises: active, list: ids, schedule: ids.length ? { [from]: ids } : {},
    ...rest,
  };
};
