// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { goalBonus } from '../game/fish';
import { exercisesOn } from '../game/schedule';
import { tones } from '../test/audio';
import { exercise, rec, stateWith } from '../test/fixtures';
import { renderApp } from '../test/renderApp';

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
/** The fish counter in the top bar, which opens the shop. */
const fish = (n: number) => button(`${n} fish, open the shop`);
/** The chest of today's goal, as the done screen lists it. */
const GOAL = `Today's goal: +${goalBonus(TODAY)} fish`;
/** Today's progress in the top bar. */
const progress = () => screen.getByRole('img', { name: /^Today: \d+ of \d+ done$/ });
/** The rewards listed in the open chest, without their icons. */
const rewards = () => within(screen.getByRole('list', { name: 'Rewards' })).getAllByRole('listitem')
  .map((li) => [...li.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(''));
/** Back on the path from the done screen, taps the chest at the top right: returns what it holds. */
const openChest = async () => {
  await click(button('Back to path'));
  await click(button('Open your chest'));
  return rewards();
};
const collect = () => click(button('Collect'));
/** The ball flying from today's island to the streak. */
const flying = () => [...document.querySelectorAll('[class*="flying"]')];

const bridge = exercise('a', { name: 'Bridge', sets: 2, seconds: 10, restSeconds: 5 });
/** Each countdown starts once the previous one has rendered the next phase. */
const runThrough = async () => {
  for (const seconds of [3, 10, 5, 10]) await wait(seconds);
};
/** Taps an exercise's cube on the path, then the play button of its bubble. */
const start = async (cube: string, name = 'Bridge') => {
  await click(button(cube));
  await click(button(`Start ${name}`));
};

describe('the first screen', () => {
  it('asks how the player will use Floe, then lets a player on their own pick a goal and add exercises', async () => {
    const { stores } = await renderApp({ fresh: true });
    expect(screen.getByRole('heading', { name: 'How will you use Floe?' })).toBeTruthy();
    expect(screen.queryByRole('navigation')).toBeNull();
    await click(button(/I'm training on my own/));
    await click(button('Get stronger'));
    expect(stores.save.getState().save).toMatchObject({ mode: 'solo', goal: 'strength' });
    expect(button('Add your exercises')).toBeTruthy();
    await click(button('Exercises'));
    expect(button('Add an exercise')).toBeTruthy();
  });
  it('turns down a code that matches no plan, without leaving the screen', async () => {
    await renderApp({ fresh: true });
    await click(button(/My physio set my exercises/));
    fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'ABC-123' } });
    await click(button('Continue'));
    expect(screen.getByRole('alert').textContent).toMatch('No plan matches this code');
  });
  it('loads the physio\'s plan from the demo code: its stages, then its exercises on the path', async () => {
    const { stores } = await renderApp({ fresh: true });
    await click(button(/My physio set my exercises/));
    await click(button('Use the demo code'));
    await click(button('Continue'));
    expect(screen.getByRole('heading', { name: 'Your plan is ready' })).toBeTruthy();
    expect(within(screen.getByRole('list', { name: 'Stages' })).getAllByRole('listitem')).toHaveLength(3);
    await click(button('Start my plan'));
    expect(stores.save.getState().save.mode).toBe('patient');
    expect(button('Heel slide, today: to do')).toBeTruthy();
    await click(button('My plan'));
    expect(screen.getByRole('region', { name: 'Stage 1: Mobility' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Stage 2: Strength' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add an exercise' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Edit / })).toBeNull();
  });
  it('signs each stage of the plan on the path, with what the physio said about it', async () => {
    await renderApp({ fresh: true });
    await click(button(/My physio set my exercises/));
    await click(button('Use the demo code'));
    await click(button('Continue'));
    await click(button('Start my plan'));
    expect(button('Stage 2: Strength, to come')).toBeTruthy();
    await click(button('Stage 1: Mobility, under way'));
    expect(screen.getByRole('dialog', { name: 'Stage 1: Mobility' }).textContent).toMatch('Get the knee moving again');
  });
  it('says practice accounts are coming soon', async () => {
    await renderApp({ fresh: true });
    await click(button(/My physio set my exercises/));
    await click(button('Sign in to my practice account'));
    expect(screen.getByRole('dialog', { name: 'Practice accounts' })).toBeTruthy();
  });
});

