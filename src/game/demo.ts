import { addDays } from './clock';
import save from './demoSave.json';

/** The last day of the saved history. */
const SAVED_ON = '2026-12-16';

/** The history the demo address opens on, moved so that its last day is `today` whenever someone visits. */
export function demoSave(today: string) {
  const shift = (Date.parse(today) - Date.parse(SAVED_ON)) / 86_400_000;
  const move = (day: string) => addDays(day, shift);
  const moveKeys = <T>(byDay: Record<string, T>) => Object.fromEntries(Object.entries(byDay).map(([day, v]) => [move(day), v]));
  return { ...save, firstDay: move(save.firstDay), schedule: moveKeys(save.schedule), days: moveKeys(save.days), frozen: save.frozen.map(move) };
}
