import { useState } from 'react';
import { currentExercise } from '../../game/session';
import type { Exercise, Session } from '../../game/state';
import { useApp, useSave } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import { formatSeconds } from '../format';
import { useCountdown } from '../useCountdown';
import s from './SessionScreen.module.css';

function Ring({ left, total }: { left: number; total: number }) {
  return (
    <div className={s.ring} style={{ '--p': total ? left / total : 0 } as React.CSSProperties}>
      <div className={s.ringInner}>{formatSeconds(left)}</div>
    </div>
  );
}

/** A timed set: start, pause, and the set is done when the timer runs out. */
function TimedSet({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const [running, setRunning] = useState(false);
  const left = useCountdown(seconds, running, onDone);
  return (
    <>
      <div className={s.target}><Ring left={left} total={seconds} /></div>
      <button className={`${c.btn} ${running ? c.btnWhite : c.btnGreen} ${s.main}`} onClick={() => setRunning(!running)}>
        {running ? 'Pause timer' : 'Start timer'}
      </button>
    </>
  );
}

function Rest({ seconds, next, onDone }: { seconds: number; next: string; onDone: () => void }) {
  const left = useCountdown(seconds, true, onDone);
  return (
    <div className={s.body}>
      <p className={s.restTitle}>Rest</p>
      <div className={s.target}><Ring left={left} total={seconds} /></div>
      <p className={s.setLabel}>Next: {next}</p>
      <button className={`${c.btn} ${s.main}`} onClick={onDone}>Skip rest</button>
    </div>
  );
}

function SetDots({ exercise, session }: { exercise: Exercise; session: Session }) {
  return (
    <div className={s.sets}>
      <div className={s.dots} aria-hidden="true">
        {Array.from({ length: exercise.sets }, (_, i) => (
          <span key={i} className={`${s.dot} ${i < session.setsDone ? s.dotDone : i === session.setsDone ? s.dotNow : ''}`} />
        ))}
      </div>
      <p className={s.setLabel}>Set {session.setsDone + 1} of {exercise.sets}</p>
    </div>
  );
}

export function SessionScreen() {
  const { save, ui } = useApp();
  const state = useSave((x) => x.save);
  const [resting, setResting] = useState(false);
  const session = state.session;
  const exercise = currentExercise(state);
  if (!session || !exercise) return null;

  /** Runs a step; the session ends on the recap once the last exercise is done or skipped. */
  async function run(step: () => Promise<void>) {
    await step();
    if (!save.getState().save.session) ui.getState().setOverlay('end');
  }
  async function setDone() {
    const before = session!.index;
    await run(() => save.getState().completeSet());
    const after = save.getState().save.session;
    if (after && after.index === before && exercise!.restSeconds > 0) setResting(true);
  }

  const progress = (session.index + session.setsDone / exercise.sets) / session.queue.length;
  return (
    <section className={`${s.screen} ${resting ? s.rest : ''}`}>
      <div className={s.top}>
        <button className={s.close} aria-label="Close the session" onClick={() => ui.getState().setOverlay(null)}>✕</button>
        <div className={s.bar} role="progressbar" aria-label="Session progress" aria-valuenow={Math.round(progress * 100)}>
          <div className={s.fill} style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      {resting ? (
        <Rest seconds={exercise.restSeconds} next={`set ${session.setsDone + 1} of ${exercise.sets}`} onDone={() => setResting(false)} />
      ) : (
        <div className={s.body}>
          <p className={s.count}>Exercise {session.index + 1} of {session.queue.length}</p>
          <h2 className={s.name}>{exercise.name}</h2>
          {exercise.instruction && <p className={`${c.card} ${s.instruction}`}>{exercise.instruction}</p>}
          <SetDots exercise={exercise} session={session} />
          {exercise.kind === 'time' ? (
            <TimedSet key={`${session.index}-${session.setsDone}`} seconds={exercise.amount} onDone={() => void setDone()} />
          ) : (
            <>
              <div className={s.target}>
                <p className={s.reps}><span className={s.big}>{exercise.amount}</span><span className={s.unit}>{exercise.amount === 1 ? 'rep' : 'reps'}</span></p>
              </div>
              <button className={`${c.btn} ${c.btnGreen} ${s.main}`} onClick={() => void setDone()}>Set done</button>
            </>
          )}
          <div className={s.nav}>
            <button className={`${c.btn} ${c.btnWhite} ${c.btnSmall}`} aria-label="Previous exercise" disabled={session.index === 0}
              onClick={() => void run(() => save.getState().previousExercise())}>← Previous</button>
            <button className={`${c.btn} ${c.btnWhite} ${c.btnSmall}`} aria-label="Skip exercise"
              onClick={() => void run(() => save.getState().skipExercise())}>Skip →</button>
          </div>
        </div>
      )}
    </section>
  );
}
