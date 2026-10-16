import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createInitialState, STATE_VERSION } from '../game/state';
import { exercise, stateWith } from '../test/fixtures';
import { IndexedDbRepository } from './indexedDbRepository';
import { MemoryRepository } from './memoryRepository';
import { migrate, UnsupportedSaveVersionError, type SaveRepository } from './repository';

const saved = stateWith({
  exercises: [exercise('a'), exercise('b', { kind: 'time', amount: 45, active: false })],
  days: { '2026-10-15': { finishedAt: 1, chests: 2, done: ['a'], skipped: ['b'] } },
  session: { day: '2026-10-16', queue: ['a'], index: 0, setsDone: 1, done: [], skipped: [] },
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
      exercises: [exercise('a'), { id: 'x', name: 'No kind' }, null],
      days: { '2026-10-15': saved.days['2026-10-15'], '2026-10-14': { chests: 'two' } },
      firstDay: 42,
      session: { day: '2026-10-16' },
    };
    expect(migrate(raw)).toEqual({ ...saved, exercises: [exercise('a')], firstDay: null, session: null });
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
