import { describe, expect, it } from 'vitest';
import { migrate } from '../persistence/repository';
import { demoSave } from './demo';
import { todayProgress } from './progress';
import { currentStreak } from './streak';

describe('demoSave', () => {
  it.each(['2026-12-16', '2026-12-17', '2027-03-30'])('ends on the day of the visit (%s)', (today) => {
    const save = migrate(demoSave(today));
    expect(Object.keys(save.days).sort().at(-1)).toBe(today);
    expect(todayProgress(save, today)).toEqual({ done: 1, total: 2 });
    expect(currentStreak(save.days, today, save.frozen)).toBe(5);
  });
  it('moves every day by the same number of days', () => {
    const [saved, next] = ['2026-12-16', '2026-12-17'].map((d) => migrate(demoSave(d)));
    expect(saved.firstDay).toBe('2026-10-17');
    expect(next.firstDay).toBe('2026-10-18');
    expect(saved.frozen).toEqual(['2026-11-23', '2026-12-08']);
    expect(next.frozen).toEqual(['2026-11-24', '2026-12-09']);
    expect(next.schedule['2026-12-05']).toEqual(saved.schedule['2026-12-04']);
    expect(next.days['2026-12-17']).toEqual(saved.days['2026-12-16']);
  });
});
