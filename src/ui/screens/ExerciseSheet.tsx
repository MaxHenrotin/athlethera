import { useState } from 'react';
import { addedToday, exerciseError, limitError, saveExercise } from '../../game/exercises';
import type { Exercise } from '../../game/state';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import sheet from '../components/Sheet.module.css';
import { Stepper } from '../components/Stepper';
import { Switch } from '../components/Switch';
import s from './ExerciseSheet.module.css';

const NEW: Exercise = { id: '', name: '', instruction: '', sets: 3, seconds: 30, restSeconds: 30, addedAt: 0 };

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Creates an exercise (`id` = 'new'), or saves a new version of one: past days keep the version they had. */
export function ExerciseSheet({ id }: { id: string }) {
  const { save, ui, clock } = useApp();
  const state = useSave((x) => x.save);
  const today = useToday();
  const existing = state.exercises.find((e) => e.id === id);
  const start = existing ?? NEW;
  const doneToday = !!state.days[today]?.done.includes(id);
  const [applyToday, setApplyToday] = useState(!doneToday);
  const [name, setName] = useState(start.name);
  const [instruction, setInstruction] = useState(start.instruction);
  const [sets, setSets] = useState(String(start.sets));
  const [seconds, setSeconds] = useState(String(start.seconds));
  const [rest, setRest] = useState(String(start.restSeconds));
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const close = () => ui.getState().edit(null);

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const e: Exercise = {
      id: newId(), name, instruction, sets: Number(sets), seconds: Number(seconds), restSeconds: Number(rest),
      addedAt: existing?.addedAt ?? clock.now(),
    };
    const replaces = existing ? id : null;
    const problem = exerciseError(e) ?? limitError(saveExercise(state, e, replaces, today, applyToday), today);
    if (problem) return setError(problem);
    await save.getState().saveExercise(e, replaces, applyToday);
    close();
  }

  async function remove() {
    await save.getState().removeExercise(id);
    close();
  }

  return (
    <div className={sheet.backdrop} onClick={(e) => e.target === e.currentTarget && close()} onKeyDown={(e) => e.key === 'Escape' && close()}>
      <div className={sheet.sheet} role="dialog" aria-modal="true" aria-labelledby="exercise-sheet-title">
        <button className={sheet.close} aria-label="Close" onClick={close}>✕</button>
        {confirming && existing ? (
          <div className={sheet.confirm}>
            <h2 id="exercise-sheet-title" className={s.confirmTitle}>Delete {existing.name}?</h2>
            <p className={sheet.confirmText}>
              {addedToday(state, id, today) && !doneToday ? "It leaves your list and today's island."
                : 'It leaves your list and your days from tomorrow on. Past days keep it.'}
            </p>
            <div className={sheet.buttons}>
              <button className={`${c.btn} ${c.btnWhite}`} onClick={() => setConfirming(false)}>Cancel</button>
              <button className={c.btn} onClick={() => void remove()}>Yes, delete</button>
            </div>
          </div>
        ) : (
          <form className={s.form} onSubmit={(e) => void submit(e)} noValidate>
            <h2 id="exercise-sheet-title" className={sheet.title}>{existing ? 'Edit exercise' : 'New exercise'}</h2>
            <label className={s.text}>
              Name
              <input value={name} maxLength={40} autoFocus={!existing} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className={s.text}>
              Instruction
              <textarea rows={2} value={instruction} maxLength={160} placeholder="How to do it, in a few words"
                onChange={(e) => setInstruction(e.target.value)} />
            </label>
            <Stepper label="Sets" value={sets} step={1} onChange={setSets} />
            <Stepper label="Seconds per set" value={seconds} step={5} onChange={setSeconds} />
            <Stepper label="Rest (seconds)" value={rest} step={5} onChange={setRest} />
            <div className={s.apply}>
              <Switch checked={applyToday} disabled={doneToday} onChange={() => setApplyToday(!applyToday)}>Apply today</Switch>
              <p className={s.hint}>
                {doneToday ? 'Already done today: this change starts tomorrow.'
                  : applyToday ? 'It joins today\'s exercises.' : 'It starts tomorrow.'}
                {existing && ' Past days keep the version they had.'}
              </p>
            </div>
            {error && <p className={s.error} role="alert">{error}</p>}
            <button type="submit" className={`${c.btn} ${c.btnGreen}`}>Save</button>
            {existing && <button type="button" className={s.delete} onClick={() => setConfirming(true)}>Delete</button>}
          </form>
        )}
      </div>
    </div>
  );
}
