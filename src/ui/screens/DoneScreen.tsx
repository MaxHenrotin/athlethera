import chestUrl from '../../assets/chest-wood.webp';
import { chestsForStreak } from '../../game/chests';
import { currentStreak } from '../../game/streak';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import { CollectLink } from '../components/CollectLink';
import { StreakPill } from '../components/StreakPill';
import s from './DoneScreen.module.css';

const NO_CHEST = {
  counts: "You already have today's 3 chests.",
  again: 'Already done today: no new chest.',
  otherDay: "Only today's exercises count: no chest.",
};

/** The end of a run: the chests it earned, or why it earned none. */
export function DoneScreen({ id, chests, outcome }: { id: string; chests: number; outcome: 'counts' | 'again' | 'otherDay' }) {
  const { ui } = useApp();
  const state = useSave((x) => x.save);
  const streak = currentStreak(state.days, useToday());
  const name = state.exercises.find((e) => e.id === id)?.name;
  return (
    <section className={s.screen}>
      <h2 className={s.title}>{name} done!</h2>
      <StreakPill streak={streak} />
      {chests > 0 ? (
        <>
          <div className={s.chestBox}>
            <img src={chestUrl} alt="" />
            <span className={s.chestCount}>×{chests}</span>
          </div>
          <div>
            <p className={s.earned}>{chests === 1 ? 'You earned a chest' : `You earned ${chests} chests`}</p>
            {chests > 1 && <p className={s.bonus}>{chestsForStreak(streak) === 3 ? '30' : '7'}-day streak bonus</p>}
          </div>
        </>
      ) : (
        <p className={s.text}>{NO_CHEST[outcome]}</p>
      )}
      <CollectLink className={s.collect} />
      <p className={s.hint}>Your chests open on Athlepolis. If something goes wrong there, tap the button again: you never get a chest twice.</p>
      <div className={s.actions}>
        <button className={`${c.btn} ${c.btnWhite}`} onClick={() => ui.getState().setOverlay(null)}>Back to path</button>
      </div>
    </section>
  );
}
