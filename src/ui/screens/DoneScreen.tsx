import chestClosed from '../../assets/brand/chest-closed.svg';
import sealCelebrate from '../../assets/mascot/seal-celebrate.svg';
import sealNeutral from '../../assets/mascot/seal-neutral.svg';
import sealRest from '../../assets/mascot/seal-rest.svg';
import { useApp, useSave } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import { Seal } from '../components/Seal';
import s from './DoneScreen.module.css';

const NO_REWARD = {
  again: 'Already done today.',
  otherDay: "Only today's exercises count.",
};

/**
 * The end of a run: the chest it earned, waiting at the top right of the path, or why it earned none. After a stop for `pain`,
 * no celebration: a word to take it easy and see someone about it. The simple list theme shows neither the seal nor
 * any chest. Back on the path, the seal celebrates a chest just earned.
 */
export function DoneScreen({ id, outcome, pain }: { id: string; outcome: 'counts' | 'again' | 'otherDay'; pain: boolean }) {
  const { ui } = useApp();
  const state = useSave((x) => x.save);
  const plain = state.theme === 'plain';
  const name = state.exercises.find((e) => e.id === id)?.name;
  const back = () => ui.getState().setOverlay(null);
  const backTo = plain ? 'Back' : 'Back to path';
  if (pain) {
    return (
      <section className={s.screen}>
        {!plain && <Seal className={s.seal} src={sealRest} rest />}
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
      <Seal className={s.seal} src={outcome === 'counts' ? sealCelebrate : sealNeutral} />
      <h2 className={s.title}>{name} done!</h2>
      {outcome === 'counts'
        ? <p className={s.chest}><img src={chestClosed} alt="" />Your chest is waiting at the top right.</p>
        : <p className={s.text}>{NO_REWARD[outcome]}</p>}
      <button className={`${c.btn} ${outcome === 'counts' ? '' : c.btnQuiet} ${s.action}`}
        onClick={() => { ui.getState().setCheer(outcome === 'counts'); back(); }}>{backTo}</button>
    </section>
  );
}
