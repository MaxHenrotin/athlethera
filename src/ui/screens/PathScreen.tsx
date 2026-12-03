import { useEffect, useId, useMemo, useRef, useState } from 'react';
import ball from '../../assets/brand/streak-ball.svg';
import fish from '../../assets/brand/fish.svg';
import iceBlock from '../../assets/brand/ice-block.svg';
import wordmarkDark from '../../assets/brand/floe-wordmark-reverse.svg';
import wordmark from '../../assets/brand/floe-wordmark.svg';
import sealHappy from '../../assets/mascot/seal-happy.svg';
import { rewardFish } from '../../game/chest';
import { firstOpenToday } from '../../game/opens';
import { pathDays, type ExerciseStatus, type PathDay } from '../../game/path';
import { sealMood, sealUnlocks, type SealMood } from '../../game/seal';
import { stages, type Stage } from '../../game/stages';
import type { Exercise } from '../../game/state';
import { currentStreak } from '../../game/streak';
import { useApp, useSave, useToday, useUi } from '../../state/StoreProvider';
import { ExerciseChips, ExerciseTime } from '../components/ExerciseInfo';
import { Icon } from '../components/Icon';
import { MILESTONES } from '../../game/milestones';
import { Badge } from '../components/Badge';
import { ChestSheet } from '../components/ChestSheet';
import { ComingSoon } from '../components/ComingSoon';
import { LiveSeal } from '../components/LiveSeal';
import { FishCount } from '../components/FishCount';
import { Shop } from '../components/Shop';
import { StreakPill } from '../components/StreakPill';
import { ThemePicker } from '../components/ThemePicker';
import { TodayProgress } from '../components/TodayProgress';
import { dayLabel } from '../format';
import { island, islandLayout, PATH_WIDTH, roundPath, seaWaves, SQUASH, WAVE_LOOP, type Drift, type IslandMode, type IslandPlace } from '../island';
import { unlockSound } from '../sound';
import s from './PathScreen.module.css';

/** Room under the last island, where the trail fades out: the path goes on, but no further than three weeks ahead. */
const TAIL = 200;
/** Half the bubble's width, plus a margin from the edge of the path. */
const BUBBLE_HALF = 158;
/** How long the path plays what the chest gave: the snow takes 5 s to pile up. */
const REWARDS_MS = 5500;

const STATUS: Record<ExerciseStatus, string> = { done: 'done', pain: 'stopped because of pain', missed: 'missed', todo: 'to do', locked: 'locked' };
const DAY_STATUS: Record<PathDay['status'], string> = { done: 'done', missed: 'missed', frozen: 'frozen', today: 'to do', locked: 'locked' };
const STAGE_STATUS: Record<Stage['status'], string> = { past: 'done', now: 'under way', next: 'to come' };
const MODE: Record<PathDay['status'], IslandMode> = { done: 'alive', missed: 'quiet', frozen: 'frozen', today: 'neutral', locked: 'cloud' };

type Colors = { top: [string, string]; side: string; base: string; under: [string, string] };
const FROZEN: Colors = { top: ['#cdeef6', '#bde7f2'], side: '#93d3e6', base: '#6fb8d2', under: ['#5fa9c6', '#519bba'] };
const CLOUD: Colors = { top: ['#ffffff', '#f7fafd'], side: '#e1e9f1', base: '#cfdae6', under: ['#c3cfdc', '#b8c5d3'] };

/**
 * The floes' colours: its top and a light patch on it, its side, thicker and deeper blue toward the water, and its
 * shadow in the water; bright ice blue once an exercise is done (where white snow piles up), pale today before that,
 * a calm grey-blue on a missed day (never dead), glassy cyan ice when an ice block covered the day, and cloud white
 * for the days to come.
 */
