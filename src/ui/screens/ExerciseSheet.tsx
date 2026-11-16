import { useState } from 'react';
import { canJoinToday, canLeaveToday, exerciseError, limitError, planOf, saveExercise, setPlan, type Plan } from '../../game/exercises';
import type { Exercise } from '../../game/state';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import { ComingSoon } from '../components/ComingSoon';
import { Icon } from '../components/Icon';
import sheet from '../components/Sheet.module.css';
import { Stepper } from '../components/Stepper';
import { Switch } from '../components/Switch';
import s from './ExerciseSheet.module.css';

const NEW: Exercise = { id: '', name: '', instruction: '', sets: 3, seconds: 30, restSeconds: 30, addedAt: 0, replaces: null };

/** Where AI will help with an exercise: shown now, as coming soon. */
const AI = {
  describe: {
    title: 'Describe it out loud',
    text: 'Say the exercise the way your physio explained it, or let them say it, and AI fills in the name, the instruction, the sets and the times. You check it before saving.',
  },
  visual: {
    title: 'A picture of the move',
    text: "AI picks a picture of the movement from Floe's exercise library, or draws one. It shows the move; your physio's instructions come first.",
  },
};

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/**
 * Creates an exercise (`id` = 'new') or edits one, and plans it with two switches: on today's island, and on the
 * islands of the next days. Changing its settings saves a new version (past days keep the one they had); changing
 * only the switches does not.
 */
export function ExerciseSheet({ id }: { id: string }) {
  const { save, ui, clock } = useApp();
  const state = useSave((x) => x.save);
  const today = useToday();
  const existing = state.exercises.find((e) => e.id === id);
  const start = existing ?? NEW;
  const doneToday = !!state.days[today]?.done.includes(id);
  const current = existing ? planOf(state, id, today) : { today: true, next: true };
  const [plan, setPlanDraft] = useState<Plan>(current);
  // Today can only change as the rules allow: what was planned before today, or is done today, stays on today; the
  // switch is then greyed out.
  const todayLocked = !!existing && (current.today ? !canLeaveToday(state, id, today) : !canJoinToday(state, id, today));
  const leavesNow = !!existing && canLeaveToday(state, id, today);
  const [name, setName] = useState(start.name);
  const [instruction, setInstruction] = useState(start.instruction);
  const [mode, setMode] = useState<'time' | 'reps'>(start.reps === undefined ? 'time' : 'reps');
  const [sets, setSets] = useState(String(start.sets));
  const [seconds, setSeconds] = useState(String(start.seconds || NEW.seconds));
  const [reps, setReps] = useState(String(start.reps ?? 10));
  const [rest, setRest] = useState(String(start.restSeconds));
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  /** The AI feature shown as coming soon, if any. */
  const [soon, setSoon] = useState<keyof typeof AI | null>(null);
  const close = () => ui.getState().edit(null);

  const draft: Exercise = {
    id: newId(), name, instruction, sets: Number(sets), restSeconds: Number(rest),
    ...(mode === 'time' ? { seconds: Number(seconds) } : { seconds: 0, reps: Number(reps) }),
    addedAt: existing?.addedAt ?? clock.now(), replaces: existing ? id : null,
  };
  const changed = !existing || name.trim() !== start.name || instruction.trim() !== start.instruction
    || draft.sets !== start.sets || draft.seconds !== start.seconds || draft.reps !== start.reps || draft.restSeconds !== start.restSeconds;

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!changed) {
      const problem = limitError(setPlan(state, id, plan, today), today);
      if (problem) return setError(problem);
      await save.getState().setPlan(id, plan);
      return close();
    }
    const problem = exerciseError(draft) ?? limitError(saveExercise(state, draft, draft.replaces, today, plan), today);
    if (problem) return setError(problem);
    await save.getState().saveExercise(draft, draft.replaces, plan);
    close();
  }

  async function remove() {
    await save.getState().removeExercise(id);
    close();
  }

  return (
    <>
    <div className={sheet.backdrop} onClick={(e) => e.target === e.currentTarget && close()} onKeyDown={(e) => e.key === 'Escape' && close()}>
      <div className={sheet.sheet} role="dialog" aria-modal="true" aria-labelledby="exercise-sheet-title">
        <button className={sheet.close} aria-label="Close" onClick={close}>✕</button>
        {confirming && existing ? (
          <div className={sheet.confirm}>
            <h2 id="exercise-sheet-title" className={s.confirmTitle}>Delete {existing.name}?</h2>
            <div className={sheet.buttons}>
              <button className={`${c.btn} ${c.btnQuiet}`} onClick={() => setConfirming(false)}>Cancel</button>
              <button className={c.btn} onClick={() => void remove()}>Yes, delete</button>
            </div>
          </div>
        ) : (
          <form className={s.form} onSubmit={(e) => void submit(e)} noValidate>
            <h2 id="exercise-sheet-title" className={sheet.title}>{existing ? 'Edit exercise' : 'New exercise'}</h2>
            <div className={s.ai}>
              <button type="button" className={`${c.btn} ${c.btnQuiet} ${c.btnSmall}`} onClick={() => setSoon('describe')}>
                <Icon name="mic" className={c.btnIcon} />Describe it
              </button>
              <button type="button" className={`${c.btn} ${c.btnQuiet} ${c.btnSmall}`} onClick={() => setSoon('visual')}>
                <Icon name="ai" className={c.btnIcon} />Make a visual
              </button>
            </div>
            <label className={s.text}>
              Name
              <input value={name} maxLength={40} autoFocus={!existing} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className={s.text}>
              Instruction
              <textarea rows={2} value={instruction} maxLength={160} placeholder="How to do it, in a few words"
                onChange={(e) => setInstruction(e.target.value)} />
            </label>
            <div className={s.mode} role="radiogroup" aria-label="Each set">
              {(['time', 'reps'] as const).map((m) => (
                <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? s.modeOn : ''} onClick={() => setMode(m)}>
                  {m === 'time' ? 'Time' : 'Reps'}
                </button>
              ))}
            </div>
            <Stepper label="Sets" value={sets} step={1} onChange={setSets} />
            {mode === 'time'
              ? <Stepper label="Seconds per set" value={seconds} step={5} onChange={setSeconds} />
              : <Stepper label="Reps per set" value={reps} step={1} onChange={setReps} />}
            <Stepper label="Rest (seconds)" value={rest} step={5} onChange={setRest} />
            <div className={s.plan}>
              <div className={s.switches}>
                <Switch checked={plan.today} disabled={todayLocked} onChange={() => setPlanDraft({ ...plan, today: !plan.today })}>Today</Switch>
                <Switch checked={plan.next} onChange={() => setPlanDraft({ ...plan, next: !plan.next })}>Next days</Switch>
              </div>
              {existing && changed && doneToday && <p className={s.hint}>Changes start tomorrow.</p>}
            </div>
            {error && <p className={s.error} role="alert">{error}</p>}
            <button type="submit" className={c.btn}>Save</button>
            {existing && (
              <button type="button" className={s.delete} onClick={() => setConfirming(true)}>{leavesNow ? 'Delete now' : 'Delete from tomorrow'}</button>
            )}
          </form>
        )}
      </div>
    </div>
    {soon && <ComingSoon ai {...AI[soon]} onClose={() => setSoon(null)} />}
    </>
  );
}