describe('the path', () => {
  it('signs no stage while the plan has stayed the same', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    expect(screen.queryByRole('button', { name: /^Stage / })).toBeNull();
  });
  it('signs a stage per plan change, which the AI will explain', async () => {
    const b = exercise('b');
    await renderApp({ initial: stateWith({ active: [bridge, b], schedule: { '2026-10-01': ['a'], '2026-10-10': ['a', 'b'] } }) });
    expect(button('Stage 1, done')).toBeTruthy();
    await click(button('Stage 2, under way'));
    expect(screen.getByRole('dialog', { name: 'Stage 2' }).textContent).toMatch('Soon the AI');
  });
  it('sends a new player to add exercises with a plain + button', async () => {
    await renderApp();
    expect(screen.queryByText('ADD EXERCISES')).toBeNull();
    await click(button('Add your exercises'));
    expect(screen.getByRole('heading', { name: 'My exercises' })).toBeTruthy();
  });
  it('shows the streak and today\'s progress, and links nowhere', async () => {
    const days = { '2026-10-15': rec(), [TODAY]: rec(['a']) };
    await renderApp({ initial: stateWith({ active: [bridge], days }) });
    expect(screen.getByLabelText('2 day streak')).toBeTruthy();
    expect(progress().getAttribute('aria-label')).toBe('Today: 1 of 1 done');
    expect(within(progress()).getByText('1/1')).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });
  it('shows the fish, and opens the shop: ice blocks now, the rest soon', async () => {
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge], fish: 60 }) });
    await click(fish(60));
    const shop = screen.getByRole('dialog', { name: 'Shop' });
    expect(within(shop).getByText(/Seal costumes/)).toBeTruthy();
    expect(within(shop).getByText(/Custom balls/)).toBeTruthy();
    expect(within(shop).getByText(/Floe Plus/)).toBeTruthy();
    expect(within(shop).getAllByText('Soon').length).toBe(3);
    expect(within(shop).getByText('0 of 2')).toBeTruthy();
    await click(within(shop).getByRole('button', { name: 'Buy an ice block for 50 fish' }));
    expect(within(shop).getByText('1 of 2')).toBeTruthy();
    expect((within(shop).getByRole('button', { name: 'Buy an ice block for 50 fish' }) as HTMLButtonElement).disabled).toBe(true);
    expect(await repo.load()).toMatchObject({ fish: 10, freezes: 1 });
    await click(within(shop).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fish(10)).toBeTruthy();
  });
  it('leaves Floe Plus out of a patient\'s shop: their practice pays', async () => {
    await renderApp({ initial: stateWith({ active: [bridge], mode: 'patient' }) });
    await click(fish(0));
    expect(within(screen.getByRole('dialog', { name: 'Shop' })).queryByText(/Floe Plus/)).toBeNull();
  });
  it('covers a missed day with an ice block when the app opens, so the streak holds', async () => {
    const days = { '2026-10-13': rec(), '2026-10-14': rec() };
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge], firstDay: '2026-10-13', days, freezes: 1 }) });
    expect(screen.getByLabelText('2 day streak')).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Thu 15: frozen' })).toBeTruthy();
    expect(await repo.load()).toMatchObject({ freezes: 0, frozen: ['2026-10-15'] });
  });
  it('shows the badges in the streak bubble, earned or not yet', async () => {
    await renderApp({ initial: stateWith({ active: [bridge], milestones: [3, 7] }) });
    await click(button('0 day streak'));
    const badges = within(screen.getByRole('list', { name: 'Badges' })).getAllByRole('listitem');
    expect(badges.map((b) => b.getAttribute('aria-label'))).toEqual([
      '3 days: earned', '7 days: earned', '14 days: not yet', '30 days: not yet', '50 days: not yet', '100 days: not yet',
    ]);
  });
  it('shows what is left to do today', async () => {
    await renderApp({ initial: stateWith({ active: [bridge, exercise('b')] }) });
    expect(within(progress()).getByText('0/2')).toBeTruthy();
  });
  it('shows every exercise of every day, done, missed, to do or locked', async () => {
    const days = { '2026-10-14': rec(['a']) };
    await renderApp({ initial: stateWith({ active: [bridge], firstDay: '2026-10-14', days }) });
    expect(button('Bridge, Wed 14: done')).toBeTruthy();
    expect(button('Bridge, Thu 15: missed')).toBeTruthy();
    expect(button('Bridge, today: to do')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Bridge, Sat 17: locked' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Thu 15: missed' })).toBeTruthy();
  });
  it('opens a bubble on an exercise, closed by a tap elsewhere', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await click(button('Bridge, today: to do'));
    const bubble = screen.getByRole('dialog', { name: 'Bridge' });
    const chips = within(bubble).getByRole('img', { name: '2 sets of 10 s, 5 s rest' });
    expect(chips.textContent).toBe('2 × 10 s 5 s');
    expect(within(bubble).getByRole('img', { name: '0:25 in all' })).toBeTruthy();
    await click(screen.getByLabelText('Your path'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('explains the rules from the streak, in a bubble closed by a tap elsewhere or on the streak again', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await click(button('0 day streak'));
    const rules = screen.getByRole('dialog', { name: 'How Floe works' });
    expect(within(rules).getByText(/piles up snow on today's island/)).toBeTruthy();
    await click(screen.getByLabelText('Your path'));
    expect(screen.queryByRole('dialog')).toBeNull();
    await click(button('0 day streak'));
    await click(button('0 day streak'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('suggests the home screen in a browser tab, not in the installed app', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await click(button('0 day streak'));
    expect(within(screen.getByRole('dialog')).getByText(/Add Floe to your home screen/)).toBeTruthy();
  });
  it('leaves the home screen out of the rules in the installed app', async () => {
    const installed = vi.spyOn(window, 'matchMedia').mockImplementation((media) => ({ matches: media === '(display-mode: standalone)', media } as MediaQueryList));
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await click(button('0 day streak'));
    expect(within(screen.getByRole('dialog')).queryByText(/home screen/)).toBeNull();
    installed.mockRestore();
  });
  it('marks the streak with a red ! until the rules are opened once', async () => {
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge] }) });
    expect(button('0 day streak').textContent).toContain('!');
    await click(button('0 day streak'));
    await click(button('0 day streak'));
    expect(button('0 day streak').textContent).not.toContain('!');
    expect((await repo.load()).rulesSeen).toBe(true);
  });
  it('shows one bubble at a time', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await click(button('Bridge, today: to do'));
    await click(button('0 day streak'));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('dialog', { name: 'How Floe works' })).toBeTruthy();
    await click(button('Bridge, today: to do'));
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('dialog', { name: 'Bridge' })).toBeTruthy();
  });
});

