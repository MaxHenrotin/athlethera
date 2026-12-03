import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createInitialState, STATE_VERSION } from '../game/state';
import { exercise, rec, stateWith } from '../test/fixtures';
import { IndexedDbRepository } from './indexedDbRepository';
import { MemoryRepository } from './memoryRepository';
import { migrate, UnsupportedSaveVersionError, type SaveRepository } from './repository';

const saved = stateWith({
  active: [exercise('a', { addedAt: 1 }), exercise('b', { seconds: 45, addedAt: 2 })],
  days: { '2026-10-15': rec(['a', 'b']) },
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
  it('keeps today\'s plan as it was before its first change', () => {
    const planned = { ...saved, planned: { day: '2026-10-16', ids: ['a'] } };
    expect(migrate(structuredClone(planned))).toEqual(planned);
    expect(migrate({ ...saved, planned: { day: 3 } }).planned).toBeNull();
  });
  it('keeps whether the rules were opened', () => {
    expect(migrate({ ...saved, rulesSeen: true }).rulesSeen).toBe(true);
  });
  it('keeps the exercises counted in reps, and the exercises stopped because of pain', () => {
    const kept = { ...saved, exercises: [exercise('a', { seconds: 0, reps: 12 }), exercise('b')], days: { '2026-10-15': rec(['a', 'b'], false, ['b']) } };
    expect(migrate(structuredClone(kept))).toEqual(kept);
    expect(migrate({ ...saved, days: { '2026-10-15': { done: ['a'], goal: false, pain: ['b', 3] } } }).days['2026-10-15'].pain).toEqual([]);
  });
  it('keeps the rewards waiting in the chest, and drops those it cannot read', () => {
    const reward = { day: '2026-10-15', id: 'a', first: true, fish: 10, goal: 0, milestone: 0 };
    const kept = { ...saved, chest: [reward] };
    expect(migrate(structuredClone(kept))).toEqual(kept);
    expect(migrate({ ...saved, chest: [reward, { day: 3 }, 'x'] }).chest).toEqual([reward]);
  });
  it('keeps the costumes bought and the one worn, and drops those it cannot read', () => {
    const kept = { ...saved, costumes: ['scarf' as const, 'medal' as const], costume: 'medal' as const };
    expect(migrate(structuredClone(kept))).toEqual(kept);
    expect(migrate({ ...saved, costumes: ['scarf', 'cape', 3], costume: 'goggles' })).toMatchObject({ costumes: ['scarf'], costume: null });
  });
  it('keeps when the app was opened and whether an exercise was done then', () => {
    const kept = { ...saved, opens: [{ at: 1000, acted: true }, { at: 5000, acted: false }] };
    expect(migrate(structuredClone(kept))).toEqual(kept);
    expect(migrate({ ...saved, opens: [{ at: 1000, acted: true }, { at: 'x' }, 3] }).opens).toEqual([{ at: 1000, acted: true }]);
  });
  it('reads a version 12 save: no costume yet, and no open recorded', () => {
    expect(migrate({ ...saved, version: 12, costumes: undefined, costume: undefined, opens: undefined })).toEqual(saved);
  });
  it('reads a version 11 save: the chest is empty, its fish were paid at once', () => {
    expect(migrate({ ...saved, version: 11, chest: undefined })).toEqual(saved);
  });
  it('keeps the theme the player picked', () => {
    expect(migrate({ ...saved, theme: 'plain' }).theme).toBe('plain');
    expect(migrate({ ...saved, theme: 'neon' }).theme).toBe('floes');
    expect(migrate({ ...saved, theme: 'islands' }).theme).toBe('floes');
  });
  it('reads a version 10 save: the floes, until the player picks a theme', () => {
    expect(migrate({ ...saved, version: 10, theme: undefined })).toEqual(saved);
  });
  it('reads a version 9 save: no exercise was stopped because of pain', () => {
    expect(migrate({ ...saved, version: 9, days: { '2026-10-15': { done: ['a', 'b'], goal: false } } })).toEqual(saved);
  });
  it('keeps the ice blocks, the days they covered and the badges', () => {
    const kept = { ...saved, freezes: 2, frozen: ['2026-10-14'], milestones: [3, 7] };
    expect(migrate(structuredClone(kept))).toEqual(kept);
    expect(migrate({ ...saved, freezes: 9, frozen: [3], milestones: [4, 'x'] })).toMatchObject({ freezes: 2, frozen: [], milestones: [] });
  });
  it('keeps how the player uses the app: their goal, or their physio, the plan\'s stages and prescribed exercises', () => {
    const solo = { ...saved, goal: 'mobility' as const };
    expect(migrate(structuredClone(solo))).toEqual(solo);
    const patient = {
      ...saved, mode: 'patient' as const, physio: { name: 'Alex', practice: 'Demo' },
      stageNotes: { '2026-10-01': { name: 'Mobility', note: 'Gently.' } },
      exercises: [exercise('a', { illustration: 'squat', prescribed: true }), exercise('b')],
    };
    expect(migrate(structuredClone(patient))).toEqual(patient);
    expect(migrate({ ...saved, mode: 'x', goal: 'x', physio: 'x', stageNotes: { d: 3 } }))
      .toMatchObject({ mode: null, goal: null, physio: null, stageNotes: {} });
  });
  it('reads a version 8 save as a player on their own', () => {
    expect(migrate({ ...saved, version: 8, mode: undefined, goal: undefined, physio: undefined, stageNotes: undefined })).toEqual(saved);
  });
  it('reads a version 7 save: no ice block, no badge yet', () => {
    expect(migrate({ ...saved, version: 7, freezes: undefined, frozen: undefined, milestones: undefined })).toEqual(saved);
  });
  it('keeps the fish saved', () => {
    expect(migrate({ ...saved, fish: 35 }).fish).toBe(35);
    expect(migrate({ ...saved, fish: -3 }).fish).toBe(0);
  });
  it('reads a version 6 save: no goal reached yet, and the fish its days would have paid', () => {
    const v6 = { ...saved, version: 6, fish: undefined, days: { '2026-10-15': { done: ['a', 'b'] }, '2026-10-14': { done: ['a', 'b', 'c', 'd'] } } };
    expect(migrate(v6)).toEqual({ ...saved, fish: 50, days: { '2026-10-15': rec(['a', 'b']), '2026-10-14': rec(['a', 'b', 'c', 'd']) } });
  });
  it('reads a version 5 save: the chests of each day are dropped', () => {
    const v5 = { ...saved, version: 5, fish: undefined, days: { '2026-10-15': { done: ['a', 'b'], chests: 2 } } };
    expect(migrate(v5)).toEqual({ ...saved, fish: 20 });
  });
  it('reads a version 4 save: the rules were never opened', () => {
    const v4 = { ...saved, version: 4, rulesSeen: undefined, fish: undefined };
    expect(migrate(v4)).toEqual({ ...saved, rulesSeen: false, fish: 20 });
  });
  it('reads a version 3 save: no version replaced another, nothing planned yet', () => {
    const v3 = {
      version: 3, firstDay: '2026-10-01', list: ['a'], schedule: { '2026-10-01': ['a'] }, days: {},
      exercises: [{ id: 'a', name: 'Bridge', instruction: '', sets: 3, seconds: 30, restSeconds: 30, addedAt: 5 }],
    };
    expect(migrate(v3)).toEqual(stateWith({
      exercises: [{ id: 'a', name: 'Bridge', instruction: '', sets: 3, seconds: 30, restSeconds: 30, addedAt: 5, replaces: null }],
      list: ['a'], schedule: { '2026-10-01': ['a'] },
    }));
  });
  it('drops the parts it cannot read', () => {
    const raw = {
      ...saved,
      exercises: [...saved.exercises, { id: 'x', name: 'No sets' }, null],
      list: ['a', 'b', 'x', 3],
      schedule: { '2026-10-01': ['a', 'b', 'x'], '2026-10-05': 'b' },
      days: { '2026-10-15': saved.days['2026-10-15'], '2026-10-14': { done: 'two' } },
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
        { id: 'a', name: 'Bridge', instruction: 'Hold', sets: 3, seconds: 30, restSeconds: 30, addedAt: 0, replaces: null },
        { id: 'p', name: 'Plank', instruction: 'Straight', sets: 2, seconds: 45, restSeconds: 20, addedAt: 1, replaces: null },
      ],
      list: ['a', 'p'],
      schedule: { '2026-10-01': ['a'] },
      days: { '2026-10-15': rec(['a']) }, fish: 10,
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
      exercises: [{ id: 't', name: 'Plank', instruction: 'Straight', sets: 2, seconds: 45, restSeconds: 20, addedAt: 0, replaces: null }],
      list: ['t'],
      schedule: { '2026-10-01': ['t'] },
      days: { '2026-10-15': rec(['r']) }, fish: 10,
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
