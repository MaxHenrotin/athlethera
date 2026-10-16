import chestUrl from '../../assets/chest-wood.webp';
import { collectUrl } from '../../game/chests';
import { useApp } from '../../state/StoreProvider';
import c from './chunky.module.css';
import s from './CollectLink.module.css';

/** Hands today's chests to Athlepolis, in the same tab. Safe to tap again: it never gives a chest twice. */
export function CollectLink({ chests, className = '' }: { chests: number; className?: string }) {
  const { athlepolisUrl } = useApp();
  return (
    <a className={`${c.btn} ${s.link} ${className}`} href={collectUrl(athlepolisUrl, chests)}>
      <img className={s.chest} src={chestUrl} alt="" />
      <span>Collect on Athlepolis</span>
      <span className={s.count}>×{chests}</span>
    </a>
  );
}
