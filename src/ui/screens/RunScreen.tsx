import { useEffect, useState } from 'react';
import { goalBonus } from '../../game/fish';
import { milestoneBonus } from '../../game/milestones';
import { phases, runOutcome, type Phase } from '../../game/run';
import type { Exercise } from '../../game/state';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import sealRest from '../../assets/mascot/seal-rest.svg';
import c from '../components/chunky.module.css';
import { ComingSoon } from '../components/ComingSoon';
import { Icon } from '../components/Icon';
import sheet from '../components/Sheet.module.css';
import { formatSeconds } from '../format';
import { FINAL_SECONDS, useCountdown } from '../useCountdown';
import { illustrationUrl } from '../illustrations';
import s from './RunScreen.module.css';

const sum = (list: Phase[]) => list.reduce((total, p) => total + p.seconds, 0);

/** What to do right now, in a few words. */
function cue(kind: Phase['kind'], left: number): string {
  if (kind === 'set') return left > FINAL_SECONDS ? 'Do your reps, stay in the app' : 'Almost there!';
  return kind === 'rest' && left > FINAL_SECONDS ? 'Breathe and shake it out' : 'Get in position';
}

/** The countdown ring: it drains smoothly, and its last seconds show as one big number each. */
function Dial({ seconds, left }: { seconds: number; left: number }) {
  const final = left <= FINAL_SECONDS;
  return (
    <div className={`${s.ring} ${final ? s.final : ''}`}>
      <svg className={s.dial} viewBox="0 0 100 100" aria-hidden="true">
        <circle className={s.arc} cx="50" cy="50" r="41.5" pathLength="1" style={{ '--d': `${seconds}s` } as React.CSSProperties} />
      </svg>
      <div className={s.ringInner}>
        {final ? <span key={left} className={s.count}>{left}</span> : formatSeconds(left)}
      </div>
    </div>
  );
}

function SetDots({ exercise, done }: { exercise: Exercise; done: number }) {
  return (
    <div className={s.dots} role="img" aria-label={`Set ${done + 1} of ${exercise.sets}`}>
      {Array.from({ length: exercise.sets }, (_, i) => (
        <span key={i} className={`${s.dot} ${i < done ? s.dotDone : i === done ? s.dotNow : ''}`} />
      ))}
    </div>
  );
}

/** One countdown of the run. Remounted for each (React `key`), so that its timer and its animations start over. */
function PhaseView({ exercise, steps, at, onDone, onFrozen, onGiveUp, onAsk }: {
  exercise: Exercise; steps: Phase[]; at: number; onDone: () => void; onFrozen: () => void; onGiveUp: () => void; onAsk: () => void;
}) {
  const phase = steps[at];
  const left = useCountdown(phase.seconds, onDone, onFrozen);
  const total = sum(steps);
  const before = sum(steps.slice(0, at));
  const rest = phase.kind === 'rest';
  const bar = { '--from': before / total, '--to': (before + phase.seconds) / total, '--d': `${phase.seconds}s` };

  const art = illustrationUrl(exercise.illustration);
  return (
    <section className={`${s.screen} ${rest ? s.rest : ''}`}>
      <div className={s.top}>
        <button className={`${c.btn} ${c.btnStop} ${c.btnSmall}`} onClick={onGiveUp}><Icon name="stop" className={c.btnIcon} />Stop</button>
        <div className={s.bar} role="progressbar" aria-label="Progress" aria-valuenow={Math.round((before / total) * 100)}>
          <div className={s.fill} style={bar as React.CSSProperties} />
        </div>
        <span className={s.left} role="timer" aria-label="Time left">{formatSeconds(total - before - phase.seconds + left)}</span>
      </div>
      <div className={s.body}>
        <div className={`${c.card} ${s.card}`}>
          {rest ? <img className={s.seal} src={sealRest} alt="" />
            : art && <img className={s.art} src={art} alt="" />}
          <h2 className={s.title}>{rest ? 'Rest' : exercise.name}</h2>
          {rest && <p className={s.next}>Up next: set {phase.set} of {exercise.sets}</p>}
          {exercise.instruction && <p className={s.instruction}>{exercise.instruction}</p>}
          <button className={`${c.btn} ${c.btnQuiet} ${c.btnSmall} ${s.ask}`} onClick={onAsk}><Icon name="ai" className={c.btnIcon} />Ask the seal</button>
        </div>
        <div className={s.target}>
          <Dial seconds={phase.seconds} left={left} />
          <SetDots exercise={exercise} done={phase.set - 1} />
        </div>
        <p className={s.cue}>{cue(phase.kind, left)}</p>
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
  const [asking, setAsking] = useState(false);
  const name = exercise?.name;

  /** Leaving the app in any way cancels the run, like giving up. */
  function cancel() {
    ui.getState().setNotice(`${name} stopped when you left the app. Start again anytime.`);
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
    const after = save.getState().save;
    const goal = !before.days[today]?.goal && after.days[today]?.goal ? goalBonus(today) : 0;
    const milestone = after.milestones.find((m) => !before.milestones.includes(m)) ?? 0;
    const fish = after.fish - before.fish - goal - milestoneBonus(milestone);
    ui.getState().setRewards(outcome === 'counts' ? { day: today, id, first: !before.days[today], fish, goal, milestone } : null);
    ui.getState().setOverlay({ screen: 'done', id, outcome });
  }
  const next = () => (at + 1 < steps.length ? setAt(at + 1) : void finish());

  return (
    <>
      <PhaseView key={at} exercise={exercise} steps={steps} at={at} onDone={next} onFrozen={cancel} onGiveUp={() => setConfirming(true)} onAsk={() => setAsking(true)} />
      {asking && (
        <ComingSoon ai title="Ask the seal" onClose={() => setAsking(false)}
          text="Ask how to do this exercise, by voice or in writing, and the seal answers in a few words. It keeps to the basics and sends you back to your physio for the rest." />
      )}
      {confirming && (
        <div className={sheet.backdrop}>
          <div className={`${sheet.sheet} ${sheet.confirm}`} role="dialog" aria-modal="true" aria-labelledby="give-up-title">
            <h2 id="give-up-title" className={s.confirmTitle}>Stop {exercise.name}?</h2>
            <div className={sheet.buttons}>
              <button className={c.btn} onClick={() => setConfirming(false)}>Keep going</button>
              <button className={`${c.btn} ${c.btnStop}`} onClick={() => ui.getState().setOverlay(null)}>Yes, stop</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
