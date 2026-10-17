import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createInitialState, STATE_VERSION } from '../game/state';
import { exercise, rec, stateWith } from '../test/fixtures';
import { IndexedDbRepository } from './indexedDbRepository';
import { MemoryRepository } from './memoryRepository';
import { migrate, UnsupportedSaveVersionError, type SaveRepository } from './repository';

const saved = stateWith({
  active: [exercise('a', { addedAt: 1 }), exercise('b', { seconds: 45, addedAt: 2 })],
  days: { '2026-10-15': rec(2, ['a', 'b']) },
});

describe('migrate', () => {
  it('starts fresh without a save', () => {
    expect(migrate(undefined)).toEqual(createInitialState());
    expect(migrate('garbage')).toEqual(createInitialState());
  });
  it('keeps a valid save as it is', () => {
    expect(migrate(structuredClone(saved))).toEqual(saved);
  });
  it('refuses a save from a newer version', () => {
    expect(() => migrate({ ...saved, version: STATE_VERSION + 1 })).toThrow(UnsupportedSaveVersionError);
  });
  it('drops the parts it cannot read', () => {
    const raw = {
      ...saved,
      exercises: [...saved.exercises, { id: 'x', name: 'No sets' }, null],
      list: ['a', 'b', 'x', 3],
      schedule: { '2026-10-01': ['a', 'b', 'x'], '2026-10-05': 'b' },
      days: { '2026-10-15': saved.days['2026-10-15'], '2026-10-14': { chests: 'two' } },
      firstDay: 42,
    };
    expect(migrate(raw)).toEqual({ ...saved, firstDay: null });
  });
  it('reads a version 2 save: the active exercises are on every day since the first one', () => {
    const v2 = {
      version: 2,
      firstDay: '2026-10-01',
      exercises: [
        { id: 'a', name: 'Bridge', instruction: 'Hold', sets: 3, seconds: 30, restSeconds: 30, active: true },
        { id: 'p', name: 'Plank', instruction: 'Straight', sets: 2, seconds: 45, restSeconds: 20, active: false },
      ],
      days: { '2026-10-15': { done: ['a'], chests: 1 } },
    };
    expect(migrate(v2)).toEqual(stateWith({
      exercises: [
        { id: 'a', name: 'Bridge', instruction: 'Hold', sets: 3, seconds: 30, restSeconds: 30, addedAt: 0 },
        { id: 'p', name: 'Plank', instruction: 'Straight', sets: 2, seconds: 45, restSeconds: 20, addedAt: 1 },
      ],
      list: ['a', 'p'],
      schedule: { '2026-10-01': ['a'] },
      days: { '2026-10-15': { done: ['a'], chests: 1 } },
    }));
  });
  it('keeps at most 7 version 2 exercises active, pausing the others', () => {
    const exercises = 'abcdefgh'.split('').map((id) => ({ id, name: id, instruction: '', sets: 1, seconds: 30, restSeconds: 0, active: true }));
    expect(migrate({ version: 2, firstDay: '2026-10-01', exercises, days: {} }).schedule).toEqual({ '2026-10-01': 'abcdefg'.split('') });
  });
  it('reads a version 1 save: keeps the timed exercises and the days, drops the rest', () => {
    const v1 = {
      version: 1,
      firstDay: '2026-10-01',
      exercises: [
        { id: 'r', name: 'Bridge', instruction: 'Hold', kind: 'reps', sets: 3, amount: 10, restSeconds: 30, active: true },
        { id: 't', name: 'Plank', instruction: 'Straight', kind: 'time', sets: 2, amount: 45, restSeconds: 20, active: true },
      ],
      days: { '2026-10-15': { finishedAt: 1, chests: 2, done: ['r'], skipped: ['t'] } },
      session: { day: '2026-10-16', queue: ['r'], index: 0, setsDone: 1, done: [], skipped: [] },
    };
    expect(migrate(v1)).toEqual(stateWith({
      exercises: [{ id: 't', name: 'Plank', instruction: 'Straight', sets: 2, seconds: 45, restSeconds: 20, addedAt: 0 }],
      list: ['t'],
      schedule: { '2026-10-01': ['t'] },
      days: { '2026-10-15': { done: ['r'], chests: 2 } },
    }));
  });
});

describe.each<[string, () => SaveRepository]>([
  ['MemoryRepository', () => new MemoryRepository()],
  ['IndexedDbRepository', () => new IndexedDbRepository(`test-${Math.random()}`)],
])('%s', (_, make) => {
  it('loads a fresh state at first', async () => {
    expect(await make().load()).toEqual(createInitialState());
  });
  it('saves what update returns', async () => {
    const repo = make();
    expect(await repo.update(() => saved)).toEqual(saved);
    expect(await repo.load()).toEqual(saved);
  });
  it('leaves the save untouched when update returns null', async () => {
    const repo = make();
    await repo.update(() => saved);
    expect(await repo.update(() => null)).toEqual(saved);
    expect(await repo.load()).toEqual(saved);
  });
});
