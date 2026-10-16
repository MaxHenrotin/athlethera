import { describe, expect, it } from 'vitest';
import { fixedClock } from '../game/clock';
import { MemoryRepository } from '../persistence/memoryRepository';
import type { SaveRepository } from '../persistence/repository';
import { exercise, stateWith } from '../test/fixtures';
import { createSaveStore } from './saveStore';

const NOW = new Date(2026, 9, 16, 18).getTime();
const make = (repo: SaveRepository = new MemoryRepository(), now = NOW) => createSaveStore({ repo, clock: fixedClock(now) });

const failing = (on: 'load' | 'update', error = new Error('boom')): SaveRepository => {
  const ok = new MemoryRepository();
  return {
    load: () => (on === 'load' ? Promise.reject(error) : ok.load()),
    update: (fn) => (on === 'update' ? Promise.reject(error) : ok.update(fn)),
  };
};

describe('saveStore', () => {
  it('loads the save and marks today as the first day of a fresh one', async () => {
    const repo = new MemoryRepository();
    const store = make(repo);
    await store.getState().init();
    expect(store.getState().status).toBe('ready');
    expect(store.getState().save.firstDay).toBe('2026-10-16');
    expect((await repo.load()).firstDay).toBe('2026-10-16');
  });
  it('keeps the first day of an existing save', async () => {
    const store = make(new MemoryRepository(stateWith({ firstDay: '2026-10-01' })));
    await store.getState().init();
    expect(store.getState().save.firstDay).toBe('2026-10-01');
  });
  it('shows an error when the save cannot be read', async () => {
    const store = make(failing('load'));
    await store.getState().init();
    expect(store.getState()).toMatchObject({ status: 'error', error: 'read' });
  });
  it('shows an error when a change cannot be written', async () => {
    const store = make(failing('update'));
    await store.getState().saveExercise(exercise('a'));
    expect(store.getState()).toMatchObject({ status: 'error', error: 'write' });
  });
  it('runs a session through the repository', async () => {
    const repo = new MemoryRepository(stateWith({ exercises: [exercise('a', { sets: 1 })] }));
    const store = make(repo);
    await store.getState().init();
    await store.getState().startSession();
    expect(store.getState().save.session?.queue).toEqual(['a']);
    await store.getState().completeSet();
    expect(store.getState().save.days['2026-10-16'].chests).toBe(1);
    expect((await repo.load()).days['2026-10-16']).toBeDefined();
  });
  it('edits the exercise list', async () => {
    const store = make();
    await store.getState().saveExercise(exercise('a'));
    await store.getState().saveExercise(exercise('b'));
    await store.getState().moveExercise('b', -1);
    await store.getState().removeExercise('a');
    expect(store.getState().save.exercises.map((e) => e.id)).toEqual(['b']);
  });
});
