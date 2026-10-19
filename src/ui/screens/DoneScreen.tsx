import chestUrl from '../../assets/chest-wood.webp';
import { useApp, useSave, useUi } from '../../state/StoreProvider';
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
            <li className={s.reward}><span className={s.icon} aria-hidden="true">❄️</span>Snow piling up</li>
            {rewards.chest && (
              <li className={s.reward}><img className={s.icon} src={chestUrl} alt="" />1 chest earned</li>
            )}
          </ul>
          <button className={`${c.btn} ${s.action}`} onClick={back}>Collect rewards</button>
        </>
      )}
    </section>
  );
}
