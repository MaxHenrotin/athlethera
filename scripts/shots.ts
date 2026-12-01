import { mkdirSync } from 'node:fs';
import { chromium, type Page } from 'playwright';

// Usage: npm run shots [base-url]  (expects `npm run dev`). Walks through the main screens on several phone sizes,
// saves screenshots into shots/, and fails if a screen scrolls horizontally.
const base = process.argv[2] ?? 'http://localhost:5174/';
// SHOTS_SCHEME=dark takes the same screenshots in the dark theme, named dark-<size>-<screen>.png.
const scheme = process.env.SHOTS_SCHEME === 'dark' ? 'dark' : 'light';
const prefix = scheme === 'dark' ? 'dark-' : '';
const executablePath = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
const PHONES: [string, number, number][] = [['360x640', 360, 640], ['375x667', 375, 667], ['390x844', 390, 844], ['430x932', 430, 932]];

async function noHorizontalScroll(page: Page, where: string) {
  const over = await page.evaluate(() =>
    [...document.querySelectorAll('*')].filter((el) => ['auto', 'scroll'].includes(getComputedStyle(el).overflowX) && el.scrollWidth > el.clientWidth)
      .map((el) => `${el.tagName}.${el.className} ${el.scrollWidth}>${el.clientWidth}`));
  const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  if (sw > iw || over.length) throw new Error(`${where}: horizontal scroll (${sw} > ${iw}) ${over.join(', ')}`);
}

/** A save with two weeks of history, written straight into IndexedDB before the app reads it. */
async function seedHistory(page: Page) {
  await page.evaluate(async () => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const ago = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return key(d); };
    const ex = (id: string, name: string, instruction: string, sets: number, seconds: number, restSeconds: number, addedAt: number) =>
      ({ id, name, instruction, sets, seconds, restSeconds, addedAt });
    // 12 days ago to yesterday: one day an ice block covered, then 6 days in a row, so today reaches the 7-day badge.
    const days: Record<string, unknown> = {};
    for (const n of [12, 11, 10, 9, 8]) days[ago(n)] = { done: ['a', 'b'] };
    for (const n of [6, 5, 4, 3, 2, 1]) days[ago(n)] = { done: n % 2 ? ['a'] : ['a', 'b', 'c'] };
    const state = {
      version: 3, firstDay: ago(12), days, frozen: [ago(7)], milestones: [3],
      // Short sets on the last two, so a run reaches its rest and its end quickly.
      exercises: [
        ex('a', 'Glute bridge', 'Lie on your back, knees bent. Lift your hips and hold for 2 seconds.', 3, 30, 30, 1),
        ex('b', 'Side plank', 'On your forearm, body straight from head to feet.', 2, 5, 20, 2),
        ex('c', 'Clamshell', 'Lie on your side, knees bent, open the top knee slowly.', 1, 4, 0, 3),
        ex('d', 'Calf raises on a step', 'Heels off the step, rise up, lower slowly.', 2, 45, 0, 4),
      ],
      list: ['a', 'b', 'c', 'd'],
      schedule: { [ago(12)]: ['a', 'b', 'c', 'd'], [ago(3)]: ['a', 'b', 'c'] },
    };
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('athlethera');
      open.onupgradeneeded = () => open.result.createObjectStore('kv');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(state, 'state');
        tx.oncomplete = () => { open.result.close(); resolve(); };
        tx.onerror = () => reject(tx.error);
      };
    });
  });
}

