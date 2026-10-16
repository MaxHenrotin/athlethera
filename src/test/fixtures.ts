import type { DayRecord, Exercise, SaveState } from '../game/state';
import { createInitialState } from '../game/state';

export const exercise = (id: string, over: Partial<Exercise> = {}): Exercise => ({
  id, name: `Exercise ${id}`, instruction: 'Slowly', sets: 3, seconds: 30, restSeconds: 30, active: true, ...over,
});

export const rec = (chests = 1, done = ['a']): DayRecord => ({ done, chests });

export const stateWith = (over: Partial<SaveState> = {}): SaveState => ({ ...createInitialState(), firstDay: '2026-10-01', ...over });
