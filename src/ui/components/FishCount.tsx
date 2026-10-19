import fish from '../../assets/brand/fish.svg';
import c from './chunky.module.css';
import s from './FishCount.module.css';

/** The fish the player has; a button that opens the shop. `bump` pops the count. */
export function FishCount({ count, bump = false, onClick }: { count: number; bump?: boolean; onClick: () => void }) {
  return (
    <button className={`${c.pill} ${c.pillButton} ${s.fish}`} aria-label={`${count} fish, open the shop`} aria-haspopup="dialog" onClick={onClick}>
      <img className={s.icon} src={fish} alt="" />
      <span key={count} className={bump ? c.bump : undefined}>{count}</span>
    </button>
  );
}
