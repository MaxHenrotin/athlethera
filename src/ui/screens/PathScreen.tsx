import { useEffect, useRef, useState } from 'react';
import chestUrl from '../../assets/chest-wood.webp';
import { pathDays, type ExerciseStatus, type PathDay } from '../../game/path';
import type { Exercise } from '../../game/state';
import { currentStreak } from '../../game/streak';
import { useApp, useSave, useToday, useUi } from '../../state/StoreProvider';
import { CollectLink } from '../components/CollectLink';
import { ExerciseChips, ExerciseTime } from '../components/ExerciseInfo';
import { StreakPill } from '../components/StreakPill';
import { dayLabel } from '../format';
import { island, islandLayout, PATH_WIDTH, skyClouds, SQUASH, VOXEL, type Island, type IslandMode, type IslandPlace } from '../island';
import { unlockSound } from '../sound';
import s from './PathScreen.module.css';

/** Room under the last island, where the trail fades out: the path goes on, but no further than three weeks ahead. */
const TAIL = 200;
/** Half the bubble's width, plus a margin from the edge of the path. */
const BUBBLE_HALF = 158;
/** How long the path plays a run's rewards: the plant takes 5 s to grow. */
const REWARDS_MS = 5500;

const STATUS: Record<ExerciseStatus, string> = { done: 'done', missed: 'missed', todo: 'to do', locked: 'locked' };
const DAY_STATUS: Record<PathDay['status'], string> = { done: 'done', missed: 'missed', today: 'to do', locked: 'locked' };
const MODE: Record<PathDay['status'], IslandMode> = { done: 'alive', missed: 'dead', today: 'neutral', locked: 'cloud' };

/**
 * Each island is layers of voxels: the top, then the side and the rock below, showing at its lower edge, then the
 * narrower rows of rock under it, darker and darker.
 */
const PALETTE: Record<IslandMode, { top: [string, string]; side: string; base: string; under: [string, string] }> = {
  alive: { top: ['#7ed957', '#77d351'], side: '#8b5a2b', base: '#5d6470', under: ['#535a66', '#4a505b'] },
  neutral: { top: ['#dcd59b', '#d7d095'], side: '#a88b62', base: '#8a8f99', under: ['#7d828c', '#71767f'] },
  dead: { top: ['#6e655e', '#776a58'], side: '#3e332c', base: '#5d6470', under: ['#535a66', '#4a505b'] },
  cloud: { top: ['#ffffff', '#f7fafd'], side: '#e1e9f1', base: '#cfdae6', under: ['#c3cfdc', '#b8c5d3'] },
};

/** One layer as box shadows of a zero-size element: each shadow, spread to a voxel, is one cell. */
const layer = (cells: Island['cells'], dy: number, color: (alt: boolean) => string) =>
  cells.map((c) => `${c.x + VOXEL / 2}px ${c.y + VOXEL / 2 + dy}px 0 ${VOXEL / 2}px ${color(c.alt)}`).join(',');

const Play = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 7l10 10M17 7L7 17" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
  </svg>
);
const ICONS = { todo: Play, done: Check, missed: Cross, locked: () => null };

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
  const { cells, underside, cubes, plants, flowers, decor } = island(day.day, day.exercises.length, mode, done);
  const colors = PALETTE[mode];
  const { cx, cy, r } = place;
  const at = (p: { x: number; y: number }) => ({ left: cx + p.x, top: cy + p.y });
  const things = [
    ...plants.map(({ id, kind, ...p }, k) => ({ ...p, key: `p${k}`, cls: s[kind], sprout: growth?.id === id })),
    ...flowers.map(({ id, color, ...p }, k) => ({ ...p, key: `f${k}`, cls: `${s.flower} ${s[`flower${color}`]}`, sprout: growth?.id === id })),
    ...decor.map(({ kind, ...p }, k) => ({ ...p, key: `d${k}`, cls: s[kind], sprout: false })),
  ].sort((a, b) => a.y - b.y);
  return (
    <div className={s.day} style={{ top: place.top, height: place.height }} role="group" aria-label={`${label}: ${DAY_STATUS[day.status]}`}>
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
        style={{ left: cx, top: cy - Math.round(r * SQUASH) - 34 }} aria-hidden="true">{label}</span>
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
          <span aria-hidden="true">+</span>
        </button>
      )}
      {day.bonus > 0 && (
        <span className={`${s.bonus} ${day.status === 'locked' ? s.lockedBonus : ''}`} role="img"
          style={{ left: Math.min(PATH_WIDTH - 28, Math.max(28, cx + (cx > PATH_WIDTH / 2 ? -1 : 1) * Math.round(r * 0.95))), top: cy + Math.round(r * SQUASH * 0.5) }}
          aria-label={`${day.bonus} bonus ${day.bonus === 1 ? 'chest' : 'chests'}`}>
          <img src={chestUrl} alt="" />
          <span className={s.bonusCount} aria-hidden="true">+{day.bonus}</span>
        </span>
      )}
    </div>
  );
}

