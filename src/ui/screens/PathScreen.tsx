import { useEffect, useRef, useState } from 'react';
import ball from '../../assets/brand/floe-ball.svg';
import fish from '../../assets/brand/fish.svg';
import iceBlock from '../../assets/brand/ice-block.svg';
import wordmarkDark from '../../assets/brand/floe-wordmark-reverse.svg';
import wordmark from '../../assets/brand/floe-wordmark.svg';
import { pathDays, type ExerciseStatus, type PathDay } from '../../game/path';
import type { Exercise } from '../../game/state';
import { currentStreak } from '../../game/streak';
import { useApp, useSave, useToday, useUi } from '../../state/StoreProvider';
import { ExerciseChips, ExerciseTime } from '../components/ExerciseInfo';
import { Icon } from '../components/Icon';
import { MILESTONES } from '../../game/milestones';
import { Badge } from '../components/Badge';
import { FishCount } from '../components/FishCount';
import { Shop } from '../components/Shop';
import { StreakPill } from '../components/StreakPill';
import { TodayProgress } from '../components/TodayProgress';
import { dayLabel } from '../format';
import { island, islandLayout, PATH_WIDTH, skyClouds, SQUASH, VOXEL, type Island, type IslandMode, type IslandPlace } from '../island';
import { unlockSound } from '../sound';
import s from './PathScreen.module.css';

/** Room under the last island, where the trail fades out: the path goes on, but no further than three weeks ahead. */
const TAIL = 200;
/** Half the bubble's width, plus a margin from the edge of the path. */
const BUBBLE_HALF = 158;
/** How long the path plays a run's rewards: the snow takes 5 s to pile up. */
const REWARDS_MS = 5500;

const STATUS: Record<ExerciseStatus, string> = { done: 'done', missed: 'missed', todo: 'to do', locked: 'locked' };
const DAY_STATUS: Record<PathDay['status'], string> = { done: 'done', missed: 'missed', frozen: 'frozen', today: 'to do', locked: 'locked' };
const MODE: Record<PathDay['status'], IslandMode> = { done: 'alive', missed: 'quiet', frozen: 'frozen', today: 'neutral', locked: 'cloud' };

/**
 * Each island is a floe: layers of voxels, the top, then the side and the ice below, showing at its lower edge, then
 * the narrower rows of ice under it, deeper and deeper blue. Bright ice blue once an exercise is done (where white
 * snow piles up), pale today before that, a calm grey-blue on a missed day (never dead), clouds for the days to come.
 */
const PALETTE: Record<IslandMode, { top: [string, string]; side: string; base: string; under: [string, string] }> = {
  alive: { top: ['#bfe0f7', '#b4daf4'], side: '#8ec3ea', base: '#6ba2d0', under: ['#5a92c3', '#4c84b6'] },
  neutral: { top: ['#e4f0f9', '#dcebf6'], side: '#a9d3f0', base: '#7fb3dd', under: ['#6ba2d0', '#5a92c3'] },
  quiet: { top: ['#dce5ee', '#d5dfe9'], side: '#b9c8d7', base: '#9eb1c4', under: ['#91a5b9', '#8599ae'] },
  frozen: { top: ['#f1f8fe', '#e3f0fa'], side: '#bfe0f7', base: '#9cc8ea', under: ['#8dbbe0', '#7eafd7'] },
  cloud: { top: ['#ffffff', '#f7fafd'], side: '#e1e9f1', base: '#cfdae6', under: ['#c3cfdc', '#b8c5d3'] },
};

/** One layer as box shadows of a zero-size element: each shadow, spread to a voxel, is one cell. */
const layer = (cells: Island['cells'], dy: number, color: (alt: boolean) => string) =>
  cells.map((c) => `${c.x + VOXEL / 2}px ${c.y + VOXEL / 2 + dy}px 0 ${VOXEL / 2}px ${color(c.alt)}`).join(',');

const Play = () => <Icon name="play" />;
const Check = () => <Icon name="check" />;
/** A missed exercise: a quiet dot, not a cross. */
const Dot = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="3.5" fill="currentColor" />
  </svg>
);
const ICONS = { todo: Play, done: Check, missed: Dot, locked: () => null };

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

