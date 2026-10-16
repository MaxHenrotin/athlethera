import type { Exercise, SaveState } from '../game/state';
import { createInitialState } from '../game/state';

export const exercise = (id: string, over: Partial<Exercise> = {}): Exercise => ({
  id, name: `Exercise ${id}`, instruction: 'Slowly', kind: 'reps', sets: 3, amount: 10, restSeconds: 30, active: true, ...over,
});

export const stateWith = (over: Partial<SaveState> = {}): SaveState => ({ ...createInitialState(), firstDay: '2026-10-01', ...over });
