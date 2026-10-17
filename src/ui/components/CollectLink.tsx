import chestUrl from '../../assets/chest-wood.webp';
import { collectUrl, todayChests } from '../../game/chests';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import c from './chunky.module.css';
import s from './CollectLink.module.css';

/**
 * Today's chests, earned out of the most today can give, and the link that hands them to Athlepolis in the same tab.
 * Safe to tap again: it never gives a chest twice.
 */
export function CollectLink({ className = '' }: { className?: string }) {
  const { athlepolisUrl } = useApp();
  const state = useSave((x) => x.save);
  const { earned, max } = todayChests(state, useToday());
  return (
    <a className={`${c.btn} ${s.link} ${className}`} href={collectUrl(athlepolisUrl, earned)}>
      <img className={s.chest} src={chestUrl} alt="" />
      <span>Chests earned today</span>
      <span className={s.count}>{earned}/{max}</span>
    </a>
  );
}
