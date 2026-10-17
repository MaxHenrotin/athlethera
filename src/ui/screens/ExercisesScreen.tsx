import { useState } from 'react';
import { exerciseList, limitError, setActive } from '../../game/exercises';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import { Switch } from '../components/Switch';
import { exerciseSummary } from '../format';
import s from './ExercisesScreen.module.css';

export function ExercisesScreen() {
  const { save, ui } = useApp();
  const state = useSave((x) => x.save);
  const today = useToday();
  const [error, setError] = useState<string | null>(null);
  const list = exerciseList(state, today);
  const edit = (id: string) => ui.getState().edit(id);
  const add = (
    <button className={`${c.btn} ${c.btnSmall}`} aria-label="Add an exercise" onClick={() => edit('new')}>+ Add</button>
  );

  async function toggle(id: string, active: boolean) {
    const problem = active ? limitError(setActive(state, id, true, today), today) : null;
    setError(problem);
    if (!problem) await save.getState().setActive(id, active);
  }

  return (
    <section className={s.screen}>
      <header className={s.header}>
        <h1 className={s.title}>My exercises</h1>
        {list.length > 0 && add}
      </header>
      {error && <p className={s.error} role="alert">{error}</p>}
      {list.length === 0 ? (
        <div className={`${c.card} ${s.empty}`}>
          <p className={s.emptyTitle}>No exercises yet</p>
          <p className={s.emptyText}>Add the exercises your physio gave you. Each one runs on a timer: do as many good reps as you can until it ends.</p>
          {add}
        </div>
      ) : (
        <ul className={s.list}>
          {list.map(({ exercise: e, active, pausedFromTomorrow, newToday }) => (
            <li key={e.id} className={`${c.card} ${s.item} ${active ? '' : s.paused}`}>
              <div className={s.top}>
                <h3 className={s.name}>{e.name}</h3>
                {newToday && <span className={s.newBadge}>New</span>}
                <button className={`${c.btn} ${c.btnWhite} ${c.btnSmall} ${s.square}`} aria-label={`Edit ${e.name}`} onClick={() => edit(e.id)}>✎</button>
              </div>
              <p className={s.summary}>{exerciseSummary(e)}</p>
              {e.instruction && <p className={s.instruction}>{e.instruction}</p>}
              <div className={s.bottom}>
                <Switch checked={active} label={`${e.name} active`} onChange={() => void toggle(e.id, !active)}>
                  {active ? 'Active' : pausedFromTomorrow ? 'Paused from tomorrow' : 'Paused'}
                </Switch>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
