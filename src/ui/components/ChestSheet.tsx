import { useId } from 'react';
import chestOpen from '../../assets/brand/chest-open.svg';
import ball from '../../assets/brand/floe-ball.svg';
import fish from '../../assets/brand/fish.svg';
import { milestoneBonus } from '../../game/milestones';
import type { Reward } from '../../game/state';
import type { World } from '../island';
import { Badge } from './Badge';
import c from './chunky.module.css';
import s from './ChestSheet.module.css';
import sheet from './Sheet.module.css';

const sum = (rewards: Reward[], key: 'fish' | 'goal') => rewards.reduce((total, r) => total + r[key], 0);

/** The chest, open: what today's exercises earned, each line dropping in. Collecting plays it all on the path. */
export function ChestSheet({ rewards, world, onCollect }: { rewards: Reward[]; world: World; onCollect: () => void }) {
  const id = useId();
  const paid = sum(rewards, 'fish');
  const goal = sum(rewards, 'goal');
  return (
    <div className={sheet.backdrop} onKeyDown={(e) => e.key === 'Escape' && onCollect()}>
      <div className={`${sheet.sheet} ${s.chest}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        <img className={s.art} src={chestOpen} alt="" />
        <h2 id={id} className={s.title}>Your chest</h2>
        <ul className={s.rewards} aria-label="Rewards">
          {rewards.some((r) => r.first) && <li className={s.reward}><img className={s.icon} src={ball} alt="" />Streak +1</li>}
          {world === 'floes'
            ? <li className={s.reward}><span className={s.icon} aria-hidden="true">❄️</span>Snow piling up</li>
            : <li className={s.reward}><span className={s.icon} aria-hidden="true">🌱</span>Plants growing</li>}
          {paid > 0 && <li className={s.reward}><img className={s.icon} src={fish} alt="" />+{paid} fish</li>}
          {goal > 0 && <li className={s.reward}><img className={s.icon} src={chestOpen} alt="" />Today's goal: +{goal} fish</li>}
          {rewards.filter((r) => r.milestone).map((r) => (
            <li key={r.milestone} className={s.reward}><Badge days={r.milestone} className={s.badge} />{r.milestone}-day badge: +{milestoneBonus(r.milestone)} fish</li>
          ))}
        </ul>
        <button className={`${c.btn} ${c.btnReward}`} autoFocus onClick={onCollect}>Collect</button>
      </div>
    </div>
  );
}