const PALETTE: Record<IslandMode, Colors> = {
  alive: { top: ['#bfe0f7', '#b4daf4'], side: '#8ec3ea', base: '#6ba2d0', under: ['#5a92c3', '#4c84b6'] },
  neutral: { top: ['#e4f0f9', '#dcebf6'], side: '#a9d3f0', base: '#7fb3dd', under: ['#6ba2d0', '#5a92c3'] },
  quiet: { top: ['#dce5ee', '#d5dfe9'], side: '#b9c8d7', base: '#9eb1c4', under: ['#91a5b9', '#8599ae'] },
  frozen: FROZEN,
  cloud: CLOUD,
};

/**
 * The floe itself, drawn around its centre: the ice under the surface, then its side, its top with a light patch, and
 * a bright rim along its edge.
 */
function Floe({ d, r, colors, className = '' }: { d: string; r: number; colors: Colors; className?: string }) {
  return (
    <svg className={`${s.floe} ${className}`} aria-hidden="true">
      <ellipse cx="0" cy="26" rx={Math.round(r * 1.06)} ry={Math.round(r * SQUASH * 0.98)} fill={colors.under[0]} opacity=".22" />
      <path d={d} transform="translate(0 18)" fill={colors.base} />
      <path d={d} transform="translate(0 9)" fill={colors.side} />
      <path d={d} fill={colors.top[0]} stroke="#fff" strokeOpacity=".6" strokeWidth="2" />
      <path d={d} transform={`translate(${Math.round(-r * 0.12)} ${Math.round(-r * 0.12)}) scale(.62)`} fill={colors.top[1]} />
    </svg>
  );
}

/**
 * The snow on a floe of outline `d`: round drifts over a bluish underside that shows their thickness, kept inside the
 * floe. A `full` floe is white to its edge, the drifts adding relief on top. When the chest was just opened, the drifts from `fresh` on are new, and land
 * one after the other.
 */
function Snow({ d, drifts, full, fresh }: { d: string; drifts: Drift[]; full: boolean; fresh: number | null }) {
  const clip = useId();
  const layer = (dy: number) => drifts.map((d, k) => (
    <ellipse key={k} cx={d.x} cy={d.y + dy} rx={d.r} ry={Math.round(d.r * 0.82 * 10) / 10}
      className={fresh !== null && k >= fresh ? s.drift : undefined} style={{ '--k': k - (fresh ?? 0) } as React.CSSProperties} />
  ));
  return (
    <svg className={s.floe} aria-hidden="true">
      <clipPath id={clip}><path d={d} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        {full && <path d={d} fill="#fff" className={fresh !== null ? s.drift : undefined} style={{ '--k': drifts.length - (fresh ?? 0) } as React.CSSProperties} />}
        <g fill="#c3dbef">{layer(5)}</g>
        <g fill="#fff">{layer(0)}</g>
      </g>
    </svg>
  );
}

const Play = () => <Icon name="play" />;
const Check = () => <Icon name="check" />;
/** A missed exercise: a cross in the cube's muted colour, never red. */
const Cross = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
const ICONS = { todo: Play, done: Check, pain: Check, missed: Cross, locked: () => null };

/** The trail through every island, and one step further, where it fades out. */
function trail(places: IslandPlace[]): string {
  const at = places.map((p) => ({ x: p.cx, y: p.top + p.cy }));
  const last = places[places.length - 1];
  at.push({ x: last.cx, y: last.top + last.height + TAIL });
  let d = `M${at[0].x} ${at[0].y}`;
  for (let i = 1; i < at.length; i++) {
    const mid = (at[i - 1].y + at[i].y) / 2;
    d += ` C${at[i - 1].x} ${mid} ${at[i].x} ${mid} ${at[i].x} ${at[i].y}`;
  }
  return d;
}

type Open = { id: string; day: string; x: number; y: number };
/** Today's seal: its mood, and what it plays on coming back to the path (the hop in `from` yesterday's floe, the cheer). */
type Live = { mood: SealMood; from: { x: number; y: number } | null; cheer: boolean; onCued: () => void };

