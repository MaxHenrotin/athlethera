import { exerciseSeconds } from '../../game/run';
import type { Exercise } from '../../game/state';
import { exerciseSummary, formatSeconds } from '../format';
import { Icon } from './Icon';
import s from './ExerciseInfo.module.css';

/** An exercise at a glance: sets × length, then the rest when there is one. */
export function ExerciseChips({ exercise: e }: { exercise: Exercise }) {
  return (
    <span className={s.chips} role="img" aria-label={exerciseSummary(e)}>
      <span className={`${s.chip} ${s.sets}`}>{e.sets} × {e.seconds} s</span>
      {e.sets > 1 && e.restSeconds > 0 && <span className={s.chip}><Icon name="rest" className={s.chipIcon} /> {e.restSeconds} s</span>}
    </span>
  );
}

/** The left column of a card or a bubble: a timer over the whole run's time. */
export function ExerciseTime({ exercise, className }: { exercise: Exercise; className: string }) {
  const time = formatSeconds(exerciseSeconds(exercise));
  return (
    <div className={`${s.time} ${className}`} role="img" aria-label={`${time} in all`}>
      <Icon name="timer" />
      {time}
    </div>
  );
}
