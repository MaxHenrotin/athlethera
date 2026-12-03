import ball from '../../assets/brand/streak-ball.svg';
import c from './chunky.module.css';

/**
 * The streak (Floe's StreakChip: the ball, with a flame on it, and the count on coral-soft), a button that opens the rules; with `bump`, the
 * number pops each time it changes. With `unseen`, a blue "!" says it can be tapped.
 */
export function StreakPill({ streak, bump = false, unseen, open, onClick, ballRef }: {
  streak: number; bump?: boolean; unseen: boolean; open: boolean; onClick: () => void; ballRef?: React.Ref<HTMLImageElement>;
}) {
  return (
    <button className={`${c.pill} ${c.pillButton}`} aria-label={`${streak} day streak`} aria-haspopup="dialog" aria-expanded={open}
      onClick={onClick}>
      <img ref={ballRef} className={`${c.ball} ${bump ? c.bump : ''}`} src={ball} alt="" />
      <span key={streak} className={bump ? c.bump : undefined}>{streak}</span>
      {unseen && <span className={c.alert} aria-hidden="true">!</span>}
    </button>
  );
}
