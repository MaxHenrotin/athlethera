import c from './chunky.module.css';

/** The streak, a button that opens the rules; with `bump`, the number pops each time it changes. */
export function StreakPill({ streak, bump = false, open, onClick }: { streak: number; bump?: boolean; open: boolean; onClick: () => void }) {
  return (
    <button className={`${c.pill} ${c.pillButton}`} aria-label={`${streak} day streak`} aria-haspopup="dialog" aria-expanded={open}
      onClick={onClick}>
      <span className={c.pillIcon} aria-hidden="true">🔥</span>
      <span key={streak} className={bump ? c.bump : undefined}>{streak}</span>
    </button>
  );
}
