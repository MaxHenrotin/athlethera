import { useApp, useSave } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import { exerciseSummary } from '../format';
import s from './ExercisesScreen.module.css';

export function ExercisesScreen() {
  const { save, ui } = useApp();
  const exercises = useSave((x) => x.save.exercises);
  const edit = (id: string) => ui.getState().edit(id);
  const add = (
    <button className={`${c.btn} ${c.btnSmall}`} aria-label="Add an exercise" onClick={() => edit('new')}>+ Add</button>
  );

  return (
    <section className={s.screen}>
      <header className={s.header}>
        <h1 className={s.title}>My exercises</h1>
        {exercises.length > 0 && add}
      </header>
      {exercises.length === 0 ? (
        <div className={`${c.card} ${s.empty}`}>
          <p className={s.emptyTitle}>No exercises yet</p>
          <p className={s.emptyText}>Add the exercises your physio gave you. Each one runs on a timer: do as many good reps as you can until it ends.</p>
          {add}
        </div>
      ) : (
        <ul className={s.list}>
          {exercises.map((e, i) => (
            <li key={e.id} className={`${c.card} ${s.item} ${e.active ? '' : s.paused}`}>
              <div className={s.top}>
                <h3 className={s.name}>{e.name}</h3>
                <button className={`${c.btn} ${c.btnWhite} ${c.btnSmall} ${s.square}`} aria-label={`Edit ${e.name}`} onClick={() => edit(e.id)}>✎</button>
              </div>
              <p className={s.summary}>{exerciseSummary(e)}</p>
              {e.instruction && <p className={s.instruction}>{e.instruction}</p>}
              <div className={s.bottom}>
                <button className={`${s.switch} ${e.active ? s.on : ''}`} role="switch" aria-checked={e.active}
                  aria-label={`${e.name} active`} onClick={() => void save.getState().saveExercise({ ...e, active: !e.active })}>
                  <span className={s.track} aria-hidden="true" />
                  {e.active ? 'Active' : 'Paused'}
                </button>
                <span className={s.moves}>
                  <button className={`${c.btn} ${c.btnWhite} ${c.btnSmall} ${s.square}`} aria-label={`Move ${e.name} up`}
                    disabled={i === 0} onClick={() => void save.getState().moveExercise(e.id, -1)}>↑</button>
                  <button className={`${c.btn} ${c.btnWhite} ${c.btnSmall} ${s.square}`} aria-label={`Move ${e.name} down`}
                    disabled={i === exercises.length - 1} onClick={() => void save.getState().moveExercise(e.id, 1)}>↓</button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
