import gold from '../../assets/brand/milestones/milestone-badge-gold.svg';
import coral from '../../assets/brand/milestones/milestone-badge.svg';
import s from './Badge.module.css';

/** A streak milestone's badge with its number in the white disc (gold for 100 days), faded until it is earned. */
export function Badge({ days, earned = true, className = '' }: { days: number; earned?: boolean; className?: string }) {
  return (
    <span className={`${s.badge} ${earned ? '' : s.locked} ${className}`} aria-hidden="true">
      <img src={days >= 100 ? gold : coral} alt="" />
      <span className={`${s.number} ${days >= 100 ? s.three : ''}`}>{days}</span>
    </span>
  );
}
