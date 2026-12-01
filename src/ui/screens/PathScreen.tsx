import { useEffect, useRef, useState } from 'react';
import ball from '../../assets/brand/floe-ball.svg';
import fish from '../../assets/brand/fish.svg';
import iceBlock from '../../assets/brand/ice-block.svg';
import wordmarkDark from '../../assets/brand/floe-wordmark-reverse.svg';
import wordmark from '../../assets/brand/floe-wordmark.svg';
import sealIdle from '../../assets/mascot/seal-idle-animated.svg';
import { rewardFish } from '../../game/chest';
import { pathDays, type ExerciseStatus, type PathDay } from '../../game/path';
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
import { FishCount } from '../components/FishCount';
import { Shop } from '../components/Shop';
import { StreakPill } from '../components/StreakPill';
import { ThemePicker } from '../components/ThemePicker';
import { TodayProgress } from '../components/TodayProgress';
import { dayLabel } from '../format';
import { island, islandLayout, PATH_WIDTH, roundPath, skyClouds, SQUASH, VOXEL, type Cell, type IslandMode, type IslandPlace, type World } from '../island';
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
const FROZEN: Colors = { top: ['#f1f8fe', '#e3f0fa'], side: '#bfe0f7', base: '#9cc8ea', under: ['#8dbbe0', '#7eafd7'] };
const CLOUD: Colors = { top: ['#ffffff', '#f7fafd'], side: '#e1e9f1', base: '#cfdae6', under: ['#c3cfdc', '#b8c5d3'] };

/**
 * The islands' colours, by world. A floe: its top and a light patch on it, its side, thicker and deeper blue toward
 * the water, and its shadow in the water; bright ice blue once an exercise is done (where white snow piles up), pale
 * today before that, a calm grey-blue on a missed day. A floating island: its top, then its side and the
 * rock below, showing at its lower edge, then the narrower rows of rock under it; green once an exercise is done, sand
 * today before that, a calm sage on a missed day. Neither is ever dead. Both are pale icy white when an ice block covered the day, and
 * cloud white for the days to come.
 */
const PALETTE: Record<World, Record<IslandMode, Colors>> = {
  floes: {
    alive: { top: ['#bfe0f7', '#b4daf4'], side: '#8ec3ea', base: '#6ba2d0', under: ['#5a92c3', '#4c84b6'] },
    neutral: { top: ['#e4f0f9', '#dcebf6'], side: '#a9d3f0', base: '#7fb3dd', under: ['#6ba2d0', '#5a92c3'] },
    quiet: { top: ['#dce5ee', '#d5dfe9'], side: '#b9c8d7', base: '#9eb1c4', under: ['#91a5b9', '#8599ae'] },
    frozen: FROZEN,
    cloud: CLOUD,
  },
  islands: {
    alive: { top: ['#7ed957', '#77d351'], side: '#8b5a2b', base: '#5d6470', under: ['#535a66', '#4a505b'] },
    neutral: { top: ['#dcd59b', '#d7d095'], side: '#a88b62', base: '#8a8f99', under: ['#7d828c', '#71767f'] },
    quiet: { top: ['#c3cdb6', '#bcc7ae'], side: '#a8977c', base: '#8a8f99', under: ['#7d828c', '#71767f'] },
    frozen: FROZEN,
    cloud: CLOUD,
  },
};

/** One layer of voxels as box shadows of a zero-size element: each shadow, spread to a voxel, is one cell. */
const layer = (cells: Cell[], dy: number, color: (alt: boolean) => string) =>
  cells.map((c) => `${c.x + VOXEL / 2}px ${c.y + VOXEL / 2 + dy}px 0 ${VOXEL / 2}px ${color(c.alt)}`).join(',');

