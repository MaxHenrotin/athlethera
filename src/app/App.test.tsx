// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exercise, rec, stateWith } from '../test/fixtures';
import { renderApp, TEST_ATHLEPOLIS_URL } from '../test/renderApp';

const NOW = new Date(2026, 9, 16, 18);
const TODAY = '2026-10-16';
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
});

const click = async (el: HTMLElement) => {
  await act(async () => {
    fireEvent.click(el);
  });
};
const wait = async (seconds: number) => {
  await act(async () => {
    vi.advanceTimersByTime(seconds * 1000 + 300);
  });
};
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const chestLink = () => screen.getByRole('link', { name: /Chests earned today/ });

/** Opens today's exercises from the path, then starts one. */
const start = async (name: string) => {
  await click(button("Open today's exercises"));
  await click(button(`Start ${name}`));
};

describe('the path', () => {
  it('sends a new player to add exercises', async () => {
    await renderApp();
    await click(button('Add your exercises'));
    expect(screen.getByRole('heading', { name: 'My exercises' })).toBeTruthy();
  });
  it('shows the streak and today\'s chests', async () => {
    const days = { '2026-10-15': rec(), [TODAY]: rec(1, ['a']) };
    await renderApp({ initial: stateWith({ exercises: [exercise('a')], days }) });
    expect(screen.getByLabelText('2 day streak')).toBeTruthy();
    expect(within(chestLink()).getByText('1/1')).toBeTruthy();
    expect(chestLink().getAttribute('href')).toBe(`${TEST_ATHLEPOLIS_URL}/?reward=athlethera&today=1`);
    expect(chestLink().hasAttribute('target')).toBe(false);
  });
  it('shows the chests still to earn today, and links to Athlepolis without a reward', async () => {
    // Six days in a row up to yesterday: today would be the 7th, with a bonus chest.
    const days = Object.fromEntries([10, 11, 12, 13, 14, 15].map((d) => [`2026-10-${d}`, rec()]));
    await renderApp({ initial: stateWith({ exercises: [exercise('a'), exercise('b')], days }) });
    expect(within(chestLink()).getByText('0/3')).toBeTruthy();
    expect(chestLink().getAttribute('href')).toBe(`${TEST_ATHLEPOLIS_URL}/`);
  });
});

describe('today\'s exercises', () => {
  it('lists the active exercises, done or to do', async () => {
    const exercises = [exercise('a', { name: 'Bridge' }), exercise('b', { name: 'Plank' }), exercise('p', { name: 'Paused', active: false })];
    await renderApp({ initial: stateWith({ exercises, days: { [TODAY]: rec(1, ['a']) } }) });
    await click(button("Open today's exercises"));
    expect(button('Do Bridge again')).toBeTruthy();
    expect(button('Start Plank')).toBeTruthy();
    expect(screen.queryByText('Paused')).toBeNull();
  });
  it('sends the player to their exercises when none is active', async () => {
    const days = { [TODAY]: rec(1, ['a']) };
    await renderApp({ initial: stateWith({ exercises: [exercise('a', { active: false })], days }) });
    await click(button("Open today's exercises"));
    await click(button('Go to my exercises'));
    expect(screen.getByRole('heading', { name: 'My exercises' })).toBeTruthy();
  });
});

