// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exercise, stateWith } from '../test/fixtures';
import { renderApp, TEST_ATHLEPOLIS_URL } from '../test/renderApp';

const NOW = new Date(2026, 9, 16, 18);
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

const click = async (el: HTMLElement) => {
  await act(async () => {
    fireEvent.click(el);
  });
};
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('the path', () => {
  it('sends a new player to add exercises', async () => {
    await renderApp();
    await click(button('Add your exercises'));
    expect(screen.getByRole('heading', { name: 'My exercises' })).toBeTruthy();
  });
  it('shows the streak and today\'s chest button once today is finished', async () => {
    const days = { '2026-10-15': { finishedAt: 0, chests: 1, done: ['a'], skipped: [] }, '2026-10-16': { finishedAt: 0, chests: 2, done: ['a'], skipped: [] } };
    await renderApp({ initial: stateWith({ exercises: [exercise('a')], days }) });
    expect(screen.getByLabelText('2 day streak')).toBeTruthy();
    const link = screen.getByRole('link', { name: /Chests earned today/ });
    expect(within(link).getByText('2/2')).toBeTruthy();
    expect(link.getAttribute('href')).toBe(`${TEST_ATHLEPOLIS_URL}/?reward=athlethera&today=2`);
    expect(link.hasAttribute('target')).toBe(false);
  });
  it('shows the chests still to earn today, and links to Athlepolis without a reward', async () => {
    // Six days in a row up to yesterday: today's session would be the 7th, worth 2 chests.
    const day = { finishedAt: 0, chests: 1, done: ['a'], skipped: [] };
    const days = Object.fromEntries([10, 11, 12, 13, 14, 15].map((d) => [`2026-10-${d}`, day]));
    await renderApp({ initial: stateWith({ exercises: [exercise('a')], days }) });
    const link = screen.getByRole('link', { name: /Chests earned today/ });
    expect(within(link).getByText('0/2')).toBeTruthy();
    expect(link.getAttribute('href')).toBe(`${TEST_ATHLEPOLIS_URL}/`);
  });
});

describe('my exercises', () => {
  it('adds an exercise', async () => {
    await renderApp();
    await click(button('Exercises'));
    await click(button('Add an exercise'));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Glute bridge' } });
    fireEvent.change(screen.getByLabelText('Instruction'), { target: { value: 'Lift your hips, hold 2 s.' } });
    await click(button('Save'));
    expect(screen.getByText('Glute bridge')).toBeTruthy();
    expect(screen.getByText('3 sets of 10 reps, 30 s rest')).toBeTruthy();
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
    await click(screen.getByRole('switch', { name: 'Bridge in sessions' }));
    expect(stores.save.getState().save.exercises[0].active).toBe(false);
  });
});

describe('the session', () => {
  it('runs every set, rests in between, and ends on the recap with the chest', async () => {
    await renderApp({ initial: stateWith({ exercises: [exercise('a', { name: 'Bridge', sets: 2, restSeconds: 20 })] }) });
    await click(button("Start today's session"));
    expect(screen.getByRole('heading', { name: 'Bridge' })).toBeTruthy();
    await click(button('Set done'));
    expect(screen.getByText('Rest')).toBeTruthy();
    await click(button('Skip rest'));
    await click(button('Set done'));
    expect(screen.getByRole('heading', { name: 'Session complete!' })).toBeTruthy();
    expect(screen.getByLabelText('1 day streak')).toBeTruthy();
    const link = screen.getByRole('link', { name: /Chests earned today/ });
    expect(within(link).getByText('1/1')).toBeTruthy();
    expect(link.getAttribute('href')).toBe(`${TEST_ATHLEPOLIS_URL}/?reward=athlethera&today=1`);
  });
  it('ends the rest on its own', async () => {
    await renderApp({ initial: stateWith({ exercises: [exercise('a', { sets: 2, restSeconds: 20 })] }) });
    await click(button("Start today's session"));
    await click(button('Set done'));
    await act(async () => {
      vi.advanceTimersByTime(21_000);
    });
    expect(screen.queryByText('Rest')).toBeNull();
    expect(screen.getByText('Set 2 of 2')).toBeTruthy();
  });
  it('validates a timed set when its timer runs out', async () => {
    await renderApp({ initial: stateWith({ exercises: [exercise('a', { kind: 'time', sets: 1, amount: 30 })] }) });
    await click(button("Start today's session"));
    await click(button('Start timer'));
    await act(async () => {
      vi.advanceTimersByTime(31_000);
    });
    expect(screen.getByRole('heading', { name: 'Session complete!' })).toBeTruthy();
  });
  it('skips and goes back', async () => {
    await renderApp({ initial: stateWith({ exercises: [exercise('a', { name: 'Bridge' }), exercise('b', { name: 'Plank' })] }) });
    await click(button("Start today's session"));
    expect((button('Previous exercise') as HTMLButtonElement).disabled).toBe(true);
    await click(button('Skip exercise'));
    expect(screen.getByRole('heading', { name: 'Plank' })).toBeTruthy();
    await click(button('Previous exercise'));
    expect(screen.getByRole('heading', { name: 'Bridge' })).toBeTruthy();
  });
  it('gives nothing when every exercise is skipped, and lets the player try again', async () => {
    await renderApp({ initial: stateWith({ exercises: [exercise('a', { name: 'Bridge' })] }) });
    await click(button("Start today's session"));
    await click(button('Skip exercise'));
    expect(screen.getByRole('heading', { name: 'No exercise done' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Chests earned today/ })).toBeNull();
    await click(button('Try again'));
    expect(screen.getByRole('heading', { name: 'Bridge' })).toBeTruthy();
  });
  it('resumes where the player left', async () => {
    await renderApp({ initial: stateWith({ exercises: [exercise('a', { name: 'Bridge', restSeconds: 0 })] }) });
    await click(button("Start today's session"));
    await click(button('Set done'));
    await click(button('Close the session'));
    await click(button("Resume today's session"));
    expect(screen.getByText('Set 2 of 3')).toBeTruthy();
  });
  it('shows the recap again from today\'s node', async () => {
    const days = { '2026-10-16': { finishedAt: 0, chests: 1, done: ['a'], skipped: [] } };
    await renderApp({ initial: stateWith({ exercises: [exercise('a', { name: 'Bridge' })], days }) });
    await click(button("See today's session"));
    const recap = screen.getByRole('list', { name: 'Recap' });
    expect(within(recap).getByText('Bridge')).toBeTruthy();
  });
});

describe('storage errors', () => {
  it('says when the save cannot be read', async () => {
    await renderApp({ repo: { load: () => Promise.reject(new Error('x')), update: () => Promise.reject(new Error('x')) } });
    expect(screen.getByRole('heading', { name: "Your progress can't be loaded" })).toBeTruthy();
  });
});