/**
 * A day's island. `done` is what shows on it: today, the exercises whose rewards still wait in the chest are left out,
 * so the island stays pale until the chest is opened. `growth` is what the chest just gave there, with the exercise
 * that was the day's first, whose cube the ball flies from. `live` is set on today's island, where the seal lives.
 */
function DayIsland({ day, done, place, exercises, growth, fromRef, live, onOpen, onAdd }: {
  day: PathDay; done: string[]; place: IslandPlace; exercises: Exercise[]; growth: { ids: string[]; first: string | null } | null;
  fromRef: React.Ref<HTMLButtonElement>; live: Live | null; onOpen: (open: Open) => void; onAdd: (() => void) | null;
}) {
  const label = day.isToday ? 'Today' : dayLabel(day.day);
  const mode = day.status === 'done' && done.length === 0 ? 'neutral' : MODE[day.status];
  const { cubes, seal, spires, snow, drifts, snowman, outline } = island(day.day, day.exercises.length, mode, done);
  const fresh = growth ? growth.ids.filter((id) => done.includes(id)) : [];
  /** The drifts that lay there before the chest was opened: the others are new. */
  const before = fresh.length ? island(day.day, day.exercises.length, mode, done.filter((id) => !fresh.includes(id))).drifts.length : null;
  const { cx, cy, r } = place;
  const at = (p: { x: number; y: number }) => ({ left: cx + p.x, top: cy + p.y });
  const things = [
    ...spires.map(({ id, ...p }, k) => ({ ...p, key: `g${k}`, cls: s.spire, sprout: !!growth?.ids.includes(id) })),
    ...(snowman ? [{ ...snowman, key: 'snowman', cls: s.snowman, sprout: fresh.length > 0 }] : []),
  ].sort((a, b) => a.y - b.y);
  return (
    <div className={`${s.day} ${day.status === 'locked' ? s.later : ''}`} style={{ top: place.top, height: place.height }} role="group" aria-label={`${label}: ${DAY_STATUS[day.status]}`}>
      {/* The day's first exercise turns the floe from pale to bright ice blue. */}
      <span className={s.floeAt} style={{ left: cx, top: cy }}>
        <Floe d={roundPath(outline)} r={r} colors={PALETTE[mode]} />
        {growth?.first && <Floe d={roundPath(outline)} r={r} colors={PALETTE.neutral} className={s.greening} />}
        {drifts.length > 0 && <Snow d={roundPath(outline)} drifts={drifts} full={snow === 1} fresh={before} />}
      </span>
      {things.map(({ key, cls, sprout, ...p }) => (
        <span key={key} className={`${cls} ${sprout ? s.sprout : ''}`} style={at(p)} aria-hidden="true" />
      ))}
      <span className={`${s.label} ${day.isToday ? s.todayLabel : ''} ${day.status === 'locked' ? s.lockedLabel : ''}`}
        style={{ left: cx, top: cy - Math.round(r * SQUASH) - 34 }} aria-hidden="true">
        {day.status === 'frozen' && <img className={s.labelIce} src={iceBlock} alt="" />}{label}
      </span>
      {day.exercises.map(({ id, status, fresh }, k) => {
        const name = exercises.find((e) => e.id === id)?.name ?? 'Exercise';
        const text = `${name}, ${day.isToday ? 'today' : dayLabel(day.day)}: ${STATUS[status]}`;
        const Icon = ICONS[status];
        return status === 'locked' ? (
          <span key={id} className={`${s.cube} ${s.cube_locked}`} style={at(cubes[k])} role="img" aria-label={text} />
        ) : (
          <button key={id} ref={growth?.first === id ? fromRef : undefined} className={`${s.cube} ${s[`cube_${status}`]}`}
            style={at(cubes[k])} aria-label={text}
            onClick={(ev) => {
              ev.stopPropagation();
              onOpen({ id, day: day.day, x: cx + cubes[k].x, y: place.top + cy + cubes[k].y });
            }}>
            <Icon />
            {fresh && <span className={s.newBadge} aria-hidden="true">New</span>}
          </button>
        );
      })}
      {live && seal && (
        <LiveSeal home={{ x: cx + seal.x, y: cy + seal.y }} floe={{ cx, cy, outline }} height={place.height} {...live} />
      )}
      {onAdd && (
        <button className={`${s.cube} ${s.cube_todo} ${s.add}`} style={{ left: cx, top: cy + 20 }} aria-label="Add your exercises"
          onClick={(ev) => {
            ev.stopPropagation();
            onAdd();
          }}>
          <Icon name="plus" />
        </button>
      )}
    </div>
  );
}

