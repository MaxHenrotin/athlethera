import { useEffect, useState } from 'react';
import { phases, runOutcome, type Phase } from '../../game/run';
import type { Exercise } from '../../game/state';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import sheet from '../components/Sheet.module.css';
import { formatSeconds } from '../format';
import { FINAL_SECONDS, useCountdown } from '../useCountdown';
import s from './RunScreen.module.css';

const sum = (list: Phase[]) => list.reduce((total, p) => total + p.seconds, 0);

/** What to do right now, in a few words. */
function cue(kind: Phase['kind'], left: number): string {
  if (kind === 'set') return left > FINAL_SECONDS ? 'As many good reps as you can' : 'Almost there!';
  return kind === 'rest' && left > FINAL_SECONDS ? 'Breathe and shake it out' : 'Get in position';
}

/** The countdown ring: it drains smoothly, and its last seconds show as one big number each. */
function Dial({ seconds, left }: { seconds: number; left: number }) {
  const final = left <= FINAL_SECONDS;
  return (
    <div className={s.target}>
      <div className={`${s.ring} ${final ? s.final : ''}`}>
        <svg className={s.dial} viewBox="0 0 100 100" aria-hidden="true">
          <circle className={s.arc} cx="50" cy="50" r="41.5" pathLength="1" style={{ '--d': `${seconds}s` } as React.CSSProperties} />
        </svg>
        <div className={s.ringInner}>
          {final ? <span key={left} className={s.count}>{left}</span> : formatSeconds(left)}
        </div>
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

/** One countdown of the run. Remounted for each (React `key`), so that its timer and its animations start over. */
function PhaseView({ exercise, steps, at, onDone, onFrozen, onGiveUp }: {
  exercise: Exercise; steps: Phase[]; at: number; onDone: () => void; onFrozen: () => void; onGiveUp: () => void;
}) {
  const phase = steps[at];
  const left = useCountdown(phase.seconds, onDone, onFrozen);
  const total = sum(steps);
  const before = sum(steps.slice(0, at));
  const rest = phase.kind === 'rest';
  const bar = { '--from': before / total, '--to': (before + phase.seconds) / total, '--d': `${phase.seconds}s` };

  return (
    <section className={`${s.screen} ${rest ? s.rest : ''}`}>
      <div className={s.top}>
        <button className={`${c.btn} ${c.btnWhite} ${c.btnSmall}`} onClick={onGiveUp}>Give up</button>
        <div className={s.bar} role="progressbar" aria-label="Progress" aria-valuenow={Math.round((before / total) * 100)}>
          <div className={s.fill} style={bar as React.CSSProperties} />
        </div>
        <span className={s.left} role="timer" aria-label="Time left">{formatSeconds(total - before - phase.seconds + left)}</span>
      </div>
      <div className={s.body}>
        <p className={s.name}>{exercise.name}</p>
        <h2 className={s.phase}>{phase.kind === 'ready' ? 'Get ready' : rest ? 'Rest' : `Set ${phase.set} of ${exercise.sets}`}</h2>
        <SetDots exercise={exercise} done={phase.set - 1} />
        <Dial seconds={phase.seconds} left={left} />
        <p className={s.cue}>{cue(phase.kind, left)}</p>
        {(rest || exercise.instruction) && (
          <div className={`${c.card} ${s.instruction}`}>
            {rest && <p className={s.next}>Up next: set {phase.set} of {exercise.sets}</p>}
            {exercise.instruction && <p>{exercise.instruction}</p>}
          </div>
        )}
      </div>
    </section>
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
    ui.getState().setNotice(`${name} cancelled: you left the app.`);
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

  async function finish() {
    const before = save.getState().save;
    const outcome = runOutcome(before, id, day, today);
    if (outcome === 'counts') await save.getState().validateExercise(id);
    const chests = (save.getState().save.days[today]?.chests ?? 0) - (before.days[today]?.chests ?? 0);
    ui.getState().setRewards(outcome === 'counts' ? { day: today, id, first: !before.days[today], chests } : null);
    ui.getState().setOverlay({ screen: 'done', id, outcome });
  }
  const next = () => (at + 1 < steps.length ? setAt(at + 1) : void finish());

  return (
    <>
      <PhaseView key={at} exercise={exercise} steps={steps} at={at} onDone={next} onFrozen={cancel} onGiveUp={() => setConfirming(true)} />
      {confirming && (
        <div className={sheet.backdrop}>
          <div className={`${sheet.sheet} ${sheet.confirm}`} role="dialog" aria-modal="true" aria-labelledby="give-up-title">
            <h2 id="give-up-title" className={s.confirmTitle}>Give up {exercise.name}?</h2>
            <div className={sheet.buttons}>
              <button className={`${c.btn} ${c.btnWhite}`} onClick={() => setConfirming(false)}>Keep going</button>
              <button className={c.btn} onClick={() => ui.getState().setOverlay(null)}>Yes, give up</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
