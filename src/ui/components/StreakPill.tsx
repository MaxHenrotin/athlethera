import c from './chunky.module.css';

/** The streak; with `bump`, the number pops each time it changes. */
export function StreakPill({ streak, bump = false }: { streak: number; bump?: boolean }) {
  return (
    <span className={c.pill} role="img" aria-label={`${streak} day streak`}>
      <span className={c.pillIcon} aria-hidden="true">🔥</span>
      <span key={streak} className={bump ? c.bump : undefined}>{streak}</span>
    </span>
  );
}