/** The bubble under the streak: how the app works, and how to install it when it runs in a browser tab. */
function Rules({ milestones }: { milestones: number[] }) {
  const installed = window.matchMedia('(display-mode: standalone)').matches;
  return (
    <div className={s.rules} role="dialog" aria-labelledby="rules-title">
      <div className={s.rulesBody}>
        <h3 id="rules-title" className={s.rulesTitle}>
          How{' '}
          <picture>
            <source srcSet={wordmarkDark} media="(prefers-color-scheme: dark)" />
            <img className={s.wordmark} src={wordmark} alt="Floe" />
          </picture>{' '}
          works
        </h3>
        <ul className={s.badges} aria-label="Badges">
          {MILESTONES.map((m) => {
            const earned = milestones.includes(m);
            return <li key={m} aria-label={`${m} days: ${earned ? 'earned' : 'not yet'}`}><Badge days={m} earned={earned} /></li>;
          })}
        </ul>
        <ul className={s.rulesList}>
          <li><span className={`${s.ruleIcon} ${s.ruleArm}`}><Icon name="exercise" /></span>Add simple exercises to do every day, for your shape or your therapy. Ask your physio which ones.</li>
          <li><span className={`${s.ruleIcon} ${s.ruleTile}`}>❄️</span>Each exercise done piles up snow on today's floe. Do them all for a snowman.</li>
          <li><img className={s.ruleIcon} src={sealHappy} alt="" />The seal sleeps until your first exercise, then learns new tricks as you go.</li>
          <li><img className={s.ruleIcon} src={fish} alt="" />It fills the chest at the top right with 10 fish, 3 times a day, and more once all of today's are done. Tap it to collect.</li>
          <li><img className={s.ruleIcon} src={ball} alt="" />One exercise a day keeps your streak going. Badges at 3, 7, 14, 30, 50 and 100 days.</li>
          <li><span className={`${s.ruleIcon} ${s.ruleTile}`}><Icon name="calendar" /></span>Today's exercises are locked in, except "new" ones. Removing one takes effect tomorrow.</li>
          {!installed && (
            <li><span className={`${s.ruleIcon} ${s.ruleTile}`}><Icon name="install" /></span>
              Add Floe to your home screen: Share › Add to Home Screen on iPhone, menu › Install app on Android.</li>
          )}
        </ul>
        <div className={s.rulesTheme}>
          <span>Theme</span>
          <ThemePicker />
        </div>
      </div>
    </div>
  );
}

