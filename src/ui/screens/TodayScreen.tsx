import { useApp, useSave, useToday } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import { CollectLink } from '../components/CollectLink';
import { exerciseSummary } from '../format';
import s from './TodayScreen.module.css';

/** Today's active exercises, done or to do, in any order. `cancelled` names a run just cancelled by leaving the app. */
export function TodayScreen({ cancelled }: { cancelled?: string }) {
  const { ui } = useApp();
  const exercises = useSave((x) => x.save.exercises);
  const today = useToday();
  const record = useSave((x) => x.save.days[today]);
  const active = exercises.filter((e) => e.active);
  const run = (id: string) => ui.getState().setOverlay({ screen: 'run', id });
  function openExercises() {
    ui.getState().setOverlay(null);
    ui.getState().setTab('exercises');
  }

  return (
    <section className={s.screen}>
      <header className={s.header}>
        <button className={`${c.btn} ${c.btnWhite} ${c.btnSmall} ${s.back}`} aria-label="Back to path"
          onClick={() => ui.getState().setOverlay(null)}>←</button>
        <h1 className={s.title}>Today</h1>
      </header>
      <CollectLink className={s.collect} />
      {cancelled && <p className={s.alert} role="alert">{cancelled} was cancelled: you left the app during the exercise.</p>}
      {active.length === 0 ? (
        <div className={`${c.card} ${s.empty}`}>
          <p className={s.emptyText}>No active exercise. Add one, or turn one back on.</p>
          <button className={`${c.btn} ${c.btnSmall}`} onClick={openExercises}>Go to my exercises</button>
        </div>
      ) : (
        <>
          <ul className={s.list}>
            {active.map((e) => {
              const done = record?.done.includes(e.id);
              return (
                <li key={e.id} className={`${c.card} ${s.item} ${done ? s.done : ''}`}>
                  <span className={s.mark} aria-label={done ? 'Done' : 'To do'}>{done ? '✓' : ''}</span>
                  <div className={s.text}>
                    <h3 className={s.name}>{e.name}</h3>
                    <p className={s.summary}>{exerciseSummary(e)}</p>
                  </div>
                  {done ? (
                    <button className={`${c.btn} ${c.btnWhite} ${c.btnSmall}`} aria-label={`Do ${e.name} again`} onClick={() => run(e.id)}>Again</button>
                  ) : (
                    <button className={`${c.btn} ${c.btnGreen} ${c.btnSmall}`} aria-label={`Start ${e.name}`} onClick={() => run(e.id)}>Start</button>
                  )}
                </li>
              );
            })}
          </ul>
          <p className={s.hint}>Once started, an exercise runs on its own. It only counts if you stay until the end: giving up or leaving the app cancels it.</p>
        </>
      )}
    </section>
  );
}
