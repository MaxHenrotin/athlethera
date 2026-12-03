import physioBadge from '../../assets/brand/physio-badge.svg';
import { exerciseList, type Plan } from '../../game/exercises';
import { stages } from '../../game/stages';
import type { Exercise, SaveState } from '../../game/state';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import sealEncourage from '../../assets/mascot/seal-encourage.svg';
import c from '../components/chunky.module.css';
import { Icon } from '../components/Icon';
import { Seal } from '../components/Seal';
import { ExerciseChips, ExerciseTime } from '../components/ExerciseInfo';
import { PrivacyNote } from '../components/Privacy';
import { dayLabel } from '../format';
import { illustrationUrl } from '../illustrations';
import s from './ExercisesScreen.module.css';

const STATUS = (p: Plan) => (p.today && p.next ? 'Active' : p.next ? 'From tomorrow' : p.today ? 'Paused from tomorrow' : 'Paused');

/** An exercise of the plan: its picture, its dose and how to do it. */
function PlanCard({ exercise: e }: { exercise: Exercise }) {
  const art = illustrationUrl(e.illustration);
  return (
    <li className={`${c.card} ${s.item}`}>
      {art ? <img className={s.art} src={art} alt="" /> : <ExerciseTime exercise={e} className={s.time} />}
      <div className={s.content}>
        <h3 className={s.name}>{e.name}</h3>
        <ExerciseChips exercise={e} />
        {e.instruction && <p className={s.instruction}>{e.instruction}</p>}
      </div>
    </li>
  );
}

/**
 * A patient's exercises: their physio's plan, stage by stage, from the one under way. The physio plans them, so there
 * is nothing to add, edit or pause here.
 */
function PatientPlan({ state, today }: { state: SaveState; today: string }) {
  const list = stages(state, today).filter((st) => st.status !== 'past');
  const find = (id: string) => state.exercises.find((e) => e.id === id);
  return (
    <section className={s.screen}>
      <header className={s.header}>
        <h1 className={s.title}>My plan</h1>
      </header>
      {state.physio && (
        <p className={s.physio}><img src={physioBadge} alt="" />Set by {state.physio.name}, {state.physio.practice}</p>
      )}
      {list.map((st) => (
        <section key={st.from} className={s.stage} aria-label={`Stage ${st.index}${st.name ? `: ${st.name}` : ''}`}>
          <h2 className={s.stageTitle}>
            <span className={s.stageNumber}>{st.index}</span>
            {st.name ?? `Stage ${st.index}`}
            <span className={`${s.status} ${st.status === 'now' ? s.statusOn : ''}`}>{st.status === 'now' ? 'Now' : `From ${dayLabel(st.from)}`}</span>
          </h2>
          {st.note && <p className={s.stageNote}>{st.note}</p>}
          <ul className={s.list}>
            {st.ids.map((id) => find(id)).filter((e): e is Exercise => !!e).map((e) => <PlanCard key={e.id} exercise={e} />)}
          </ul>
        </section>
      ))}
      <p className={s.footnote}>Your physio plans your exercises. Something feels wrong? Stop and tell them.</p>
      <PrivacyNote />
    </section>
  );
}

export function ExercisesScreen() {
  const { ui } = useApp();
  const state = useSave((x) => x.save);
  const today = useToday();
  if (state.mode === 'patient') return <PatientPlan state={state} today={today} />;
  return <SoloExercises state={state} today={today} edit={(id) => ui.getState().edit(id)} />;
}

/** A player on their own: their exercises, to add, edit and plan. */
function SoloExercises({ state, today, edit }: { state: SaveState; today: string; edit: (id: string) => void }) {
  const list = exerciseList(state, today);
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
          {state.theme !== 'plain' && <Seal className={s.seal} src={sealEncourage} />}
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
      <PrivacyNote />
    </section>
  );
}