export function PathScreen() {
  const { save, ui } = useApp();
  const state = useSave((x) => x.save);
  const rewards = useUi((u) => u.rewards);
  const today = useToday();
  const days = pathDays(state, today);
  const stageList = stages(state, today);
  /** A sign above each stage, once there is more than one, or the physio named it. */
  const signs = stageList.length > 1 || stageList[0]?.name ? stageList : [];
  const places = islandLayout(days.map((d) => d.exercises.length), days.map((d) => signs.some((st) => st.from === d.day)));
  const streak = currentStreak(state.days, today, state.frozen);
  /** Today's rewards still in the chest: the island and the streak wait for it to open. */
  const waiting = state.chest.filter((r) => r.day === today);
  const todayAt = days.findIndex((d) => d.isToday);
  /** The seal's mood follows the exercises whose chest was opened: the tricks it learns are rewards too. */
  const total = days[todayAt]?.exercises.length ?? 0;
  const collected = (state.days[today]?.done ?? []).filter((id) => !waiting.some((r) => r.id === id)).length;
  const mood = useMemo(() => sealMood(collected, total), [collected, total]);
  const unlocks = sealUnlocks(mood, sealMood(state.days[today]?.done.length ?? 0, total));
  /** On coming back to the path: the hop to today's floe on the day's first open, the cheer for a chest just earned. */
  const [cue] = useState(() => ({ hop: !ui.getState().hopped && firstOpenToday(state, today), cheer: ui.getState().cheer }));
  /** The one bubble open: a cube's, or the rules under the streak. */
  const [open, setOpen] = useState<Open | 'rules' | null>(null);
  const [shop, setShop] = useState(false);
  const [chest, setChest] = useState(false);
  const [stageOpen, setStageOpen] = useState<Stage | null>(null);
  const todayRef = useRef<HTMLDivElement>(null);
  /** When the streak goes up, the ball flies from the cube of the exercise to the ball of the streak. */
  const fromRef = useRef<HTMLButtonElement>(null);
  const ballRef = useRef<HTMLImageElement>(null);
  const [flight, setFlight] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  /** Whether the ball reached the streak: until then, the streak keeps its old number. */
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    todayRef.current?.scrollIntoView?.({ block: 'center' });
    // Leaving the path stops what the chest gave, so it never plays twice.
    return () => ui.getState().setRewards(null);
  }, [ui]);

  // What the chest gave plays on today's island, brought into view, then stops.
  useEffect(() => {
    if (!rewards) return;
    todayRef.current?.scrollIntoView?.({ block: 'center' });
    const from = fromRef.current?.getBoundingClientRect();
    const to = ballRef.current?.getBoundingClientRect();
    if (from && to) {
      const x = from.left + from.width / 2;
      const y = from.top + from.height / 2;
      setFlight({ x, y, dx: to.left + to.width / 2 - x, dy: to.top + to.height / 2 - y });
      setLanded(false);
    }
    const id = setTimeout(() => ui.getState().setRewards(null), REWARDS_MS);
    return () => clearTimeout(id);
  }, [rewards, ui]);

  /** Opens the chest: its fish are paid, and the path plays what it gave. */
  function collect() {
    setChest(false);
    ui.getState().setRewards(waiting);
    void save.getState().openChest();
  }

  function toggleRules() {
    setOpen(null);
    if (open === 'rules') return;
    setOpen('rules');
    void save.getState().seeRules();
  }

  const cube = open === 'rules' ? null : open;
  const opened = cube && state.exercises.find((e) => e.id === cube.id);
  const left = cube ? Math.min(Math.max(cube.x, BUBBLE_HALF), PATH_WIDTH - BUBBLE_HALF) : 0;
  const last = places[places.length - 1];
  /** What the chest gave on `day`, and the exercise the ball flies from. */
  const grown = (day: string) => {
    const given = rewards?.filter((r) => r.day === day) ?? [];
    return given.length ? { ids: given.map((r) => r.id), first: given.find((r) => r.first)?.id ?? null } : null;
  };
  const flying = !!rewards?.some((r) => r.first) && !landed;
  /** The streak goes up when the ball lands, after the chest is opened. */
  const shownStreak = waiting.some((r) => r.first) || flying ? Math.max(0, streak - 1) : streak;

  return (
    <section className={s.screen}>
      <header className={s.hud}>
        <StreakPill streak={shownStreak} bump={landed} unseen={!state.rulesSeen}
          open={open === 'rules'} onClick={toggleRules} ballRef={ballRef} />
        <FishCount count={state.fish} bump={!!rewards && rewardFish(rewards) > 0} onClick={() => { setOpen(null); setShop(true); }} />
        <TodayProgress ready={waiting.length > 0} onOpen={() => { setOpen(null); setChest(true); }} />
      </header>
      {flight && flying && (
        <img className={s.flying} src={ball} alt="" onAnimationEnd={() => setLanded(true)}
          style={{ left: flight.x, top: flight.y, '--dx': `${flight.dx}px`, '--dy': `${flight.dy}px` } as React.CSSProperties} />
      )}
      {open === 'rules' && <Rules milestones={state.milestones} />}
      {shop && <Shop onClose={() => setShop(false)} />}
      {chest && waiting.length > 0 && <ChestSheet rewards={waiting} unlocks={unlocks} onCollect={collect} />}
      {stageOpen && (
        <ComingSoon ai={!stageOpen.note} onClose={() => setStageOpen(null)}
          title={stageOpen.name ? `Stage ${stageOpen.index}: ${stageOpen.name}` : `Stage ${stageOpen.index}`}
          text={stageOpen.note ?? `A new stage starts each time your plan changes. Soon the AI will read your exercises and tell you what each stage works on, and why.`} />
      )}
      <div className={s.scroll} aria-label="Your path" onClick={() => setOpen(null)}>
        <div className={s.column} style={{ height: last.top + last.height + TAIL }}>
          {seaWaves(days.map((d) => d.day), places).map((w, i) => (
            <svg key={i} className={s.wave} viewBox="0 0 44 12" aria-hidden="true"
              style={{ left: w.x, top: w.y, scale: String(w.size), animationDelay: `-${w.delay}s`, animationDuration: `${WAVE_LOOP}s` }}>
              <path d="M3 8q5-6 10 0t10 0t10 0t9-1" />
            </svg>
          ))}
          <svg className={s.trail} aria-hidden="true">
            <path d={trail(places)} />
          </svg>
          {days.map((day, i) => (
            <div key={day.day} ref={day.isToday ? todayRef : undefined} className={s.anchor}
              style={{ top: places[i].top + places[i].cy, left: places[i].cx }} />
          ))}
          {signs.map((st) => {
            const place = places[days.findIndex((d) => d.day === st.from)];
            return place && place.stageTop !== null && (
              <button key={st.from} className={`${s.stage} ${s[`stage_${st.status}`]}`} style={{ top: place.stageTop + 12 }}
                onClick={(ev) => { ev.stopPropagation(); setOpen(null); setStageOpen(st); }}
                aria-label={`Stage ${st.index}${st.name ? `: ${st.name}` : ''}, ${STAGE_STATUS[st.status]}`}>
                <span className={s.stageNumber}>{st.index}</span>
                {st.name ?? `Stage ${st.index}`}
                {!st.note && <Icon name="ai" className={s.stageAi} />}
              </button>
            );
          })}
          {days.map((day, i) => (
            <DayIsland key={day.day} day={day} place={places[i]} exercises={state.exercises}
              done={(state.days[day.day]?.done ?? []).filter((id) => !waiting.some((r) => r.day === day.day && r.id === id))}
              growth={grown(day.day)} fromRef={fromRef} onOpen={setOpen}
              live={i === todayAt ? {
                mood, cheer: cue.cheer, onCued: () => ui.getState().sealCued(),
                from: cue.hop && i > 0 ? { x: places[i - 1].cx, y: places[i - 1].top + places[i - 1].cy - places[i].top } : null,
              } : null}
              onAdd={day.isToday && day.status === 'today' && day.exercises.length === 0 ? () => ui.getState().setTab('exercises') : null} />
          ))}
          {opened && cube && (
            <div className={s.bubble} role="dialog" aria-label={opened.name} onClick={(ev) => ev.stopPropagation()}
              style={{ left, top: cube.y - 52, '--arrow': `${cube.x - left}px` } as React.CSSProperties}>
              <ExerciseTime exercise={opened} className={s.bubbleTime} />
              <div className={s.bubbleText}>
                <h3 className={s.bubbleName}>{opened.name}</h3>
                <ExerciseChips exercise={opened} />
              </div>
              <button className={s.play} aria-label={`Start ${opened.name}`} onClick={() => {
                unlockSound();
                ui.getState().setOverlay({ screen: 'run', id: opened.id, day: cube.day });
              }}>
                <Play />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