describe('a run', () => {
  it('plays every countdown on its own, then counts the exercise', async () => {
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    const title = () => screen.getByRole('heading', { level: 2 }).textContent;
    const set = () => screen.getByRole('img', { name: /^Set \d of 2$/ }).getAttribute('aria-label');
    expect([title(), set()]).toEqual(['Bridge', 'Set 1 of 2']);
    expect(screen.getByText('Get in position')).toBeTruthy();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Stop', 'Ask the seal', 'Pause', 'Finish set', 'Stop because of pain']);
    await wait(3);
    expect([title(), set()]).toEqual(['Bridge', 'Set 1 of 2']);
    expect(screen.getByText('Do your reps')).toBeTruthy();
    await wait(10);
    expect([title(), set()]).toEqual(['Rest', 'Set 2 of 2']);
    expect(screen.getByText('Up next: set 2 of 2')).toBeTruthy();
    await wait(5);
    expect([title(), set()]).toEqual(['Bridge', 'Set 2 of 2']);
    await wait(10);
    expect(screen.getByRole('heading', { name: 'Bridge done!' })).toBeTruthy();
    expect(screen.getByText('Your chest is waiting at the top right.')).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Rewards' })).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect((await repo.load()).days[TODAY]).toEqual({ done: ['a'], goal: true, pain: [] });
    expect(await openChest()).toEqual(['Streak +1', 'Snow piling up', '+10 fish', GOAL]);
    expect(button('Bridge, today: done')).toBeTruthy();
  });
  it('beeps on the last 3 seconds of every countdown, then a longer, higher beep when it ends', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    tones.length = 0;
    await wait(3);
    expect(tones).toEqual([880, 880, 880, 1320]);
    await wait(6);
    expect(tones).toHaveLength(4);
    await wait(4);
    expect(tones).toEqual([880, 880, 880, 1320, 880, 880, 880, 1320]);
  });
  it('counts down the time left on the whole run', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    const left = () => screen.getByRole('timer', { name: 'Time left' }).textContent;
    expect(left()).toBe('0:28');
    await wait(3);
    expect(left()).toBe('0:25');
    await wait(4);
    expect(left()).toBe('0:21');
  });
  it('keeps the rewards in the chest: the island, the streak and the fish wait until it is opened', async () => {
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    await runThrough();
    await click(button('Back to path'));
    expect(button('Bridge, today: done')).toBeTruthy();
    expect(within(progress()).getByText('1/1')).toBeTruthy();
    expect(document.querySelectorAll('[class*="spire"], [class*="mound"]')).toHaveLength(0);
    expect(screen.getByLabelText('0 day streak')).toBeTruthy();
    expect(fish(0)).toBeTruthy();
    expect((await repo.load()).chest).toHaveLength(1);
    await click(button('Open your chest'));
    await click(within(screen.getByRole('dialog', { name: 'Your chest' })).getByRole('button', { name: 'Collect' }));
    expect(screen.queryByRole('button', { name: 'Open your chest' })).toBeNull();
    expect(fish(10 + goalBonus(TODAY))).toBeTruthy();
    expect((await repo.load()).chest).toEqual([]);
  });
  it('plays the rewards on the path once the chest is open: the snow piles up, the ball flies to the streak', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    await runThrough();
    await openChest();
    await collect();
    expect(document.querySelectorAll('[class*="sprout"]')).toHaveLength(4);
    expect(document.querySelectorAll('[class*="greening"]')).toHaveLength(1);
    expect(flying()).toHaveLength(1);
    expect(within(progress()).getByText('1/1')).toBeTruthy();
    expect(screen.getByLabelText('0 day streak')).toBeTruthy();
    fireEvent.animationEnd(flying()[0]);
    expect(flying()).toHaveLength(0);
    expect(screen.getByLabelText('1 day streak')).toBeTruthy();
    await wait(6);
    expect(document.querySelectorAll('[class*="sprout"]')).toHaveLength(0);
  });
  it('keeps the streak going on a 7th day, like any other day', async () => {
    const days = Object.fromEntries([10, 11, 12, 13, 14, 15].map((d) => [`2026-10-${d}`, rec()]));
    await renderApp({ initial: stateWith({ active: [bridge], days }) });
    await start('Bridge, today: to do');
    await runThrough();
    expect(await openChest()).toEqual(['Streak +1', 'Snow piling up', '+10 fish', GOAL, '7-day badge: +20 fish']);
    await collect();
    expect(flying()).toHaveLength(1);
    fireEvent.animationEnd(flying()[0]);
    expect(screen.getByLabelText('7 day streak')).toBeTruthy();
  });
  it('leaves the streak out of the rewards after the day\'s first exercise', async () => {
    await renderApp({ initial: stateWith({ active: [bridge, exercise('b')], days: { [TODAY]: rec(['b']) } }) });
    await start('Bridge, today: to do');
    await runThrough();
    expect(await openChest()).toEqual(['Snow piling up', '+10 fish', GOAL]);
    await collect();
    expect(flying()).toHaveLength(0);
    expect(within(progress()).getByText('2/2')).toBeTruthy();
  });
  it('pays the fish of an exercise, and the goal\'s only once every exercise of today is done', async () => {
    await renderApp({ initial: stateWith({ active: [bridge, exercise('b')], fish: 5 }) });
    await start('Bridge, today: to do');
    await runThrough();
    expect(await openChest()).toEqual(['Streak +1', 'Snow piling up', '+10 fish']);
    expect(fish(5)).toBeTruthy();
    await collect();
    expect(fish(15)).toBeTruthy();
  });
  it('pays no fish past the 3rd exercise of the day, but still opens the chest', async () => {
    const active = [exercise('x'), exercise('y'), exercise('z'), bridge];
    await renderApp({ initial: stateWith({ active, days: { [TODAY]: rec(['x', 'y', 'z']) } }) });
    await start('Bridge, today: to do');
    await runThrough();
    expect(await openChest()).toEqual(['Snow piling up', GOAL]);
  });
  it('gives nothing more for an exercise already done today', async () => {
    await renderApp({ initial: stateWith({ active: [bridge], days: { [TODAY]: rec(['a']) } }) });
    await start('Bridge, today: done');
    await runThrough();
    expect(screen.getByText('Already done today.')).toBeTruthy();
    expect(screen.queryByText(/Your chest/)).toBeNull();
    await click(button('Back to path'));
    expect(screen.queryByRole('button', { name: 'Open your chest' })).toBeNull();
    expect(flying()).toHaveLength(0);
  });
  it('plays no rewards again after a run that changed nothing', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    await runThrough();
    await openChest();
    await collect();
    await start('Bridge, today: done');
    await runThrough();
    await click(button('Back to path'));
    expect(document.querySelectorAll('[class*="sprout"]')).toHaveLength(0);
    expect(flying()).toHaveLength(0);
  });
  it('changes nothing when done from another day', async () => {
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge], firstDay: '2026-10-15' }) });
    await start('Bridge, Thu 15: missed');
    await runThrough();
    expect(screen.getByText("Only today's exercises count.")).toBeTruthy();
    expect((await repo.load()).days).toEqual({});
  });
  it('runs a past exercise again, done or missed, without changing anything', async () => {
    const days = { '2026-10-14': rec(['a']) };
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge], firstDay: '2026-10-14', days }) });
    await start('Bridge, Wed 14: done');
    await runThrough();
    expect(screen.getByText("Only today's exercises count.")).toBeTruthy();
    expect((await repo.load()).days).toEqual(days);
  });
  it('can be stopped, and then counts for nothing', async () => {
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    await wait(5);
    await click(button('Stop'));
    await click(button('Yes, stop'));
    expect(button('Bridge, today: to do')).toBeTruthy();
    expect((await repo.load()).days).toEqual({});
  });
  it('keeps going when the player leaves the app, and counts once it is done', async () => {
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    await wait(3);
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('blur'));
    });
    await wait(10);
    await wait(5);
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await wait(10);
    expect(screen.getByRole('heading', { name: 'Bridge done!' })).toBeTruthy();
    expect((await repo.load()).days[TODAY]?.done).toEqual(['a']);
  });
  it('asks to take it easy after a stop for pain that changed nothing, without saying it counts', async () => {
    await renderApp({ initial: stateWith({ active: [bridge], days: { [TODAY]: rec(['a']) } }) });
    await start('Bridge, today: done');
    await click(button('Stop because of pain'));
    expect(screen.getByRole('heading', { name: 'Take it easy' })).toBeTruthy();
    expect(screen.queryByText(/still counts/)).toBeNull();
  });
  it('pauses a set and a rest, and resumes each where it was', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    const title = () => screen.getByRole('heading', { level: 2 }).textContent;
    const left = () => screen.getByRole('timer', { name: 'Time left' }).textContent;
    await wait(3);
    await wait(4);
    await click(button('Pause'));
    const paused = left();
    expect(screen.getByText('Paused')).toBeTruthy();
    await wait(30);
    expect([title(), left()]).toEqual(['Bridge', paused]);
    await click(button('Resume'));
    await wait(6);
    expect(title()).toBe('Rest');
    await click(button('Pause'));
    await wait(30);
    expect(title()).toBe('Rest');
    await click(button('Resume'));
    await wait(5);
    expect(title()).toBe('Bridge');
    expect(screen.getByRole('img', { name: 'Set 2 of 2' })).toBeTruthy();
  });
  it('finishes a timed set early, straight to the rest, and still counts', async () => {
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    expect((button('Finish set') as HTMLButtonElement).disabled).toBe(true);
    await wait(3);
    await wait(2);
    await click(button('Finish set'));
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Rest');
    expect(screen.queryByRole('button', { name: 'Finish set' })).toBeNull();
    await wait(5);
    await click(button('Finish set'));
    expect(screen.getByRole('heading', { name: 'Bridge done!' })).toBeTruthy();
    expect((await repo.load()).days[TODAY]?.done).toEqual(['a']);
  });
  it('runs an exercise counted in reps: no countdown, each set ends on Done, the rests stay timed', async () => {
    const squats = exercise('a', { name: 'Squats', sets: 2, seconds: 0, reps: 12, restSeconds: 5 });
    const { repo } = await renderApp({ initial: stateWith({ active: [squats] }) });
    await start('Squats, today: to do', 'Squats');
    await wait(3);
    expect(screen.getByRole('img', { name: '12 reps' })).toBeTruthy();
    expect(screen.queryByRole('timer')).toBeNull();
    await wait(60);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Squats');
    await click(button('Done'));
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Rest');
    await wait(5);
    await click(button('Done'));
    expect(screen.getByRole('heading', { name: 'Squats done!' })).toBeTruthy();
    expect((await repo.load()).days[TODAY]?.done).toEqual(['a']);
  });
  it('stops because of pain, with a safety line: the exercise counts, and its cube shows an orange check', async () => {
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    expect(screen.getByText(/Stop if you feel unusual pain/)).toBeTruthy();
    await wait(5);
    await click(button('Stop because of pain'));
    expect((await repo.load()).days[TODAY]).toEqual({ done: ['a'], goal: true, pain: ['a'] });
    expect(screen.getByRole('heading', { name: 'Take it easy' })).toBeTruthy();
    expect(screen.getByText(/Don't push through pain/)).toBeTruthy();
    expect(screen.getByText(/talk to a physio or a doctor/)).toBeTruthy();
    expect(screen.getByText('Bridge still counts for today.')).toBeTruthy();
    expect(screen.queryByText(/Your chest/)).toBeNull();
    await click(button('Back to path'));
    const cube = button('Bridge, today: stopped because of pain');
    expect(cube.className).toMatch(/cube_pain/);
    expect(cube.querySelector('[class*="icon"]')).toBeTruthy();
    expect(button('Open your chest')).toBeTruthy();
  });
  it('asks the browser to warn before the page is closed', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    const leave = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leave);
    expect(leave.defaultPrevented).toBe(true);
  });
});