/** The bubble under the streak: how the app works, and how to install it when it runs in a browser tab. */
function Rules() {
  const installed = window.matchMedia('(display-mode: standalone)').matches;
  return (
    <div className={s.rules} role="dialog" aria-labelledby="rules-title">
      <h3 id="rules-title" className={s.rulesTitle}>How Athlethera works</h3>
      <ul className={s.rulesList}>
        <li><span className={`${s.ruleIcon} ${s.ruleArm}`}>💪</span>Add simple exercises to do every day, for your shape or your therapy. Ask your physio which ones.</li>
        <li><span className={`${s.ruleIcon} ${s.ruleTile}`}>🗓️</span>Today's exercises are locked in. Removing one takes effect tomorrow.</li>
        <li><span className={`${s.ruleIcon} ${s.rulePlay}`}><Play /></span>Do each exercise to the end. Leaving the app cancels it.</li>
        <li><span className={`${s.ruleIcon} ${s.ruleFire}`}>🔥</span>One exercise done a day keeps your streak. Miss a day and it's back to 0.</li>
        <li><img className={s.ruleIcon} src={chestUrl} alt="" />Each exercise done earns a chest (3 a day at most) and grows plants on today's island.</li>
        {!installed && (
          <li><span className={`${s.ruleIcon} ${s.ruleTile}`}>📲</span>
            Add Athlethera to your home screen: Share › Add to Home Screen on iPhone, menu › Install app on Android.</li>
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
  const streak = currentStreak(state.days, today);
  /** The one bubble open: a cube's, or the rules under the streak. */
  const [open, setOpen] = useState<Open | 'rules' | null>(null);
  const todayRef = useRef<HTMLDivElement>(null);
  /** The rewards' chests fly from the cube of their exercise to the chest of the top bar. */
  const fromRef = useRef<HTMLButtonElement>(null);
  const chestRef = useRef<HTMLImageElement>(null);
  const [flight, setFlight] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  /** The chests that reached the top bar: until then, its counts leave them out. */
  const [landed, setLanded] = useState(0);

  useEffect(() => {
    todayRef.current?.scrollIntoView?.({ block: 'center' });
    const from = fromRef.current?.getBoundingClientRect();
    const to = chestRef.current?.getBoundingClientRect();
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
        <StreakPill streak={rewards?.first && !landed ? streak - 1 : streak} bump={landed > 0} unseen={!state.rulesSeen}
          open={open === 'rules'} onClick={toggleRules} />
        <CollectLink hidden={rewards ? rewards.chests - landed : 0} bump={landed > 0} chestRef={chestRef} />
      </header>
      {flight && rewards && Array.from({ length: rewards.chests }, (_, i) => i >= landed && (
        <img key={i} className={s.flying} src={chestUrl} alt="" onAnimationEnd={() => setLanded(i + 1)}
          style={{ left: flight.x, top: flight.y, '--dx': `${flight.dx}px`, '--dy': `${flight.dy}px`, animationDelay: `${0.5 + i * 0.4}s` } as React.CSSProperties} />
      ))}
      {open === 'rules' && <Rules />}
      {notice && <p className={s.notice} role="alert" onClick={dismiss}>{notice}</p>}
      <div className={s.scroll} aria-label="Your path" onClick={dismiss}>
        <div className={s.column} style={{ height: last.top + last.height + TAIL }}>
          {skyClouds(days.map((d) => d.day), places).map(({ x, y, cells }, i) => (
            <span key={i} className={`${s.voxels} ${s.cloud}`} style={{ left: x, top: y, boxShadow: layer(cells, 0, (alt) => (alt ? '#e3ebf3' : '#fff')) }} />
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