function DayIsland({ day, done, place, exercises, growth, fromRef, onOpen, onAdd }: {
  day: PathDay; done: string[]; place: IslandPlace; exercises: Exercise[]; growth: { id: string; first: boolean } | null;
  fromRef: React.Ref<HTMLButtonElement>; onOpen: (open: Open) => void; onAdd: (() => void) | null;
}) {
  const label = day.isToday ? 'Today' : dayLabel(day.day);
  const mode = MODE[day.status];
  const { cells, underside, cubes, growths, sparkles } = island(day.day, day.exercises.length, mode, done);
  const colors = PALETTE[mode];
  const { cx, cy, r } = place;
  const at = (p: { x: number; y: number }) => ({ left: cx + p.x, top: cy + p.y });
  const things = [
    ...growths.map(({ id, kind, ...p }, k) => ({ ...p, key: `g${k}`, cls: s[kind], sprout: growth?.id === id })),
    ...sparkles.map(({ id, color, ...p }, k) => ({ ...p, key: `s${k}`, cls: `${s.sparkle} ${s[`sparkle${color}`]}`, sprout: growth?.id === id })),
  ].sort((a, b) => a.y - b.y);
  return (
    <div className={`${s.day} ${day.status === 'locked' ? s.later : ''}`} style={{ top: place.top, height: place.height }} role="group" aria-label={`${label}: ${DAY_STATUS[day.status]}`}>
      {underside.map((row, k) => (
        <span key={k} className={s.voxels} style={{ left: cx, top: cy, boxShadow: layer(row, 24 + 8 * k, () => colors.under[k]) }} />
      )).reverse()}
      <span className={s.voxels} style={{ left: cx, top: cy, boxShadow: layer(cells, 16, () => colors.base) }} />
      <span className={s.voxels} style={{ left: cx, top: cy, boxShadow: layer(cells, 8, () => colors.side) }} />
      <span className={s.voxels} style={{ left: cx, top: cy, boxShadow: layer(cells, 0, (alt) => colors.top[alt ? 1 : 0]) }} />
      {growth?.first && (
        <span className={`${s.voxels} ${s.greening}`}
          style={{ left: cx, top: cy, boxShadow: layer(cells, 0, (alt) => PALETTE.neutral.top[alt ? 1 : 0]) }} />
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
          <button key={id} ref={growth?.id === id ? fromRef : undefined} className={`${s.cube} ${s[`cube_${status}`]}`}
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
function Rules({ milestones }: { milestones: number[] }) {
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
        <li><span className={`${s.ruleIcon} ${s.ruleTile}`}>❄️</span>Each exercise done piles up snow on today's island.</li>
        <li><img className={s.ruleIcon} src={fish} alt="" />It also gives 10 fish, 3 times a day. Finish all of today's to open a chest.</li>
        <li><img className={s.ruleIcon} src={ball} alt="" />One exercise a day keeps your streak going. Badges at 3, 7, 14, 30, 50 and 100 days.</li>
        <li><img className={s.ruleIcon} src={iceBlock} alt="" />An ice block from the shop covers a missed day, so the streak holds.</li>
        <li><span className={`${s.ruleIcon} ${s.rulePlay}`}><Play /></span>Do each exercise to the end. Leaving the app cancels it.</li>
        <li><span className={`${s.ruleIcon} ${s.ruleTile}`}><Icon name="calendar" /></span>Today's exercises are locked in, except "new" ones. Removing one takes effect tomorrow.</li>
        {!installed && (
          <li><span className={`${s.ruleIcon} ${s.ruleTile}`}><Icon name="install" /></span>
            Add Floe to your home screen: Share › Add to Home Screen on iPhone, menu › Install app on Android.</li>
        )}
      </ul>
    </div>
  );
}

export function PathScreen() {
  const { save, ui } = useApp();
  const state = useSave((x) => x.save);
  const notice = useUi((u) => u.notice);
  const rewards = useUi((u) => u.rewards);
  const today = useToday();
  const days = pathDays(state, today);
  const places = islandLayout(days.map((d) => d.exercises.length));
  const streak = currentStreak(state.days, today, state.frozen);
  /** The one bubble open: a cube's, or the rules under the streak. */
  const [open, setOpen] = useState<Open | 'rules' | null>(null);
  const [shop, setShop] = useState(false);
  const todayRef = useRef<HTMLDivElement>(null);
  /** When the streak goes up, the ball flies from the cube of the exercise to the ball of the streak. */
  const fromRef = useRef<HTMLButtonElement>(null);
  const ballRef = useRef<HTMLImageElement>(null);
  const [flight, setFlight] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  /** Whether the ball reached the streak: until then, the streak keeps its old number. */
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    todayRef.current?.scrollIntoView?.({ block: 'center' });
    const from = fromRef.current?.getBoundingClientRect();
    const to = ballRef.current?.getBoundingClientRect();
    if (from && to) {
      const x = from.left + from.width / 2;
      const y = from.top + from.height / 2;
      setFlight({ x, y, dx: to.left + to.width / 2 - x, dy: to.top + to.height / 2 - y });
    }
  }, []);

  useEffect(() => {
    if (!rewards) return;
    const id = setTimeout(() => ui.getState().setRewards(null), REWARDS_MS);
    return () => clearTimeout(id);
  }, [rewards, ui]);

  function dismiss() {
    setOpen(null);
    if (notice) ui.getState().setNotice(null);
  }

  function toggleRules() {
    dismiss();
    if (open === 'rules') return;
    setOpen('rules');
    void save.getState().seeRules();
  }

  const cube = open === 'rules' ? null : open;
  const opened = cube && state.exercises.find((e) => e.id === cube.id);
  const left = cube ? Math.min(Math.max(cube.x, BUBBLE_HALF), PATH_WIDTH - BUBBLE_HALF) : 0;
  const last = places[places.length - 1];

  return (
    <section className={s.screen}>
      <header className={s.hud}>
        <StreakPill streak={rewards?.first && !landed ? streak - 1 : streak} bump={landed} unseen={!state.rulesSeen}
          open={open === 'rules'} onClick={toggleRules} ballRef={ballRef} />
        <FishCount count={state.fish} bump={!!rewards?.fish || !!rewards?.goal} onClick={() => { dismiss(); setShop(true); }} />
        <TodayProgress />
      </header>
      {flight && rewards?.first && !landed && (
        <img className={s.flying} src={ball} alt="" onAnimationEnd={() => setLanded(true)}
          style={{ left: flight.x, top: flight.y, '--dx': `${flight.dx}px`, '--dy': `${flight.dy}px` } as React.CSSProperties} />
      )}
      {open === 'rules' && <Rules milestones={state.milestones} />}
      {shop && <Shop onClose={() => setShop(false)} />}
      {notice && <p className={s.notice} role="alert" onClick={dismiss}>{notice}</p>}
      <div className={s.scroll} aria-label="Your path" onClick={dismiss}>
        <div className={s.column} style={{ height: last.top + last.height + TAIL }}>
          {skyClouds(days.map((d) => d.day), places).map(({ x, y, cells }, i) => (
            <span key={i} className={`${s.voxels} ${s.cloud}`} style={{ left: x, top: y, boxShadow: layer(cells, 0, (alt) => (alt ? '#dbe8f3' : '#fff')) }} />
          ))}
          <svg className={s.trail} aria-hidden="true">
            <path d={trail(places)} />
          </svg>
          {days.map((day, i) => (
            <div key={day.day} ref={day.isToday ? todayRef : undefined} className={s.anchor}
              style={{ top: places[i].top + places[i].cy, left: places[i].cx }} />
          ))}
          {days.map((day, i) => (
            <DayIsland key={day.day} day={day} done={state.days[day.day]?.done ?? []} place={places[i]} exercises={state.exercises}
              growth={rewards?.day === day.day ? rewards : null} fromRef={fromRef} onOpen={setOpen}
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
