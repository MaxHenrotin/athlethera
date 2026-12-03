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
  it('opens the chest: its fish are paid', async () => {
    const repo = new MemoryRepository(stateWith({ active: [exercise('a')] }));
    const store = make(repo);
    await store.getState().init();
    await store.getState().validateExercise('a');
    expect(store.getState().save.chest).toHaveLength(1);
    await store.getState().openChest();
    expect(await repo.load()).toMatchObject({ chest: [], fish: store.getState().save.fish });
    expect(store.getState().save.fish).toBeGreaterThan(0);
  });
  it('pays on load what earlier days left in the chest', async () => {
    const reward = { day: '2026-10-15', id: 'a', first: true, fish: 10, goal: 0, milestone: 0 };
    const store = make(new MemoryRepository(stateWith({ chest: [reward] })));
    await store.getState().init();
    expect(store.getState().save).toMatchObject({ chest: [], fish: 10 });
  });
  it('saves the theme the player picks', async () => {
    const repo = new MemoryRepository(stateWith());
    const store = make(repo);
    await store.getState().init();
    await store.getState().setTheme('plain');
    expect(store.getState().save.theme).toBe('plain');
    expect((await repo.load()).theme).toBe('plain');
  });
  it('shows an error when the save cannot be read', async () => {
    const store = make(failing('load'));
    await store.getState().init();
    expect(store.getState()).toMatchObject({ status: 'error', error: 'read' });
  });
  it('shows an error when a change cannot be written', async () => {
    const store = make(failing('update'));
    await store.getState().saveExercise(exercise('a'), null, { today: true, next: true });
    expect(store.getState()).toMatchObject({ status: 'error', error: 'write' });
  });
  it('validates an exercise through the repository', async () => {
    const repo = new MemoryRepository(stateWith({ active: [exercise('a')] }));
    const store = make(repo);
    await store.getState().init();
    await store.getState().validateExercise('a');
    expect(store.getState().save.days['2026-10-16']).toEqual({ done: ['a'], goal: true, pain: [] });
    expect((await repo.load()).days['2026-10-16']).toBeDefined();
  });
  it('records each open, on load and on coming back, and whether an exercise was done then', async () => {
    const repo = new MemoryRepository(stateWith({ active: [exercise('a')] }));
    const store = make(repo);
    await store.getState().init();
    await store.getState().validateExercise('a');
    await store.getState().reopen();
    expect((await repo.load()).opens).toEqual([{ at: NOW, acted: true }, { at: NOW, acted: false }]);
  });
  it('buys a costume with fish, and puts it on or takes it off', async () => {
    const store = make(new MemoryRepository(stateWith({ fish: 500 })));
    await store.getState().init();
    await store.getState().buyCostume('goggles');
    expect(store.getState().save).toMatchObject({ costumes: ['goggles'], costume: 'goggles' });
    await store.getState().wearCostume(null);
    expect(store.getState().save.costume).toBeNull();
  });
  it('edits the exercise list, from today or tomorrow', async () => {
    const store = make();
    await store.getState().saveExercise(exercise('a'), null, { today: true, next: true });
    await store.getState().saveExercise(exercise('b'), null, { today: false, next: true });
    await store.getState().setPlan('a', { today: true, next: false });
    await store.getState().removeExercise('b');
    const { list, schedule } = store.getState().save;
    expect(list).toEqual(['a']);
    expect(schedule).toEqual({ '2026-10-16': ['a'], '2026-10-17': [] });
  });
});
