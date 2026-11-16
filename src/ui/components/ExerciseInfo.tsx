import { exerciseSeconds } from '../../game/run';
import type { Exercise } from '../../game/state';
import { exerciseSummary, formatSeconds, setDose } from '../format';
import { Icon } from './Icon';
import s from './ExerciseInfo.module.css';

/** An exercise at a glance: sets × length (or reps), then the rest when there is one. */
export function ExerciseChips({ exercise: e }: { exercise: Exercise }) {
  return (
    <span className={s.chips} role="img" aria-label={exerciseSummary(e)}>
      <span className={`${s.chip} ${s.sets}`}>{e.sets} × {setDose(e)}</span>
      {e.sets > 1 && e.restSeconds > 0 && <span className={s.chip}><Icon name="rest" className={s.chipIcon} /> {e.restSeconds} s</span>}
    </span>
  );
}

/**
 * The left column of a card or a bubble: a timer over the whole run's time, or, for an exercise counted in reps, the
 * reps of all its sets.
 */
export function ExerciseTime({ exercise, className }: { exercise: Exercise; className: string }) {
  if (exercise.reps !== undefined) {
    const reps = exercise.sets * exercise.reps;
    return (
      <div className={`${s.time} ${className}`} role="img" aria-label={`${reps} reps in all`}>
        <Icon name="exercise" />
        {reps}
        <span className={s.unit}>reps</span>
      </div>
    );
  }
  const time = formatSeconds(exerciseSeconds(exercise));
  return (
    <div className={`${s.time} ${className}`} role="img" aria-label={`${time} in all`}>
      <Icon name="timer" />
      {time}
    </div>
  );
}
