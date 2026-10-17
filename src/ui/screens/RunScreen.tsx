import { useEffect, useState } from 'react';
import { phases, runOutcome } from '../../game/run';
import type { Exercise } from '../../game/state';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import sheet from '../components/Sheet.module.css';
import { formatSeconds } from '../format';
import { useCountdown } from '../useCountdown';
import s from './RunScreen.module.css';

function Ring({ seconds, onDone, onFrozen }: { seconds: number; onDone: () => void; onFrozen: () => void }) {
  const left = useCountdown(seconds, onDone, onFrozen);
  return (
    <div className={s.target}>
      <div className={s.ring} style={{ '--p': left / seconds } as React.CSSProperties}>
        <div className={s.ringInner}>{formatSeconds(left)}</div>
      </div>
    </div>
  );
}

function SetDots({ exercise, done }: { exercise: Exercise; done: number }) {
  return (
    <div className={s.dots} aria-hidden="true">
      {Array.from({ length: exercise.sets }, (_, i) => (
        <span key={i} className={`${s.dot} ${i < done ? s.dotDone : i === done ? s.dotNow : ''}`} />
      ))}
    </div>
  );
}

/**
 * One run of an exercise: every countdown plays on its own, with no pause and no skip. Giving up, or leaving the app,
 * cancels the run; only a run of today's island that reaches the end can validate the exercise.
 */
export function RunScreen({ id, day }: { id: string; day: string }) {
  const { save, ui } = useApp();
  const exercise = useSave((x) => x.save.exercises.find((e) => e.id === id));
  const today = useToday();
  const [steps] = useState(() => (exercise ? phases(exercise) : []));
  const [at, setAt] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const name = exercise?.name;

  /** Leaving the app in any way cancels the run, like giving up. */
  function cancel() {
    ui.getState().setNotice(`${name} was cancelled: you left the app during the exercise.`);
    ui.getState().setOverlay(null);
  }

  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && cancel();
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    // Keeps the screen on: a phone locking itself in the middle of a set would cancel the run.
    const lock = navigator.wakeLock?.request('screen').catch(() => null);
    // The page can stay visible behind another window: losing the focus counts as leaving too.
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('blur', cancel);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('blur', cancel);
      window.removeEventListener('beforeunload', onLeave);
      void lock?.then((l) => l?.release());
    };
  }, [ui, name]);

  if (!exercise) return null;
  const phase = steps[at];

  async function finish() {
    const before = save.getState().save;
    const outcome = runOutcome(before, id, day, today);
    if (outcome === 'counts') {
      await save.getState().validateExercise(id);
      ui.getState().setGrowth({ day: today, id, first: !before.days[today] });
    }
    const chests = (save.getState().save.days[today]?.chests ?? 0) - (before.days[today]?.chests ?? 0);
    ui.getState().setOverlay({ screen: 'done', id, chests, outcome });
  }
  const next = () => (at + 1 < steps.length ? setAt(at + 1) : void finish());
  const ring = <Ring key={at} seconds={phase.seconds} onDone={next} onFrozen={cancel} />;
  const setLabel = `set ${phase.set} of ${exercise.sets}`;

  return (
    <section className={`${s.screen} ${phase.kind === 'rest' ? s.rest : ''}`}>
      <div className={s.top}>
        <button className={`${c.btn} ${c.btnWhite} ${c.btnSmall}`} onClick={() => setConfirming(true)}>Give up</button>
        <div className={s.bar} role="progressbar" aria-label="Progress" aria-valuenow={Math.round((at / steps.length) * 100)}>
          <div className={s.fill} style={{ width: `${(at / steps.length) * 100}%` }} />
        </div>
      </div>
      {phase.kind === 'rest' ? (
        <div className={s.body}>
          <p className={s.restTitle}>Rest</p>
          {ring}
          <p className={s.setLabel}>Next: {setLabel}</p>
        </div>
      ) : (
        <div className={s.body}>
          <h2 className={s.name}>{exercise.name}</h2>
          {exercise.instruction && <p className={`${c.card} ${s.instruction}`}>{exercise.instruction}</p>}
          <SetDots exercise={exercise} done={phase.set - 1} />
          <p className={s.setLabel}>{phase.kind === 'ready' ? 'Get ready' : `Set ${phase.set} of ${exercise.sets}`}</p>
          {ring}
          <p className={s.hint}>As many good reps as you can until the timer ends.</p>
        </div>
      )}
      {confirming && (
        <div className={sheet.backdrop}>
          <div className={`${sheet.sheet} ${sheet.confirm}`} role="dialog" aria-modal="true" aria-labelledby="give-up-title">
            <h2 id="give-up-title" className={s.confirmTitle}>Give up {exercise.name}?</h2>
            <p className={sheet.confirmText}>It won't count for today.</p>
            <div className={sheet.buttons}>
              <button className={`${c.btn} ${c.btnWhite}`} onClick={() => setConfirming(false)}>Keep going</button>
              <button className={c.btn} onClick={() => ui.getState().setOverlay(null)}>Yes, give up</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
