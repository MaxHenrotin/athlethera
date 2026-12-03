import { useEffect, useState } from 'react';
import { phases, runOutcome, type Phase } from '../../game/run';
import type { Exercise } from '../../game/state';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import sealEncourage from '../../assets/mascot/seal-encourage.svg';
import sealRest from '../../assets/mascot/seal-rest.svg';
import c from '../components/chunky.module.css';
import { ComingSoon } from '../components/ComingSoon';
import { Icon } from '../components/Icon';
import { Seal } from '../components/Seal';
import sheet from '../components/Sheet.module.css';
import { formatSeconds } from '../format';
import { FINAL_SECONDS, useCountdown } from '../useCountdown';
import { illustrationUrl } from '../illustrations';
import s from './RunScreen.module.css';

/** The waves on the sea of a rest: left and top (in % of the screen), and how far into its swell each one starts. */
const WAVES = [[12, 18, 0], [78, 12, 1.4], [86, 44, 2.6], [8, 52, 3.4], [70, 70, .8], [10, 64, 2]];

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
        <circle className={s.track} cx="50" cy="50" r="43" />
        <circle className={s.arc} cx="50" cy="50" r="43" pathLength="1" style={{ '--d': `${seconds}s` } as React.CSSProperties} />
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
        <span key={i} className={`${s.dot} ${i <= done ? s.dotOn : ''}`} />
      ))}
    </div>
  );
}

/**
 * One step of the run. Remounted for each (React `key`), so that its timer and its animations start over. A set
 * counted in reps has no countdown: it ends when the player taps Done. The simple list theme (`plain`) leaves the seal out.
 */
function PhaseView({ exercise, steps, at, plain, onNext, onGiveUp, onAsk, onPain }: {
  exercise: Exercise; steps: Phase[]; at: number; plain: boolean;
  onNext: () => void; onGiveUp: () => void; onAsk: () => void; onPain: () => void;
}) {
  const phase = steps[at];
  const timed = exercise.reps === undefined;
  const counted = phase.kind === 'set' && !timed;
  const left = useCountdown(phase.seconds, counted, onNext);
  const total = sum(steps);
  const before = sum(steps.slice(0, at));
  const rest = phase.kind === 'rest';
  // A timed exercise fills the bar over its whole time; one counted in reps, set by set.
  const [from, to] = timed ? [before / total, (before + phase.seconds) / total] : [(phase.set - 1) / exercise.sets, (phase.set - 1) / exercise.sets];
  const bar = { '--from': from, '--to': to, '--d': `${phase.seconds}s` };

  const art = illustrationUrl(exercise.illustration);
  return (
    <section className={`${s.screen} ${rest ? s.rest : ''}`}>
      {rest && (
        <div className={s.sea} aria-hidden="true">
          {WAVES.map(([x, y, delay], i) => (
            <svg key={i} className={s.wave} viewBox="0 0 44 12" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `-${delay}s` }}>
              <path d="M3 8q5-6 10 0t10 0t10 0t9-1" />
            </svg>
          ))}
        </div>
      )}
      <div className={s.top}>
        <button className={`${c.btn} ${c.btnStop} ${c.btnSmall}`} onClick={onGiveUp}><Icon name="stop" className={c.btnIcon} />Stop</button>
        <div className={s.bar} role="progressbar" aria-label="Progress" aria-valuenow={Math.round(from * 100)}>
          <div className={s.fill} style={bar as React.CSSProperties} />
        </div>
        {timed && <span className={s.left} role="timer" aria-label="Time left">{formatSeconds(total - before - phase.seconds + left)}</span>}
      </div>
      <div className={s.body}>
        <div className={s.head}>
          {!rest && art && <img className={s.art} src={art} alt="" />}
          <h2 className={s.title}>{rest ? 'Rest' : exercise.name}</h2>
          {rest && <p className={s.next}>Up next: set {phase.set} of {exercise.sets}</p>}
          {exercise.instruction && <p className={s.instruction}>{exercise.instruction}</p>}
        </div>
        <div className={s.target}>
          <div className={s.dialBox}>
            {counted ? (
              <div className={s.ring} role="img" aria-label={`${exercise.reps} reps`}>
                <div className={`${s.ringInner} ${s.reps}`}>{exercise.reps}<span className={s.repsWord}>reps</span></div>
              </div>
            ) : <Dial seconds={phase.seconds} left={left} />}
            {/* During a rest the seal sleeps on the disc; during a set it leans against it, the AI in its speech bubble (coming soon). */}
            {!plain && rest && <Seal className={s.restSeal} src={sealRest} rest />}
            {!plain && !rest && (
              <div className={s.coach}>
                <Seal className={s.coachSeal} src={sealEncourage} />
                <button className={s.ask} aria-label="Ask the seal" onClick={onAsk}><Icon name="ai" /></button>
              </div>
            )}
          </div>
          <SetDots exercise={exercise} done={phase.set - 1} />
        </div>
        <p className={s.cue}>{cue(phase.kind, left, counted)}</p>
        <div className={s.footer}>
          {counted && <button className={`${c.btn} ${s.done}`} onClick={onNext}>Done</button>}
          <button className={`${c.btn} ${c.btnSmall} ${s.painStop}`} onClick={onPain}>Stop because of pain</button>
          <p className={s.safety}>Unusual pain or symptoms? Stop and see a health professional.</p>
        </div>
      </div>
    </section>
  );
}

/**
 * One run of an exercise: every countdown plays on its own; a set counted in reps ends on Done. Giving up cancels
 * the run; only a run of today's island that reaches the end, or is stopped because of pain, can validate the exercise.
 */
export function RunScreen({ id, day }: { id: string; day: string }) {
  const { save, ui } = useApp();
  const exercise = useSave((x) => x.save.exercises.find((e) => e.id === id));
  const plain = useSave((x) => x.save.theme === 'plain');
  const today = useToday();
  const [steps] = useState(() => (exercise ? phases(exercise) : []));
  const [at, setAt] = useState(0);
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
    const outcome = runOutcome(save.getState().save, id, day, today);
    if (outcome === 'counts') await save.getState().validateExercise(id, pain);
    ui.getState().setOverlay({ screen: 'done', id, outcome, pain });
  }
  const next = () => (at + 1 < steps.length ? setAt(at + 1) : void finish());

  return (
    <>
      <PhaseView key={at} exercise={exercise} steps={steps} at={at} plain={plain} onNext={next}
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
