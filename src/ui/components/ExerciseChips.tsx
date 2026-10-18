import { exerciseSeconds } from '../../game/run';
import type { Exercise } from '../../game/state';
import { exerciseSummary, formatSeconds } from '../format';
import s from './ExerciseChips.module.css';

/** An exercise at a glance: sets × length, then the rest and the total time when there is more than one set. */
export function ExerciseChips({ exercise: e }: { exercise: Exercise }) {
  return (
    <span className={s.chips} role="img" aria-label={exerciseSummary(e)}>
      <span className={`${s.chip} ${s.sets}`}>{e.sets} × {e.seconds} s</span>
      {e.sets > 1 && e.restSeconds > 0 && <span className={s.chip}><span className={s.icon}>☕</span> {e.restSeconds} s</span>}
      {e.sets > 1 && <span className={s.chip}><span className={s.icon}>⏱️</span> {formatSeconds(exerciseSeconds(e))}</span>}
    </span>
  );
}
