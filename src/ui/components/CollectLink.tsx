import chestUrl from '../../assets/chest-wood.webp';
import { collectUrl } from '../../game/chests';
import { useApp } from '../../state/StoreProvider';
import c from './chunky.module.css';
import s from './CollectLink.module.css';

/**
 * Today's chests, earned out of the most today can give, and the link that hands them to Athlepolis in the same tab.
 * Safe to tap again: it never gives a chest twice.
 */
export function CollectLink({ earned, max, className = '' }: { earned: number; max: number; className?: string }) {
  const { athlepolisUrl } = useApp();
  return (
    <a className={`${c.btn} ${s.link} ${className}`} href={collectUrl(athlepolisUrl, earned)}>
      <img className={s.chest} src={chestUrl} alt="" />
      <span>Chests earned today</span>
      <span className={s.count}>{earned}/{max}</span>
    </a>
  );
}
