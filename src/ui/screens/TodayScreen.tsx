import { pathDays } from '../../game/path';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import { ExerciseChips, ExerciseTime } from '../components/ExerciseInfo';
import { Icon } from '../components/Icon';
import { ThemePicker } from '../components/ThemePicker';
import { unlockSound } from '../sound';
import list from './ExercisesScreen.module.css';
import s from './TodayScreen.module.css';

/** The simple list theme's home: today's exercises and nothing else, with no game around them. */
export function TodayScreen() {
  const { ui } = useApp();
  const state = useSave((x) => x.save);
  const today = useToday();
  const exercises = pathDays(state, today).find((d) => d.isToday)?.exercises ?? [];
  return (
    <section className={list.screen}>
      <header className={list.header}>
        <h1 className={list.title}>Today</h1>
      </header>
      {exercises.length === 0 ? (
        <div className={`${c.card} ${list.empty}`}>
          <p className={list.emptyTitle}>Nothing planned today.</p>
          <button className={c.btn} onClick={() => ui.getState().setTab('exercises')}>Add your exercises</button>
        </div>
      ) : (
        <ul className={list.list} aria-label="Today's exercises">
          {exercises.map(({ id, status }) => {
            const e = state.exercises.find((x) => x.id === id);
            return e && (
              <li key={id} className={`${c.card} ${list.item}`}>
                <ExerciseTime exercise={e} className={list.time} />
                <div className={list.content}>
                  <h3 className={list.name}>{e.name}</h3>
                  <ExerciseChips exercise={e} />
                </div>
                {status === 'todo' ? (
                  <button className={`${c.btn} ${s.start}`} aria-label={`Start ${e.name}`} onClick={() => {
                    unlockSound();
                    ui.getState().setOverlay({ screen: 'run', id, day: today });
                  }}>
                    <Icon name="play" />
                  </button>
                ) : (
                  <span className={`${s.done} ${status === 'pain' ? s.pain : ''}`}>{status === 'pain' ? 'Stopped for pain' : 'Done'}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className={s.theme}><ThemePicker /></div>
    </section>
  );
}