describe('a run', () => {
  const bridge = exercise('a', { name: 'Bridge', sets: 2, seconds: 10, restSeconds: 5 });
  /** Each countdown starts once the previous one has rendered the next phase. */
  const runThrough = async () => {
    for (const seconds of [3, 10, 5, 10]) await wait(seconds);
  };

  it('plays every countdown on its own, with no way to skip, then gives the chest', async () => {
    const { repo } = await renderApp({ initial: stateWith({ exercises: [bridge] }) });
    await start('Bridge');
    expect(screen.getByText('Get ready')).toBeTruthy();
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Give up']);
    await wait(3);
    expect(screen.getByText('Set 1 of 2')).toBeTruthy();
    await wait(10);
    expect(screen.getByText('Rest')).toBeTruthy();
    await wait(5);
    expect(screen.getByText('Set 2 of 2')).toBeTruthy();
    await wait(10);
    expect(screen.getByRole('heading', { name: 'Bridge done!' })).toBeTruthy();
    expect(screen.getByText('You earned a chest')).toBeTruthy();
    expect(within(chestLink()).getByText('1/1')).toBeTruthy();
    expect((await repo.load()).days[TODAY]).toEqual({ done: ['a'], chests: 1 });
    await click(button('Back to today'));
    expect(button('Do Bridge again')).toBeTruthy();
  });
  it('gives nothing more for an exercise already done today', async () => {
    await renderApp({ initial: stateWith({ exercises: [bridge], days: { [TODAY]: rec(1, ['a']) } }) });
    await click(button("Open today's exercises"));
    await click(button('Do Bridge again'));
    await runThrough();
    expect(screen.getByText('Already done today: no new chest.')).toBeTruthy();
  });
  it('says when today\'s 3 chests are already earned', async () => {
    const exercises = [exercise('x'), exercise('y'), exercise('z'), bridge];
    await renderApp({ initial: stateWith({ exercises, days: { [TODAY]: rec(3, ['x', 'y', 'z']) } }) });
    await start('Bridge');
    await runThrough();
    expect(screen.getByText("You already have today's 3 chests.")).toBeTruthy();
  });
  it('can be given up, and then counts for nothing', async () => {
    const { repo } = await renderApp({ initial: stateWith({ exercises: [bridge] }) });
    await start('Bridge');
    await wait(5);
    await click(button('Give up'));
    await click(button('Yes, give up'));
    expect(button('Start Bridge')).toBeTruthy();
    expect((await repo.load()).days).toEqual({});
  });
  it('is cancelled when the player leaves the app', async () => {
    const { repo } = await renderApp({ initial: stateWith({ exercises: [bridge] }) });
    await start('Bridge');
    await wait(5);
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(screen.getByRole('alert').textContent).toBe('Bridge was cancelled: you left the app during the exercise.');
    expect(button('Start Bridge')).toBeTruthy();
    expect((await repo.load()).days).toEqual({});
  });
  it('asks the browser to warn before the page is closed', async () => {
    await renderApp({ initial: stateWith({ exercises: [bridge] }) });
    await start('Bridge');
    const leave = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leave);
    expect(leave.defaultPrevented).toBe(true);
  });
});

describe('my exercises', () => {
  it('adds a timed exercise', async () => {
    await renderApp();
    await click(button('Exercises'));
    await click(button('Add an exercise'));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Glute bridge' } });
    fireEvent.change(screen.getByLabelText('Instruction'), { target: { value: 'Lift your hips, hold 2 s.' } });
    await click(button('Save'));
    expect(screen.getByText('Glute bridge')).toBeTruthy();
    expect(screen.getByText('3 sets of 30 s, 30 s rest')).toBeTruthy();
  });
  it('explains why an exercise cannot be saved', async () => {
    await renderApp();
    await click(button('Exercises'));
    await click(button('Add an exercise'));
    await click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('Give the exercise a name.');
  });
  it('edits, moves and deletes exercises', async () => {
    await renderApp({ initial: stateWith({ exercises: [exercise('a', { name: 'Bridge' }), exercise('b', { name: 'Plank' })] }) });
    await click(button('Exercises'));
    await click(button('Move Plank up'));
    const names = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(names()).toEqual(['Plank', 'Bridge']);
    await click(button('Edit Bridge'));
    await click(button('Delete'));
    await click(button('Yes, delete'));
    expect(names()).toEqual(['Plank']);
  });
  it('pauses an exercise', async () => {
    const { stores } = await renderApp({ initial: stateWith({ exercises: [exercise('a', { name: 'Bridge' })] }) });
    await click(button('Exercises'));
    await click(screen.getByRole('switch', { name: 'Bridge active' }));
    expect(stores.save.getState().save.exercises[0].active).toBe(false);
  });
});

describe('storage errors', () => {
  it('says when the save cannot be read', async () => {
    await renderApp({ repo: { load: () => Promise.reject(new Error('x')), update: () => Promise.reject(new Error('x')) } });
    expect(screen.getByRole('heading', { name: "Your progress can't be loaded" })).toBeTruthy();
  });
});
