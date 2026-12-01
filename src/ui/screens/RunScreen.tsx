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

/** What to do right now, in a few words. A set counted in reps has no countdown to end. */
function cue(kind: Phase['kind'], left: number, counted: boolean): string {
  if (kind === 'set') return counted || left > FINAL_SECONDS ? 'Do your reps' : 'Almost there!';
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

/**
 * One step of the run. Remounted for each (React `key`), so that its timer and its animations start over. A set
 * counted in reps has no countdown: it ends when the player taps Done. The simple list theme (`plain`) leaves the seal out.
 */
function PhaseView({ exercise, steps, at, paused, plain, onNext, onPause, onGiveUp, onAsk, onPain }: {
  exercise: Exercise; steps: Phase[]; at: number; paused: boolean; plain: boolean;
  onNext: () => void; onPause: () => void; onGiveUp: () => void; onAsk: () => void; onPain: () => void;
}) {
  const phase = steps[at];
  const timed = exercise.reps === undefined;
  const counted = phase.kind === 'set' && !timed;
  const left = useCountdown(phase.seconds, paused || counted, onNext);
  const total = sum(steps);
  const before = sum(steps.slice(0, at));
  const rest = phase.kind === 'rest';
  // A timed exercise fills the bar over its whole time; one counted in reps, set by set.
  const [from, to] = timed ? [before / total, (before + phase.seconds) / total] : [(phase.set - 1) / exercise.sets, (phase.set - 1) / exercise.sets];
  const bar = { '--from': from, '--to': to, '--d': `${phase.seconds}s` };

  const art = illustrationUrl(exercise.illustration);
  return (
    <section className={`${s.screen} ${rest ? s.rest : ''} ${paused ? s.paused : ''}`}>
      <div className={s.top}>
        <button className={`${c.btn} ${c.btnStop} ${c.btnSmall}`} onClick={onGiveUp}><Icon name="stop" className={c.btnIcon} />Stop</button>
        <div className={s.bar} role="progressbar" aria-label="Progress" aria-valuenow={Math.round(from * 100)}>
          <div className={s.fill} style={bar as React.CSSProperties} />
        </div>
        {timed && <span className={s.left} role="timer" aria-label="Time left">{formatSeconds(total - before - phase.seconds + left)}</span>}
      </div>
      <div className={s.body}>
        <div className={`${c.card} ${s.card}`}>
          {rest ? !plain && <img className={s.seal} src={sealRest} alt="" />
            : art && <img className={s.art} src={art} alt="" />}
          <h2 className={s.title}>{rest ? 'Rest' : exercise.name}</h2>
          {rest && <p className={s.next}>Up next: set {phase.set} of {exercise.sets}</p>}
          {exercise.instruction && <p className={s.instruction}>{exercise.instruction}</p>}
          {!plain && <button className={`${c.btn} ${c.btnQuiet} ${c.btnSmall} ${s.ask}`} onClick={onAsk}><Icon name="ai" className={c.btnIcon} />Ask the seal</button>}
        </div>
        <div className={s.target}>
          {counted ? (
            <div className={s.ring} role="img" aria-label={`${exercise.reps} reps`}>
              <div className={`${s.ringInner} ${s.reps}`}>{exercise.reps}<span className={s.repsWord}>reps</span></div>
            </div>
          ) : <Dial seconds={phase.seconds} left={left} />}
          <SetDots exercise={exercise} done={phase.set - 1} />
        </div>
        <p className={s.cue}>{paused ? 'Paused' : cue(phase.kind, left, counted)}</p>
        <div className={s.footer}>
          <div className={s.controls}>
            <button className={`${c.btn} ${paused ? '' : c.btnQuiet}`} onClick={onPause}>{paused ? 'Resume' : 'Pause'}</button>
            {!rest && (
              <button className={c.btn} disabled={paused || phase.kind === 'ready'} onClick={onNext}>{counted ? 'Done' : 'Finish set'}</button>
            )}
          </div>
          <div className={s.pain}>
            <button className={`${c.btn} ${c.btnSmall} ${s.painStop}`} onClick={onPain}>Stop because of pain</button>
            <p className={s.safety}>Stop if you feel unusual pain or symptoms, and see a health professional.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * One run of an exercise: every countdown plays on its own, and can be paused; a set can end early. Giving up cancels
 * the run; only a run of today's island that reaches the end, or is stopped because of pain, can validate the exercise.
 */
export function RunScreen({ id, day }: { id: string; day: string }) {
  const { save, ui } = useApp();
  const exercise = useSave((x) => x.save.exercises.find((e) => e.id === id));
  const plain = useSave((x) => x.save.theme === 'plain');
  const today = useToday();
  const [steps] = useState(() => (exercise ? phases(exercise) : []));
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    // A run lives only on screen: reloading or closing the page loses it, so the browser asks first.
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    // Keeps the screen on while the run is in sight. The browser lets go of it when the page is hidden: take it again
    // on the way back.
    let lock: Promise<WakeLockSentinel | null> | undefined;
    const keepOn = () => {
      if (document.visibilityState === 'visible') lock = navigator.wakeLock?.request('screen').catch(() => null);
    };
    keepOn();
    document.addEventListener('visibilitychange', keepOn);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      document.removeEventListener('visibilitychange', keepOn);
      window.removeEventListener('beforeunload', onLeave);
      void lock?.then((l) => l?.release());
    };
  }, []);

  if (!exercise) return null;

  /** The end of the run: its last set done, or stopped because of `pain`. */
  async function finish(pain = false) {
    const before = save.getState().save;
    const outcome = runOutcome(before, id, day, today);
    if (outcome === 'counts') await save.getState().validateExercise(id, pain);
    const after = save.getState().save;
    const goal = !before.days[today]?.goal && after.days[today]?.goal ? goalBonus(today) : 0;
    const milestone = after.milestones.find((m) => !before.milestones.includes(m)) ?? 0;
    const fish = after.fish - before.fish - goal - milestoneBonus(milestone);
    // The simple list plays no reward, not even later on the path.
    ui.getState().setRewards(outcome === 'counts' && !plain ? { day: today, id, first: !before.days[today], fish, goal, milestone } : null);
    ui.getState().setOverlay({ screen: 'done', id, outcome, pain });
  }
  const next = () => (at + 1 < steps.length ? setAt(at + 1) : void finish());

  return (
    <>
      <PhaseView key={at} exercise={exercise} steps={steps} at={at} paused={paused} plain={plain} onNext={next} onPause={() => setPaused(!paused)}
        onGiveUp={() => setConfirming(true)} onAsk={() => setAsking(true)} onPain={() => void finish(true)} />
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
