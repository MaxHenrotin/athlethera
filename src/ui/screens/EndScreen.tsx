import chestUrl from '../../assets/chest-wood.webp';
import { currentStreak } from '../../game/streak';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import { CollectLink } from '../components/CollectLink';
import { StreakPill } from '../components/StreakPill';
import s from './EndScreen.module.css';

/** The end of today's session: the recap and the chests, or what to do when nothing was done. */
export function EndScreen() {
  const { save, ui } = useApp();
  const state = useSave((x) => x.save);
  const today = useToday();
  const record = state.days[today];
  const streak = currentStreak(state.days, today);
  const back = (
    <button className={`${c.btn} ${c.btnWhite}`} onClick={() => ui.getState().setOverlay(null)}>Back to path</button>
  );

  if (!record) {
    async function retry() {
      await save.getState().startSession();
      ui.getState().setOverlay('session');
    }
    return (
      <section className={s.screen}>
        <h2 className={s.title}>No exercise done</h2>
        <p className={s.text}>Do at least one exercise to keep your streak and earn today's chest.</p>
        <div className={s.actions}>
          <button className={c.btn} onClick={() => void retry()}>Try again</button>
          {back}
        </div>
      </section>
    );
  }

  const name = (id: string) => state.exercises.find((e) => e.id === id)?.name;
  const lines = [...record.done.map((id) => [id, 'done'] as const), ...record.skipped.map((id) => [id, 'skipped'] as const)]
    .filter(([id]) => name(id));
  return (
    <section className={s.screen}>
      <h2 className={s.title}>Session complete!</h2>
      <StreakPill streak={streak} />
      <div className={s.chestBox}>
        <img src={chestUrl} alt="" />
        <span className={s.chestCount}>×{record.chests}</span>
      </div>
      <div>
        <p className={s.earned}>{record.chests === 1 ? 'You earned a chest' : `You earned ${record.chests} chests`}</p>
        {record.chests > 1 && <p className={s.bonus}>{record.chests === 3 ? '30' : '7'}-day streak bonus</p>}
      </div>
      <CollectLink earned={record.chests} max={record.chests} className={s.collect} />
      <p className={s.hint}>Your chests open on Athlepolis. If something goes wrong there, tap the button again: you never get a chest twice.</p>
      {lines.length > 0 && (
        <ul className={`${c.card} ${s.recap}`} aria-label="Recap">
          {lines.map(([id, how]) => (
            <li key={id} className={how === 'skipped' ? s.skipped : ''}>
              <span className={`${s.mark} ${how === 'done' ? s.markDone : s.markSkipped}`} aria-label={how}>{how === 'done' ? '✓' : '–'}</span>
              <span>{name(id)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className={s.actions}>{back}</div>
    </section>
  );
}
