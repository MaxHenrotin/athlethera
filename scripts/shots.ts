import { mkdirSync } from 'node:fs';
import { chromium, type Page } from 'playwright';

// Usage: npm run shots [base-url]  (expects `npm run dev`). Walks through the main screens on several phone sizes,
// saves screenshots into shots/, and fails if a screen scrolls horizontally.
const base = process.argv[2] ?? 'http://localhost:5174/';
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
    const rec = (chests = 1) => ({ finishedAt: Date.now(), chests, done: ['a', 'b'], skipped: [] });
    const ex = (id: string, name: string, instruction: string, kind: string, sets: number, amount: number, restSeconds: number, active = true) =>
      ({ id, name, instruction, kind, sets, amount, restSeconds, active });
    // 12 days ago to yesterday: one missed day, then 6 days in a row, so today is day 7 (2 chests).
    const days: Record<string, unknown> = {};
    for (const n of [12, 11, 10, 9, 8]) days[ago(n)] = rec();
    for (const n of [6, 5, 4, 3, 2, 1]) days[ago(n)] = rec();
    const state = {
      version: 1, firstDay: ago(12), session: null, days,
      exercises: [
        ex('a', 'Glute bridge', 'Lie on your back, knees bent. Lift your hips and hold for 2 seconds.', 'reps', 3, 12, 30),
        ex('b', 'Side plank', 'On your forearm, body straight from head to feet.', 'time', 2, 30, 20),
        ex('c', 'Clamshell', 'Lie on your side, knees bent, open the top knee slowly.', 'reps', 3, 15, 30),
        ex('d', 'Calf raises on a step', 'Heels off the step, rise up, lower slowly.', 'reps', 2, 10, 0, false),
      ],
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
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true });
    // tsx compiles named functions with an `__name` helper that pages lack: page.evaluate callbacks need it there.
    await context.addInitScript('window.__name = (f) => f');
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error(name, 'PAGE ERROR', e.message));
    const shot = async (screen: string) => {
      await page.waitForTimeout(450);
      await noHorizontalScroll(page, `${name}/${screen}`);
      await page.screenshot({ path: `shots/${name}-${screen}.png` });
    };
    const tap = (label: string | RegExp) => page.getByRole('button', { name: label }).first().click();

    // A fresh start: empty path, then add an exercise.
    await page.goto(base);
    await shot('01-path-new');
    await tap('Add your exercises');
    await shot('02-exercises-empty');
    await tap('Add an exercise');
    await page.getByLabel('Name').fill('Glute bridge');
    await page.getByLabel('Instruction').fill('Lie on your back, knees bent. Lift your hips and hold for 2 seconds.');
    await shot('03-editor');

    // Two weeks of history.
    await seedHistory(page);
    await page.reload();
    await shot('04-path-history');
    await tap('Exercises');
    await shot('05-exercises');
    await tap('Path');
    await tap("Start today's session");
    await shot('06-session-reps');
    await tap('Set done');
    await shot('07-rest');
    await tap('Skip rest');
    await tap('Set done');
    await tap('Skip rest');
    await tap('Set done');
    await shot('08-session-time');
    await tap('Start timer');
    await page.waitForTimeout(1600);
    await shot('09-timer-running');
    await tap('Skip exercise');
    await tap('Skip exercise');
    await shot('10-end');
    await tap('Back to path');
    await shot('11-path-done');
    await context.close();
  }
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
