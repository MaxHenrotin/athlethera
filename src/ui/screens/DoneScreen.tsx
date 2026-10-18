import chestUrl from '../../assets/chest-wood.webp';
import { chestsForStreak } from '../../game/chests';
import { currentStreak } from '../../game/streak';
import { useApp, useSave, useToday, useUi } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import s from './DoneScreen.module.css';

const NO_REWARD = {
  again: 'Already done today.',
  otherDay: "Only today's exercises earn chests.",
};

/** The end of a run: the rewards it earned, which the path then plays, or why it earned none. */
export function DoneScreen({ id, outcome }: { id: string; outcome: 'counts' | 'again' | 'otherDay' }) {
  const { ui } = useApp();
  const state = useSave((x) => x.save);
  const rewards = useUi((u) => u.rewards);
  const streak = currentStreak(state.days, useToday());
  const name = state.exercises.find((e) => e.id === id)?.name;
  const back = () => ui.getState().setOverlay(null);
  return (
    <section className={s.screen}>
      <h2 className={s.title}>{name} done!</h2>
      {outcome !== 'counts' ? (
        <>
          <p className={s.text}>{NO_REWARD[outcome]}</p>
          <button className={`${c.btn} ${c.btnWhite} ${s.action}`} onClick={back}>Back to path</button>
        </>
      ) : rewards && (
        <>
          <ul className={s.rewards} aria-label="Rewards">
            {rewards.first && (
              <li className={s.reward}><span className={s.icon} aria-hidden="true">🔥</span>Streak +1</li>
            )}
            <li className={s.reward}><span className={s.icon} aria-hidden="true">🌱</span>Plants growing</li>
            {rewards.chests > 0 && (
              <li className={s.reward}>
                <img className={s.icon} src={chestUrl} alt="" />
                {rewards.chests === 1 ? '1 chest earned' : `${rewards.chests} chests earned`}
                {rewards.chests > 1 && ` (${chestsForStreak(streak) === 3 ? '30' : '7'}-day bonus)`}
              </li>
            )}
          </ul>
          <button className={`${c.btn} ${s.action}`} onClick={back}>Collect rewards</button>
        </>
      )}
    </section>
  );
}
