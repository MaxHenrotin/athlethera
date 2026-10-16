import c from './chunky.module.css';

export function StreakPill({ streak }: { streak: number }) {
  return (
    <span className={c.pill} role="img" aria-label={`${streak} day streak`}>
      <span className={c.pillIcon} aria-hidden="true">🔥</span>
      {streak}
    </span>
  );
}
