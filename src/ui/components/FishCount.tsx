import c from './chunky.module.css';
import s from './FishCount.module.css';

/** The fish the player has (🐟 until the Floe fish icon lands); a button that opens the shop. `bump` pops the count. */
export function FishCount({ fish, bump = false, onClick }: { fish: number; bump?: boolean; onClick: () => void }) {
  return (
    <button className={`${c.pill} ${c.pillButton} ${s.fish}`} aria-label={`${fish} fish, open the shop`} aria-haspopup="dialog" onClick={onClick}>
      <span className={s.icon} aria-hidden="true">🐟</span>
      <span key={fish} className={bump ? c.bump : undefined}>{fish}</span>
    </button>
  );
}
