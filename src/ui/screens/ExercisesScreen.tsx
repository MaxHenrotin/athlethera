import { exerciseList, type Plan } from '../../game/exercises';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import sealEncourage from '../../assets/mascot/seal-encourage.svg';
import c from '../components/chunky.module.css';
import { Icon } from '../components/Icon';
import { ExerciseChips, ExerciseTime } from '../components/ExerciseInfo';
import s from './ExercisesScreen.module.css';

const STATUS = (p: Plan) => (p.today && p.next ? 'Active' : p.next ? 'From tomorrow' : p.today ? 'Paused from tomorrow' : 'Paused');

export function ExercisesScreen() {
  const { ui } = useApp();
  const state = useSave((x) => x.save);
  const list = exerciseList(state, useToday());
  const edit = (id: string) => ui.getState().edit(id);
  /** Small in the header; big in the empty list, where it is the only thing to do. */
  const add = (size: string) => (
    <button className={`${c.btn} ${size}`} aria-label="Add an exercise" onClick={() => edit('new')}><Icon name="plus" className={c.btnIcon} />Add</button>
  );

  return (
    <section className={s.screen}>
      <header className={s.header}>
        <h1 className={s.title}>My exercises</h1>
        {list.length > 0 && add(c.btnSmall)}
      </header>
      {list.length === 0 ? (
        <div className={`${c.card} ${s.empty}`}>
          <img className={s.seal} src={sealEncourage} alt="" />
          <p className={s.emptyTitle}>No exercises yet</p>
          {add(s.bigAdd)}
        </div>
      ) : (
        <ul className={s.list}>
          {list.map(({ exercise: e, plan, newToday }) => (
            <li key={e.id} className={`${c.card} ${s.item}`}>
              {/* A paused exercise fades out, but its edit button stays as clear as ever. */}
              <ExerciseTime exercise={e} className={`${s.time} ${plan.next ? '' : s.paused}`} />
              <div className={`${s.content} ${plan.next ? '' : s.paused}`}>
                <div className={s.top}>
                  <h3 className={s.name}>{e.name}</h3>
                  {newToday && <span className={s.newBadge}>New</span>}
                </div>
                <ExerciseChips exercise={e} />
                {e.instruction && <p className={s.instruction}>{e.instruction}</p>}
                <p className={`${s.status} ${plan.next ? s.statusOn : ''}`}>{STATUS(plan)}</p>
              </div>
              <button className={`${c.btn} ${c.btnQuiet} ${s.edit}`} aria-label={`Edit ${e.name}`} onClick={() => edit(e.id)}><Icon name="edit" /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
