import { describe, expect, it } from 'vitest';
import { addDays } from './clock';
import { exerciseError } from './exercises';
import { exercisesOn } from './schedule';
import { createInitialState } from './state';
import { DEMO_CODE, findPlan, startPlan, startSolo } from './start';

const TODAY = '2026-10-16';
const fresh = () => ({ ...createInitialState(), firstDay: TODAY });

describe('startSolo', () => {
  it('starts the player on their own, with their goal and nothing planned', () => {
    const s = startSolo(fresh(), 'mobility');
    expect(s.mode).toBe('solo');
    expect(s.goal).toBe('mobility');
    expect(s.list).toEqual([]);
  });
});

describe('findPlan', () => {
  it('finds the demo plan from its code, typed loosely', () => {
    for (const code of [DEMO_CODE, ' floe-demo ', 'floedemo', 'Floe Demo']) expect(findPlan(code)?.physio.name).toBeTruthy();
  });
  it('finds nothing for another code', () => {
    expect(findPlan('')).toBeNull();
    expect(findPlan('ABC-123')).toBeNull();
  });
  it('has stages a week apart, each with valid exercises from the library', () => {
    const plan = findPlan(DEMO_CODE)!;
    expect(plan.stages.length).toBeGreaterThanOrEqual(2);
    plan.stages.forEach((st, i) => {
      expect(st.startsAfter).toBe(7 * i);
      expect(st.exercises.length).toBeGreaterThan(0);
      for (const e of st.exercises) {
        expect(exerciseError({ ...e, id: 'x', addedAt: 0, replaces: null }), e.name).toBeNull();
        expect(e.illustration).toMatch(/^[a-z-]+$/);
      }
    });
  });
});

describe('startPlan', () => {
  it('puts each stage of the plan on the days it covers, starting today, as prescribed exercises', () => {
    const plan = findPlan(DEMO_CODE)!;
    const s = startPlan(fresh(), plan, TODAY, 1000);
    expect(s.mode).toBe('patient');
    expect(s.physio).toEqual(plan.physio);
    const names = (day: string) => exercisesOn(s.schedule, day).map((id) => s.exercises.find((e) => e.id === id)?.name);
    plan.stages.forEach((st) => {
      const from = addDays(TODAY, st.startsAfter);
      expect(names(from)).toEqual(st.exercises.map((e) => e.name));
      expect(s.stageNotes[from]).toEqual({ name: st.name, note: st.note });
    });
    expect(s.exercises.every((e) => e.prescribed && e.illustration)).toBe(true);
    expect(s.list).toEqual(s.exercises.map((e) => e.id));
    expect(new Set(s.exercises.map((e) => e.id)).size).toBe(s.exercises.length);
  });
  it('keeps one exercise across stages when the physio keeps it', () => {
    const plan = findPlan(DEMO_CODE)!;
    const s = startPlan(fresh(), plan, TODAY, 1000);
    const kept = plan.stages[0].exercises.filter((e) => plan.stages[1].exercises.some((x) => x.name === e.name));
    expect(kept.length).toBeGreaterThan(0);
    const id = s.exercises.find((e) => e.name === kept[0].name)!.id;
    expect(exercisesOn(s.schedule, addDays(TODAY, 7))).toContain(id);
  });
});