describe('AI, coming soon', () => {
  it('shows where AI will help in the editor, without closing it', async () => {
    await renderApp();
    await click(button('Add your exercises'));
    await click(button('Add an exercise'));
    await click(button('Describe it'));
    const soon = screen.getByRole('dialog', { name: 'Describe it out loud' });
    expect(within(soon).getByText('AI')).toBeTruthy();
    await click(within(soon).getByRole('button', { name: 'Got it' }));
    expect(screen.queryByRole('dialog', { name: 'Describe it out loud' })).toBeNull();
    await click(button('Make a visual'));
    await click(within(screen.getByRole('dialog', { name: 'A picture of the move' })).getByRole('button', { name: 'Got it' }));
    expect(screen.getByRole('dialog', { name: 'New exercise' })).toBeTruthy();
  });
  it('lets the player ask the seal during a run, which keeps going', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await start('Bridge, today: to do');
    await click(button('Ask the seal'));
    expect(screen.getByRole('dialog', { name: 'Ask the seal' })).toBeTruthy();
    await wait(3);
    await click(button('Got it'));
    expect(screen.getByText('Do your reps')).toBeTruthy();
  });
});

describe('my exercises', () => {
  const add = async (name: string) => {
    await click(button('Exercises'));
    await click(button('Add an exercise'));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: name } });
  };
  it('adds a timed exercise to today', async () => {
    await renderApp();
    await add('Glute bridge');
    fireEvent.change(screen.getByLabelText('Instruction'), { target: { value: 'Lift your hips, hold 2 s.' } });
    await click(button('Save'));
    expect(screen.getByText('Glute bridge')).toBeTruthy();
    expect(screen.getByRole('img', { name: '3 sets of 30 s, 30 s rest' })).toBeTruthy();
    expect(screen.getByRole('img', { name: '2:30 in all' })).toBeTruthy();
    await click(button('Path'));
    expect(button('Glute bridge, today: to do')).toBeTruthy();
  });
  it('adds an exercise counted in reps', async () => {
    await renderApp();
    await add('Squats');
    expect(screen.getByRole('radio', { name: 'Time' }).getAttribute('aria-checked')).toBe('true');
    await click(screen.getByRole('radio', { name: 'Reps' }));
    expect(screen.queryByLabelText('Seconds per set')).toBeNull();
    fireEvent.change(screen.getByLabelText('Reps per set'), { target: { value: '12' } });
    await click(button('Save'));
    expect(screen.getByRole('img', { name: '3 sets of 12 reps, 30 s rest' })).toBeTruthy();
    expect(screen.getByRole('img', { name: '36 reps in all' })).toBeTruthy();
    await click(button('Edit Squats'));
    expect(screen.getByRole('radio', { name: 'Reps' }).getAttribute('aria-checked')).toBe('true');
    expect((screen.getByLabelText('Reps per set') as HTMLInputElement).value).toBe('12');
  });
  it('adds an exercise from tomorrow on', async () => {
    const { stores } = await renderApp();
    await add('Plank');
    await click(screen.getByRole('switch', { name: 'Today' }));
    await click(button('Save'));
    expect(screen.getByText('From tomorrow')).toBeTruthy();
    const { schedule } = stores.save.getState().save;
    expect(exercisesOn(schedule, TODAY)).toEqual([]);
    expect(exercisesOn(schedule, '2026-10-17')).toHaveLength(1);
  });
  it('explains why an exercise cannot be saved', async () => {
    await renderApp();
    await add('');
    await click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('Give the exercise a name.');
  });
  it('allows 7 active exercises at most', async () => {
    await renderApp({ initial: stateWith({ active: 'abcdefg'.split('').map((id) => exercise(id)) }) });
    await add('Eighth');
    await click(button('Save'));
    expect(screen.getByRole('alert').textContent).toBe('7 active exercises at most.');
  });
  it('saves an edit as a new exercise, leaving the past days as they were', async () => {
    const days = { '2026-10-15': rec(['a']) };
    await renderApp({ initial: stateWith({ active: [exercise('a', { name: 'Bridge' })], firstDay: '2026-10-15', days }) });
    await click(button('Exercises'));
    await click(button('Edit Bridge'));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Glute bridge' } });
    await click(button('Save'));
    await click(button('Path'));
    expect(button('Bridge, Thu 15: done')).toBeTruthy();
    expect(button('Glute bridge, today: to do')).toBeTruthy();
  });
  it('keeps on today an exercise already done today, and an edit of it for tomorrow', async () => {
    await renderApp({ initial: stateWith({ active: [bridge], days: { [TODAY]: rec(['a']) } }) });
    await click(button('Exercises'));
    await click(button('Edit Bridge'));
    const todaySwitch = screen.getByRole('switch', { name: 'Today' }) as HTMLButtonElement;
    expect([todaySwitch.disabled, todaySwitch.getAttribute('aria-checked')]).toEqual([true, 'true']);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Glute bridge' } });
    expect(screen.getByText('Changes start tomorrow.')).toBeTruthy();
  });
  it('keeps on today an exercise planned before today, and pauses it from tomorrow on', async () => {
    const { stores } = await renderApp({ initial: stateWith({ active: [bridge] }) });
    await click(button('Exercises'));
    await click(button('Edit Bridge'));
    expect((screen.getByRole('switch', { name: 'Today' }) as HTMLButtonElement).disabled).toBe(true);
    await click(screen.getByRole('switch', { name: 'Next days' }));
    await click(button('Save'));
    expect(screen.getByText('Paused from tomorrow')).toBeTruthy();
    const { exercises, schedule } = stores.save.getState().save;
    expect(exercises).toHaveLength(1);
    expect(exercisesOn(schedule, TODAY)).toEqual(['a']);
    expect(exercisesOn(schedule, '2026-10-17')).toEqual([]);
  });
  it('takes off today an exercise put there today', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await add('Plank');
    await click(button('Save'));
    await click(button('Edit Plank'));
    await click(screen.getByRole('switch', { name: 'Today' }));
    await click(button('Save'));
    expect(screen.getByText('From tomorrow')).toBeTruthy();
    await click(button('Path'));
    expect(screen.queryByRole('button', { name: /Plank/ })).toBeNull();
  });
  it('marks an exercise added today as new, and deleting it takes it off today\'s island', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await add('Plank');
    await click(button('Save'));
    const card = screen.getByRole('heading', { name: 'Plank' }).closest('li') as HTMLElement;
    expect(within(card).getByText('New')).toBeTruthy();
    await click(button('Path'));
    expect(within(button('Plank, today: to do')).getByText('New')).toBeTruthy();
    await click(button('Exercises'));
    await click(button('Edit Plank'));
    await click(button('Delete now'));
    await click(button('Yes, delete'));
    await click(button('Path'));
    expect(screen.queryByRole('button', { name: /Plank/ })).toBeNull();
  });
  it('deletes an exercise from the list, leaving it in today\'s', async () => {
    await renderApp({ initial: stateWith({ active: [bridge, exercise('b', { name: 'Plank' })] }) });
    await click(button('Exercises'));
    await click(button('Edit Bridge'));
    await click(button('Delete from tomorrow'));
    await click(button('Yes, delete'));
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Plank']);
    await click(button('Path'));
    expect(button('Bridge, today: to do')).toBeTruthy();
  });
});