/** A floating island, drawn around its centre: the narrower rows of rock under it, then its rock, side and top. */
function Voxels({ cells, underside, colors, className = '' }: { cells: Cell[]; underside: Cell[][]; colors: Colors; className?: string }) {
  return (
    <span className={`${s.floeAt} ${className}`}>
      {underside.map((row, k) => <span key={k} className={s.voxels} style={{ boxShadow: layer(row, 24 + 8 * k, () => colors.under[k]) }} />).reverse()}
      <span className={s.voxels} style={{ boxShadow: layer(cells, 16, () => colors.base) }} />
      <span className={s.voxels} style={{ boxShadow: layer(cells, 8, () => colors.side) }} />
      <span className={s.voxels} style={{ boxShadow: layer(cells, 0, (alt) => colors.top[alt ? 1 : 0]) }} />
    </span>
  );
}

/** The floe itself, drawn around its centre: shadow in the water, side, top and a light patch. */
function Floe({ d, r, colors, className = '' }: { d: string; r: number; colors: Colors; className?: string }) {
  return (
    <svg className={`${s.floe} ${className}`} aria-hidden="true">
      <ellipse cx="0" cy="26" rx={Math.round(r * 1.06)} ry={Math.round(r * SQUASH * 0.98)} fill={colors.under[0]} opacity=".22" />
      <path d={d} transform="translate(0 18)" fill={colors.base} />
      <path d={d} transform="translate(0 9)" fill={colors.side} />
      <path d={d} fill={colors.top[0]} />
      <path d={d} transform={`translate(${Math.round(-r * 0.12)} ${Math.round(-r * 0.12)}) scale(.62)`} fill={colors.top[1]} />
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

/**
 * A day's island. `done` is what shows on it: today, the exercises whose rewards still wait in the chest are left out,
 * so the island stays pale until the chest is opened. `growth` is what the chest just gave there, with the exercise
 * that was the day's first, whose cube the ball flies from.
 */
function DayIsland({ day, world, done, place, exercises, growth, fromRef, onOpen, onAdd }: {
  day: PathDay; world: World; done: string[]; place: IslandPlace; exercises: Exercise[]; growth: { ids: string[]; first: string | null } | null;
  fromRef: React.Ref<HTMLButtonElement>; onOpen: (open: Open) => void; onAdd: (() => void) | null;
}) {
  const label = day.isToday ? 'Today' : dayLabel(day.day);
  const mode = day.status === 'done' && done.length === 0 ? 'neutral' : MODE[day.status];
  const isle = island(day.day, world, day.exercises.length, mode, done);
  const { cubes, seal, growths, sparkles } = isle;
  const colors = PALETTE[world];
  const sparkle = world === 'floes' ? 'sparkle' : 'flower';
  const { cx, cy, r } = place;
  const at = (p: { x: number; y: number }) => ({ left: cx + p.x, top: cy + p.y });
  const things = [
    ...growths.map(({ id, kind, ...p }, k) => ({ ...p, key: `g${k}`, cls: s[kind], sprout: !!growth?.ids.includes(id) })),
    ...sparkles.map(({ id, color, ...p }, k) => ({ ...p, key: `s${k}`, cls: `${s[sparkle]} ${s[`${sparkle}${color}`]}`, sprout: !!growth?.ids.includes(id) })),
  ].sort((a, b) => a.y - b.y);
  return (
    <div className={`${s.day} ${day.status === 'locked' ? s.later : ''}`} style={{ top: place.top, height: place.height }} role="group" aria-label={`${label}: ${DAY_STATUS[day.status]}`}>
      {/* The day's first exercise turns the island from pale to bright ice blue, or from sand to green. */}
      {isle.world === 'floes' ? (
        <span className={s.floeAt} style={{ left: cx, top: cy }}>
          <Floe d={roundPath(isle.outline)} r={r} colors={colors[mode]} />
          {growth?.first && <Floe d={roundPath(isle.outline)} r={r} colors={colors.neutral} className={s.greening} />}
        </span>
      ) : (
        <span className={s.floeAt} style={{ left: cx, top: cy }}>
          <Voxels cells={isle.cells} underside={isle.underside} colors={colors[mode]} />
          {growth?.first && <Voxels cells={isle.cells} underside={[]} colors={colors.neutral} className={s.greening} />}
        </span>
      )}
      {/* The seal waits on today's floe, and jumps for joy when the day's first exercise is done. */}
      {day.isToday && seal && (
        <img className={`${s.seal} ${growth?.first ? s.sealJump : ''}`} src={sealIdle} alt="" style={at(seal)} />
      )}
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
function Rules({ milestones, world }: { milestones: number[]; world: World }) {
  const installed = window.matchMedia('(display-mode: standalone)').matches;
  return (
    <div className={s.rules} role="dialog" aria-labelledby="rules-title">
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
        {world === 'floes'
          ? <li><span className={`${s.ruleIcon} ${s.ruleTile}`}>❄️</span>Each exercise done piles up snow on today's island.</li>
          : <li><span className={`${s.ruleIcon} ${s.ruleTile}`}>🌱</span>Each exercise done grows plants on today's island.</li>}
        <li><img className={s.ruleIcon} src={fish} alt="" />It fills the chest at the top right with 10 fish, 3 times a day, and more once all of today's are done. Tap it to collect.</li>
        <li><img className={s.ruleIcon} src={ball} alt="" />One exercise a day keeps your streak going. Badges at 3, 7, 14, 30, 50 and 100 days.</li>
        <li><img className={s.ruleIcon} src={iceBlock} alt="" />An ice block from the shop covers a missed day, so the streak holds.</li>
        <li><span className={`${s.ruleIcon} ${s.rulePlay}`}><Play /></span>Do each exercise to the end. You can pause it.</li>
        <li><span className={`${s.ruleIcon} ${s.ruleTile}`}><Icon name="calendar" /></span>Today's exercises are locked in, except "new" ones. Removing one takes effect tomorrow.</li>
        {!installed && (
          <li><span className={`${s.ruleIcon} ${s.ruleTile}`}><Icon name="install" /></span>
            Add Floe to your home screen: Share › Add to Home Screen on iPhone, menu › Install app on Android.</li>
        )}
      </ul>
    </div>
  );
}

export function PathScreen({ world }: { world: World }) {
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
        <span className={s.themeSwitch}><ThemePicker /></span>
      </header>
      {flight && flying && (
        <img className={s.flying} src={ball} alt="" onAnimationEnd={() => setLanded(true)}
          style={{ left: flight.x, top: flight.y, '--dx': `${flight.dx}px`, '--dy': `${flight.dy}px` } as React.CSSProperties} />
      )}
      {open === 'rules' && <Rules milestones={state.milestones} world={world} />}
      {shop && <Shop onClose={() => setShop(false)} />}
      {chest && waiting.length > 0 && <ChestSheet rewards={waiting} world={world} onCollect={collect} />}
      {stageOpen && (
        <ComingSoon ai={!stageOpen.note} onClose={() => setStageOpen(null)}
          title={stageOpen.name ? `Stage ${stageOpen.index}: ${stageOpen.name}` : `Stage ${stageOpen.index}`}
          text={stageOpen.note ?? `A new stage starts each time your plan changes. Soon the AI will read your exercises and tell you what each stage works on, and why.`} />
      )}
      <div className={s.scroll} aria-label="Your path" onClick={() => setOpen(null)}>
        <div className={s.column} style={{ height: last.top + last.height + TAIL }}>
          {skyClouds(world, days.map((d) => d.day), places).map((c, i) => c.world === 'floes'
            ? <span key={i} className={s.cloud} style={{ left: c.x, top: c.y, scale: String(c.size) }} aria-hidden="true" />
            : <span key={i} className={`${s.voxels} ${s.voxelCloud}`} aria-hidden="true"
              style={{ left: c.x, top: c.y, boxShadow: layer(c.cells, 0, (alt) => (alt ? '#e3ebf3' : '#fff')) }} />)}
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
            <DayIsland key={day.day} day={day} world={world} place={places[i]} exercises={state.exercises}
              done={(state.days[day.day]?.done ?? []).filter((id) => !waiting.some((r) => r.day === day.day && r.id === id))}
              growth={grown(day.day)} fromRef={fromRef} onOpen={setOpen}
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
