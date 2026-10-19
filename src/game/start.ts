import { addDays } from './clock';
import type { Exercise, Goal, SaveState } from './state';

/** An exercise as a physio prescribes it: the move, its dose, and a picture from the exercise library. */
export type Prescribed = Pick<Exercise, 'name' | 'instruction' | 'sets' | 'seconds' | 'restSeconds'> & { illustration: string };

/** A plan a physio sets for a patient: stages, each with its exercises, starting a number of days after the first. */
export interface PhysioPlan {
  physio: { name: string; practice: string };
  stages: { name: string; note: string; startsAfter: number; exercises: Prescribed[] }[];
}

/**
 * The code a physio gives a patient to load their plan. There is no server yet: the only code is the demo one, and its
 * plan ships with the app, so the patient side can be tried with real people before the physio side exists.
 */
export const DEMO_CODE = 'FLOE-DEMO';

const heelSlide: Prescribed = {
  name: 'Heel slide', illustration: 'heel-slide', sets: 3, seconds: 40, restSeconds: 20,
  instruction: 'Lie on your back. Slide your heel toward you, then back. Slow and smooth.',
};
const ankleCircles: Prescribed = {
  name: 'Ankle circles', illustration: 'ankle-circles', sets: 3, seconds: 40, restSeconds: 15,
  instruction: 'Circle your foot one way, then the other.',
};
const legRaise: Prescribed = {
  name: 'Straight leg raise', illustration: 'straight-leg-raise', sets: 3, seconds: 30, restSeconds: 30,
  instruction: 'Tighten your thigh, lift the straight leg a hand high, lower it slowly.',
};
const bridge: Prescribed = {
  name: 'Glute bridge', illustration: 'glute-bridge', sets: 3, seconds: 40, restSeconds: 30,
  instruction: 'Lie on your back, knees bent. Lift your hips, hold, lower slowly.',
};
const clamshell: Prescribed = {
  name: 'Clamshell', illustration: 'clamshell', sets: 3, seconds: 40, restSeconds: 20,
  instruction: 'Lie on your side, knees bent. Open the top knee, feet together.',
};
const squat: Prescribed = {
  name: 'Squat', illustration: 'squat', sets: 3, seconds: 30, restSeconds: 30,
  instruction: 'Feet hip-wide. Sit back as if onto a chair, then stand.',
};
const calfRaise: Prescribed = {
  name: 'Calf raise', illustration: 'calf-raise', sets: 3, seconds: 40, restSeconds: 20,
  instruction: 'Hold a wall. Rise onto your toes, lower slowly.',
};

const PLANS: Record<string, PhysioPlan> = {
  [DEMO_CODE]: {
    physio: { name: 'Alex Martin', practice: 'Floe demo practice' },
    stages: [
      { name: 'Mobility', startsAfter: 0, exercises: [heelSlide, ankleCircles, legRaise],
        note: 'Get the knee moving again, gently. A little stiffness is fine; stop if it hurts.' },
      { name: 'Strength', startsAfter: 7, exercises: [bridge, legRaise, clamshell],
        note: 'Wake up the muscles around the knee. Slow and steady beats fast.' },
      { name: 'Everyday moves', startsAfter: 14, exercises: [squat, calfRaise, bridge],
        note: 'Back to the moves you use every day. Keep your knee over your toes.' },
    ],
  },
};

/** The plan behind a code, typed with any case, spaces or dashes; null when no plan matches. */
export function findPlan(code: string): PhysioPlan | null {
  const clean = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const key = Object.keys(PLANS).find((k) => clean(k) === clean(code));
  return key ? PLANS[key] : null;
}

/** Starts a player who trains on their own: they create their exercises, for the goal they chose. */
export const startSolo = (state: SaveState, goal: Goal): SaveState => ({ ...state, mode: 'solo', goal });

/**
 * Starts a patient on their physio's plan: each stage's exercises on the days it covers from today on, prescribed (the
 * patient cannot edit them), with the physio's name and note for each stage. An exercise kept across stages stays one
 * exercise.
 */
export function startPlan(state: SaveState, plan: PhysioPlan, today: string, now: number): SaveState {
  const slug = (name: string) => `rx-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const exercises: Exercise[] = [];
  const schedule = Object.fromEntries(Object.entries(state.schedule).filter(([day]) => day < today));
  const stageNotes: SaveState['stageNotes'] = {};
  for (const stage of plan.stages) {
    const from = addDays(today, stage.startsAfter);
    for (const p of stage.exercises) {
      if (!exercises.some((e) => e.id === slug(p.name))) {
        exercises.push({ ...p, id: slug(p.name), addedAt: now + exercises.length, replaces: null, prescribed: true });
      }
    }
    schedule[from] = stage.exercises.map((p) => slug(p.name));
    stageNotes[from] = { name: stage.name, note: stage.note };
  }
  return {
    ...state, mode: 'patient', physio: plan.physio, stageNotes, schedule,
    exercises: [...state.exercises, ...exercises],
    list: [...state.list, ...exercises.map((e) => e.id)],
  };
}
