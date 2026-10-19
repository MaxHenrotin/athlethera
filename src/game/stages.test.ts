import { describe, expect, it } from 'vitest';
import { exercise } from '../test/fixtures';
import { addDays } from './clock';
import { createInitialState, type SaveState } from './state';
import { stages } from './stages';
import { FUTURE_DAYS } from './path';

const FIRST = '2026-10-01';
const TODAY = '2026-10-16';
const LAST = addDays(TODAY, FUTURE_DAYS);
const save = (schedule: SaveState['schedule'], over: Partial<SaveState> = {}): SaveState => ({
  ...createInitialState(), firstDay: FIRST, mode: 'solo',
  exercises: ['a', 'b', 'c', 'd'].map((id) => exercise(id)), schedule, ...over,
});
const spans = (s: SaveState) => stages(s, TODAY).map((st) => [st.from, st.to]);

describe('stages', () => {
  it('is one stage over the whole path while the plan stays the same', () => {
    expect(spans(save({ [FIRST]: ['a', 'b'] }))).toEqual([[FIRST, LAST]]);
    expect(stages(save({ [FIRST]: ['a'] }), TODAY)[0]).toMatchObject({ index: 1, ids: ['a'], status: 'now', name: null });
  });
  it('starts a new stage on each day the plan changes', () => {
    const s = save({ [FIRST]: ['a'], '2026-10-08': ['a', 'b'], '2026-10-20': ['c'] });
    expect(spans(s)).toEqual([[FIRST, '2026-10-07'], ['2026-10-08', '2026-10-19'], ['2026-10-20', LAST]]);
    expect(stages(s, TODAY).map((st) => st.status)).toEqual(['past', 'now', 'next']);
    expect(stages(s, TODAY).map((st) => st.index)).toEqual([1, 2, 3]);
  });
  it('sees an edited exercise as the same one: editing it starts no stage', () => {
    const s = save({ [FIRST]: ['a'], '2026-10-08': ['a2'] }, {
      exercises: [exercise('a'), exercise('a2', { replaces: 'a' })],
    });
    expect(spans(s)).toEqual([[FIRST, LAST]]);
  });
  it('folds a change that lasts under 3 days into the stage around it', () => {
    // b on today only, then back to a alone: a quick tweak, not a stage.
    const s = save({ [FIRST]: ['a'], [TODAY]: ['a', 'b'], '2026-10-17': ['a'] });
    expect(spans(s)).toEqual([[FIRST, LAST]]);
    // The first days, while the player adds their exercises one by one, join the plan they lead to.
    const t = save({ [FIRST]: ['a'], '2026-10-02': ['a', 'b'], '2026-10-03': ['a', 'b', 'c'] });
    expect(spans(t)).toEqual([[FIRST, LAST]]);
  });
  it('lets days with nothing planned join the stage before them, or the first one', () => {
    const s = save({ '2026-10-05': ['a'], '2026-10-10': [], '2026-10-14': ['b'] });
    expect(spans(s)).toEqual([[FIRST, '2026-10-13'], ['2026-10-14', LAST]]);
    expect(spans(save({}))).toEqual([[FIRST, LAST]]);
  });
  it('takes the name and note the physio gave a stage', () => {
    const s = save({ [FIRST]: ['a'], '2026-10-20': ['b'] }, { stageNotes: { '2026-10-20': { name: 'Strength', note: 'Build up.' } } });
    expect(stages(s, TODAY).map((st) => st.name)).toEqual([null, 'Strength']);
    expect(stages(s, TODAY)[1].note).toBe('Build up.');
  });
});
