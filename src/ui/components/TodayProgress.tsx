import { todayProgress } from '../../game/progress';
import { useSave, useToday } from '../../state/StoreProvider';
import s from './TodayProgress.module.css';

/**
 * Today so far (Floe's ProgressFloe): the exercises done out of today's, as a count and a track, ending on the chest
 * of today's goal (🎁 until the Floe chest lands), lit once it is open. Not a button.
 */
export function TodayProgress() {
  const state = useSave((x) => x.save);
  const today = useToday();
  const { done, total } = todayProgress(state, today);
  const goal = !!state.days[today]?.goal;
  return (
    <div className={s.progress} role="img" aria-label={`Today: ${done} of ${total} done`}>
      <span className={s.label}>Today</span>
      <span className={s.track}>
        <span className={s.fill} style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </span>
      <span key={done} className={s.count}>{done}/{total}</span>
      <span className={`${s.chest} ${goal ? s.open : ''}`} aria-hidden="true">🎁</span>
    </div>
  );
}