async function main() {
  mkdirSync('shots', { recursive: true });
  const browser = await chromium.launch({ executablePath });
  for (const [name, width, height] of PHONES) {
    // Reduced motion stills the animations, so screenshots are steady and moving buttons can be tapped.
    const fresh = async () => {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce', colorScheme: scheme });
      // tsx compiles named functions with an `__name` helper that pages lack: page.evaluate callbacks need it there.
      await context.addInitScript('window.__name = (f) => f');
      const page = await context.newPage();
      page.on('pageerror', (e) => console.error(name, 'PAGE ERROR', e.message));
      return { context, page };
    };
    let { context, page } = await fresh();
    const shot = async (screen: string) => {
      await page.waitForTimeout(450);
      await noHorizontalScroll(page, `${name}/${screen}`);
      await page.screenshot({ path: `shots/${prefix}${name}-${screen}.png` });
    };
    const tap = (label: string | RegExp) => page.getByRole('button', { name: label }).first().click();

    // A fresh start on their own: the welcome screen, a goal, the empty path, then add an exercise.
    await page.goto(base);
    await shot('00-welcome');
    await tap(/I'm training on my own/);
    await shot('00b-goal');
    await tap('Get stronger');
    await shot('01-path-new');
    await tap('Add your exercises');
    await shot('02-exercises-empty');
    await tap('Add an exercise');
    await page.getByLabel('Name').fill('Glute bridge');
    await page.getByLabel('Instruction').fill('Lie on your back, knees bent. Lift your hips and hold for 2 seconds.');
    await shot('03-editor');
    await tap('Describe it');
    await shot('03b-ai-soon');
    await tap('Got it');

    // Two weeks of history.
    await seedHistory(page);
    await page.reload();
    await shot('04-path-history');
    await page.getByLabel('Your path').evaluate((el) => el.scrollBy(0, -2350));
    await shot('04b-path-past');
    await tap(/fish, open the shop$/);
    await shot('04c-shop');
    await tap('Close');
    await tap(/^Exercises$/);
    await shot('05-exercises');
    await tap(/^Path$/);
    await tap(/day streak$/);
    await shot('05b-rules');
    await tap(/day streak$/);
    await tap('Glute bridge, today: to do');
    await shot('06-bubble');

    // Runs: the countdowns play on their own (3 s to get ready, then the sets and rests).
    await tap('Start Glute bridge');
    await shot('07-run-ready');
    await page.waitForTimeout(3000);
    await shot('08-run-set');
    await tap('Stop');
    await shot('09-give-up');
    await tap('Yes, stop');
    // A run can be paused, and goes on where it was.
    await tap('Side plank, today: to do');
    await tap('Start Side plank');
    await tap('Pause');
    await shot('09b-paused');
    await tap('Resume');
    await page.waitForTimeout(3000 + 5000 + 500);
    await shot('10-rest');
    // Stopped because of pain: a word to take it easy; it counts, and its cube shows an orange check.
    await tap('Stop because of pain');
    await shot('10b-pain');
    await tap('Back to path');
    await tap('Clamshell, today: to do');
    await tap('Start Clamshell');
    await page.waitForTimeout(3000 + 4000 + 500);
    await shot('11-done');
    // The rewards wait in the chest at the top right, until the player opens it.
    await tap('Back to path');
    await shot('11b-path-chest');
    await tap('Open your chest');
    await shot('11c-chest');
    await tap('Collect');
    await shot('12-path-done');
    await page.getByLabel('Your path').evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await shot('13-path-end');

    // Themes, from the switch at the top left: the floating islands, then the simple list without any game.
    const theme = (value: string) => page.getByRole('combobox', { name: 'Theme' }).selectOption(value);
    await theme('islands');
    await page.locator('[class*="todayLabel"]').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await shot('19-theme-islands');
    await theme('plain');
    await shot('20-plain-today');
    await tap('Start Glute bridge');
    await page.waitForTimeout(3000);
    await shot('21-plain-run');
    await tap('Stop because of pain');
    await shot('22-plain-pain');
    await tap('Back');
    await shot('23-plain-today-after');
    await theme('floes');

    // A patient: their physio's code, then the plan, stage by stage, on a fresh save.
    await context.close();
    ({ context, page } = await fresh());
    await page.goto(base);
    await tap(/My physio set my exercises/);
    await tap('Use the demo code');
    await shot('14-code');
    await tap('Continue');
    await shot('15-plan-ready');
    await tap('Start my plan');
    await shot('16-patient-path');
    await page.getByLabel('Your path').evaluate((el) => el.scrollBy(0, 700));
    await shot('16b-patient-stages');
    await tap(/^Stage 2: Strength/);
    await shot('16c-stage');
    await tap('Got it');
    await tap('My plan');
    await shot('17-patient-plan');
    await tap(/^Path$/);
    await tap('Heel slide, today: to do');
    await tap('Start Heel slide');
    await shot('18-patient-run');
    await context.close();
  }
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
