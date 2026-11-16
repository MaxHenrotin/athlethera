import { useState } from 'react';
import ball from '../../assets/brand/floe-ball.svg';
import wordmarkDark from '../../assets/brand/floe-wordmark-reverse.svg';
import wordmark from '../../assets/brand/floe-wordmark.svg';
import physioBadge from '../../assets/brand/physio-badge.svg';
import sealHappy from '../../assets/mascot/seal-happy.svg';
import { addDays } from '../../game/clock';
import { DEMO_CODE, findPlan, type PhysioPlan } from '../../game/start';
import type { Goal } from '../../game/state';
import { useApp, useToday } from '../../state/StoreProvider';
import c from '../components/chunky.module.css';
import { ComingSoon } from '../components/ComingSoon';
import { Icon } from '../components/Icon';
import { PrivacyNote } from '../components/Privacy';
import { dayLabel } from '../format';
import { illustrationUrl } from '../illustrations';
import s from './OnboardingScreen.module.css';

const GOALS: { goal: Goal; label: string; art: string | null }[] = [
  { goal: 'rehab', label: 'Recover from an injury', art: illustrationUrl('heel-slide') },
  { goal: 'strength', label: 'Get stronger', art: illustrationUrl('squat') },
  { goal: 'mobility', label: 'Gain flexibility', art: illustrationUrl('hamstring-stretch') },
  { goal: 'habit', label: 'Build a daily habit', art: ball },
];

type Step = { at: 'welcome' } | { at: 'solo' } | { at: 'code' } | { at: 'ready'; code: string; plan: PhysioPlan };

const Back = ({ onClick }: { onClick: () => void }) => (
  <button className={`${c.btn} ${c.btnQuiet} ${c.btnSmall} ${s.back}`} onClick={onClick}>Back</button>
);

/**
 * The first screen: a patient whose physio set their plan enters the practice's code and gets that plan; a player on
 * their own picks a goal and creates their exercises.
 */
export function OnboardingScreen() {
  const { save } = useApp();
  const today = useToday();
  const [step, setStep] = useState<Step>({ at: 'welcome' });
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [signIn, setSignIn] = useState(false);

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const plan = findPlan(code);
    if (plan) setStep({ at: 'ready', code, plan });
    else setError(true);
  }

  return (
    <section className={s.screen}>
      <div className={s.column}>
        {step.at === 'welcome' && (
          <>
            <img className={s.seal} src={sealHappy} alt="" />
            <picture>
              <source srcSet={wordmarkDark} media="(prefers-color-scheme: dark)" />
              <img className={s.wordmark} src={wordmark} alt="Floe" />
            </picture>
            <h1 className={s.title}>How will you use Floe?</h1>
            <button className={s.choice} onClick={() => setStep({ at: 'code' })}>
              <img className={`${s.choiceArt} ${s.choiceBadge}`} src={physioBadge} alt="" />
              <span className={s.choiceText}>
                <strong>My physio set my exercises</strong>
                <span>Enter the code from your practice.</span>
              </span>
            </button>
            <button className={s.choice} onClick={() => setStep({ at: 'solo' })}>
              <span className={`${s.choiceArt} ${s.choiceIcon}`}><Icon name="exercise" /></span>
              <span className={s.choiceText}>
                <strong>I'm training on my own</strong>
                <span>Rehab, strength, flexibility: you set your exercises.</span>
              </span>
            </button>
            <PrivacyNote />
          </>
        )}
        {step.at === 'solo' && (
          <>
            <Back onClick={() => setStep({ at: 'welcome' })} />
            <h1 className={s.title}>What do you want to work on?</h1>
            {GOALS.map(({ goal, label, art }) => (
              <button key={goal} className={s.choice} onClick={() => void save.getState().startSolo(goal)}>
                {art && <img className={s.choiceArt} src={art} alt="" />}
                <span className={s.choiceText}><strong>{label}</strong></span>
              </button>
            ))}
          </>
        )}
        {step.at === 'code' && (
          <form className={s.form} onSubmit={submit}>
            <Back onClick={() => setStep({ at: 'welcome' })} />
            <img className={s.badge} src={physioBadge} alt="" />
            <h1 className={s.title}>Your physio's code</h1>
            <p className={s.text}>Your practice gives it to you with your plan.</p>
            <label className={s.field}>
              Code
              <input value={code} autoCapitalize="characters" autoComplete="off" spellCheck={false}
                onChange={(ev) => { setCode(ev.target.value); setError(false); }} />
            </label>
            {error && <p className={s.error} role="alert">No plan matches this code. Check it with your physio.</p>}
            <button className={c.btn} type="submit" disabled={!code.trim()}>Continue</button>
            <p className={s.hint}>
              Trying Floe? <button type="button" className={s.link} onClick={() => { setCode(DEMO_CODE); setError(false); }}>Use the demo code</button>
            </p>
            <button type="button" className={`${c.btn} ${c.btnQuiet}`} onClick={() => setSignIn(true)}>Sign in to my practice account</button>
          </form>
        )}
        {step.at === 'ready' && (
          <>
            <Back onClick={() => setStep({ at: 'code' })} />
            <img className={s.badge} src={physioBadge} alt="" />
            <h1 className={s.title}>Your plan is ready</h1>
            <p className={s.text}>Set by {step.plan.physio.name}, {step.plan.physio.practice}</p>
            <ol className={s.stages} aria-label="Stages">
              {step.plan.stages.map((st, i) => (
                <li key={st.name}>
                  <span className={s.stageNumber}>{i + 1}</span>
                  <span className={s.choiceText}>
                    <strong>{st.name}</strong>
                    <span>{i === 0 ? 'Starts today' : `From ${dayLabel(addDays(today, st.startsAfter))}`} · {st.exercises.length} exercises</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className={s.free}>Free for you: your practice covers Floe.</p>
            <button className={c.btn} onClick={() => void save.getState().startPlan(step.code)}>Start my plan</button>
          </>
        )}
      </div>
      {signIn && (
        <ComingSoon title="Practice accounts" onClose={() => setSignIn(false)}
          text="Soon you'll sign in with the account your practice opens for you, and your plan will follow every change your physio makes." />
      )}
    </section>
  );
}
