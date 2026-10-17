import { useState } from 'react';
import { exerciseError } from '../../game/exercises';
import type { Exercise } from '../../game/state';
import { useApp, useSave } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import sheet from '../components/Sheet.module.css';
import { Stepper } from '../components/Stepper';
import s from './ExerciseSheet.module.css';

const NEW: Exercise = { id: '', name: '', instruction: '', sets: 3, seconds: 30, restSeconds: 30, active: true };

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Creates or edits an exercise (`id` = 'new' for a new one). */
export function ExerciseSheet({ id }: { id: string }) {
  const { save, ui } = useApp();
  const existing = useSave((x) => x.save.exercises.find((e) => e.id === id));
  const start = existing ?? NEW;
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
      ...start, id: existing ? id : newId(), name, instruction,
      sets: Number(sets), seconds: Number(seconds), restSeconds: Number(rest),
    };
    const problem = exerciseError(e);
    if (problem) return setError(problem);
    await save.getState().saveExercise(e);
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
            <p className={sheet.confirmText}>It leaves your list. The days you already did stay on your path.</p>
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
            {error && <p className={s.error} role="alert">{error}</p>}
            <button type="submit" className={`${c.btn} ${c.btnGreen}`}>Save</button>
            {existing && <button type="button" className={s.delete} onClick={() => setConfirming(true)}>Delete</button>}
          </form>
        )}
      </div>
    </div>
  );
}
