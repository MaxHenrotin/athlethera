import chestOpen from '../../assets/brand/chest-open.svg';
import ball from '../../assets/brand/floe-ball.svg';
import fish from '../../assets/brand/fish.svg';
import sealCelebrate from '../../assets/mascot/seal-celebrate.svg';
import sealNeutral from '../../assets/mascot/seal-neutral.svg';
import sealRest from '../../assets/mascot/seal-rest.svg';
import { milestoneBonus } from '../../game/milestones';
import { useApp, useSave, useUi } from '../../state/StoreProvider';
import { Badge } from '../components/Badge';
import c from '../components/chunky.module.css';
import s from './DoneScreen.module.css';

const NO_REWARD = {
  again: 'Already done today.',
  otherDay: "Only today's exercises count.",
};

/**
 * The end of a run: the rewards it earned, which the path then plays, or why it earned none. After a stop for `pain`,
 * no celebration: a word to take it easy and see someone about it. The simple list theme shows neither the seal nor
 * any reward.
 */
export function DoneScreen({ id, outcome, pain }: { id: string; outcome: 'counts' | 'again' | 'otherDay'; pain: boolean }) {
  const { ui } = useApp();
  const state = useSave((x) => x.save);
  const rewards = useUi((u) => u.rewards);
  const plain = state.theme === 'plain';
  const name = state.exercises.find((e) => e.id === id)?.name;
  const back = () => ui.getState().setOverlay(null);
  const backTo = plain ? 'Back' : 'Back to path';
  if (pain) {
    return (
      <section className={s.screen}>
        {!plain && <img className={s.seal} src={sealRest} alt="" />}
        <h2 className={s.title}>Take it easy</h2>
        <p className={`${s.text} ${s.pain}`}>Don't push through pain. Rest, and talk to a physio or a doctor about it.</p>
        {outcome === 'counts' && <p className={s.text}>{name} still counts for today.</p>}
        <button className={`${c.btn} ${s.action}`} onClick={back}>{backTo}</button>
      </section>
    );
  }
  if (plain) {
    return (
      <section className={s.screen}>
        <h2 className={s.title}>{name} done</h2>
        {outcome !== 'counts' && <p className={s.text}>{NO_REWARD[outcome]}</p>}
        <button className={`${c.btn} ${s.action}`} onClick={back}>{backTo}</button>
      </section>
    );
  }
  return (
    <section className={s.screen}>
      <img className={s.seal} src={outcome === 'counts' ? sealCelebrate : sealNeutral} alt="" />
      <h2 className={s.title}>{name} done!</h2>
      {outcome !== 'counts' ? (
        <>
          <p className={s.text}>{NO_REWARD[outcome]}</p>
          <button className={`${c.btn} ${c.btnQuiet} ${s.action}`} onClick={back}>Back to path</button>
        </>
      ) : rewards && (
        <>
          <ul className={s.rewards} aria-label="Rewards">
            {rewards.first && (
              <li className={s.reward}><img className={s.icon} src={ball} alt="" />Streak +1</li>
            )}
            {state.theme === 'floes'
              ? <li className={s.reward}><span className={s.icon} aria-hidden="true">❄️</span>Snow piling up</li>
              : <li className={s.reward}><span className={s.icon} aria-hidden="true">🌱</span>Plants growing</li>}
            {rewards.fish > 0 && (
              <li className={s.reward}><img className={s.icon} src={fish} alt="" />+{rewards.fish} fish</li>
            )}
            {rewards.goal > 0 && (
              <li className={s.reward}><img className={s.icon} src={chestOpen} alt="" />Today's goal: +{rewards.goal} fish</li>
            )}
            {rewards.milestone > 0 && (
              <li className={s.reward}><Badge days={rewards.milestone} className={s.badge} />{rewards.milestone}-day badge: +{milestoneBonus(rewards.milestone)} fish</li>
            )}
          </ul>
          <button className={`${c.btn} ${c.btnReward} ${s.action}`} onClick={back}>Collect rewards</button>
        </>
      )}
    </section>
  );
}