describe('privacy', () => {
  it('says the data stays on the device, and what is stored where', async () => {
    await renderApp({ fresh: true });
    expect(screen.getByText('Your data stays on this device.')).toBeTruthy();
    await click(button("What's stored"));
    const sheet = screen.getByRole('dialog', { name: 'Your data' });
    expect(within(sheet).getByText(/never sent/)).toBeTruthy();
    await click(within(sheet).getByRole('button', { name: 'Got it' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('says it on the exercises tab too', async () => {
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await click(button('Exercises'));
    expect(screen.getByText('Your data stays on this device.')).toBeTruthy();
  });
});

describe('storage errors', () => {
  it('says when the save cannot be read', async () => {
    await renderApp({ repo: { load: () => Promise.reject(new Error('x')), update: () => Promise.reject(new Error('x')) } });
    expect(screen.getByRole('heading', { name: "Your progress can't be loaded" })).toBeTruthy();
  });
});

describe('themes', () => {
  /** The switch at the top left. */
  const theme = () => screen.getByRole('combobox', { name: 'Theme' }) as HTMLSelectElement;
  const pick = async (value: string) => {
    await act(async () => {
      fireEvent.change(theme(), { target: { value } });
    });
  };
  it('switches between the floes, the floating islands and a simple list, and keeps the choice', async () => {
    const { repo } = await renderApp({ initial: stateWith({ active: [bridge] }) });
    expect(theme().value).toBe('floes');
    expect([...theme().options].map((o) => o.textContent)).toEqual(['Floes', 'Islands', 'Simple list']);
    await pick('islands');
    expect((await repo.load()).theme).toBe('islands');
    await pick('plain');
    expect(screen.getByRole('heading', { name: 'Today' })).toBeTruthy();
    expect(theme().value).toBe('plain');
  });
  it('stays on the floating islands every week, which grow plants instead of piling up snow', async () => {
    vi.setSystemTime(new Date(2026, 9, 26, 18));
    await renderApp({ initial: stateWith({ active: [bridge], theme: 'islands' }) });
    await click(button('0 day streak'));
    expect(within(screen.getByRole('dialog')).getByText(/grows plants on today's island/)).toBeTruthy();
    await click(screen.getByLabelText('Your path'));
    await start('Bridge, today: to do');
    await runThrough();
    expect(await openChest()).toEqual(['Streak +1', 'Plants growing', '+10 fish', `Today's goal: +${goalBonus('2026-10-26')} fish`]);
  });
  it('stays on the floes every week', async () => {
    vi.setSystemTime(new Date(2026, 9, 19, 18));
    await renderApp({ initial: stateWith({ active: [bridge] }) });
    await click(button('0 day streak'));
    expect(within(screen.getByRole('dialog')).getByText(/piles up snow on today's island/)).toBeTruthy();
  });

  describe('the simple list', () => {
    const plain = (over: Parameters<typeof stateWith>[0] = {}) => stateWith({ active: [bridge], theme: 'plain', ...over });
    it('lists today\'s exercises, without the path, the seal, the streak, the fish or today\'s progress', async () => {
      const b = exercise('b', { name: 'Squat' });
      await renderApp({ initial: plain({ active: [bridge, b], days: { [TODAY]: rec(['b']) } }) });
      expect(screen.queryByLabelText('Your path')).toBeNull();
      expect(screen.queryByLabelText(/day streak/)).toBeNull();
      expect(screen.queryByRole('button', { name: /fish/ })).toBeNull();
      expect(screen.queryByRole('img', { name: /^Today: / })).toBeNull();
      expect(document.querySelector('img')).toBeNull();
      const items = within(screen.getByRole('list', { name: "Today's exercises" })).getAllByRole('listitem');
      expect(items.map((li) => within(li).getByRole('heading').textContent)).toEqual(['Bridge', 'Squat']);
      expect(within(items[0]).getByRole('button', { name: 'Start Bridge' })).toBeTruthy();
      expect(within(items[1]).getByText('Done')).toBeTruthy();
      expect(within(items[1]).queryByRole('button')).toBeNull();
      expect(button('Today').getAttribute('aria-current')).toBe('page');
    });
    it('runs an exercise without the seal, then ends on a plain done screen: no rewards, but it still counts', async () => {
      const { repo } = await renderApp({ initial: plain() });
      await click(button('Start Bridge'));
      expect(screen.queryByRole('button', { name: 'Ask the seal' })).toBeNull();
      await wait(3);
      await wait(10);
      expect(screen.getByRole('heading', { name: 'Rest' })).toBeTruthy();
      expect(document.querySelector('img')).toBeNull();
      await wait(5);
      await wait(10);
      expect(screen.getByRole('heading', { name: 'Bridge done' })).toBeTruthy();
      expect(screen.queryByRole('list', { name: 'Rewards' })).toBeNull();
      expect(document.querySelector('img')).toBeNull();
      const saved = await repo.load();
      expect(saved.days[TODAY]).toEqual({ done: ['a'], goal: true, pain: [] });
      expect(saved.chest).toHaveLength(1);
      await click(button('Back'));
      expect(within(screen.getByRole('listitem')).getByText('Done')).toBeTruthy();
    });
    it('leaves what the exercises earned in the chest, for the path to show after switching back', async () => {
      await renderApp({ initial: plain() });
      await click(button('Start Bridge'));
      await runThrough();
      await click(button('Back'));
      await pick('floes');
      expect(screen.getByLabelText('0 day streak')).toBeTruthy();
      expect(flying()).toHaveLength(0);
      await click(button('Open your chest'));
      expect(rewards()).toEqual(['Streak +1', 'Snow piling up', '+10 fish', GOAL]);
    });
    it('keeps the advice after a stop for pain, without the seal', async () => {
      await renderApp({ initial: plain() });
      await click(button('Start Bridge'));
      await click(button('Stop because of pain'));
      expect(screen.getByText(/Don't push through pain/)).toBeTruthy();
      expect(screen.getByText('Bridge still counts for today.')).toBeTruthy();
      expect(document.querySelector('img')).toBeNull();
      await click(button('Back'));
      expect(within(screen.getByRole('listitem')).getByText('Stopped for pain')).toBeTruthy();
    });
    it('sends a player with nothing today to add exercises', async () => {
      await renderApp({ initial: stateWith({ theme: 'plain' }) });
      expect(screen.getByText('Nothing planned today.')).toBeTruthy();
      await click(button('Add your exercises'));
      expect(screen.getByRole('heading', { name: 'My exercises' })).toBeTruthy();
      expect(document.querySelector('img')).toBeNull();
    });
  });
});
