import { useEffect, useRef, useState } from 'react';
import chestUrl from '../../assets/chest-wood.webp';
import { pathDays, type ExerciseStatus, type PathDay } from '../../game/path';
import type { Exercise } from '../../game/state';
import { currentStreak } from '../../game/streak';
import { useApp, useSave, useToday, useUi } from '../../state/StoreProvider';
import { CollectLink } from '../components/CollectLink';
import { StreakPill } from '../components/StreakPill';
import { dayLabel, exerciseSummary } from '../format';
import { LILY, lilies, POND } from '../pond';
import s from './PathScreen.module.css';

const ROW = 270;
const TOP = 210;
/** The trail winds left and right like a snake (offsets from the middle, in px). */
const SWAY = [0, 34, 48, 34, 0, -34, -48, -34];
const CENTER = 150;
/** Room under the last pond, where the trail fades out: the path goes on, but no further than three weeks ahead. */
const TAIL = 190;
const BUBBLE_HALF = 112;

const point = (i: number) => ({ x: CENTER + SWAY[i % SWAY.length], y: TOP + i * ROW });

const STATUS: Record<ExerciseStatus, string> = { done: 'done', missed: 'missed', todo: 'to do', locked: 'locked' };
const DAY_STATUS: Record<PathDay['status'], string> = { done: 'done', missed: 'missed', today: 'to do', locked: 'locked' };

const Play = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="var(--ink)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 7l10 10M17 7L7 17" stroke="var(--ink)" strokeWidth="7" strokeLinecap="round" />
    <path d="M7 7l10 10M17 7L7 17" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
);
const Lock = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M7 10V8a5 5 0 0110 0v2h1a1 1 0 011 1v9a1 1 0 01-1 1H6a1 1 0 01-1-1v-9a1 1 0 011-1h1zm3 0h4V8a2 2 0 00-4 0v2z" />
  </svg>
);
const ICONS = { todo: Play, done: Check, missed: Cross, locked: () => null };

/** A lily pad: a disc with a slit, turned its own way. The slit stops short of the icon in the middle. */
const Pad = ({ turn }: { turn: number }) => (
  <svg className={s.pad} viewBox="0 0 44 44" style={{ transform: `rotate(${turn}deg)` }} aria-hidden="true">
    <path d="M33 22L41.2 27.5A20 20 0 1 1 41.2 16.5Z" />
  </svg>
);

/** The trail through every pond, and one step further, where it fades out. */
function trail(count: number): string {
  let d = `M${point(0).x} ${point(0).y}`;
  for (let i = 1; i <= count; i++) {
    const a = point(i - 1), b = point(i);
    d += ` C${a.x} ${a.y + ROW / 2} ${b.x} ${b.y - ROW / 2} ${b.x} ${b.y}`;
  }
  return d;
}

type Open = { id: string; day: string; x: number; y: number };

function DayPond({ day, at, exercises, onOpen, onAdd }: {
  day: PathDay; at: { x: number; y: number }; exercises: Exercise[];
  onOpen: (open: Open) => void; onAdd: (() => void) | null;
}) {
  const label = day.isToday ? 'Today' : dayLabel(day.day);
  const spots = lilies(day.day, day.exercises.length);
  return (
    <>
      <span className={`${s.dayLabel} ${day.isToday ? s.todayLabel : ''}`} aria-hidden="true">{label}</span>
      <div className={`${s.pond} ${s[day.status]}`} role="group" aria-label={`${label}: ${DAY_STATUS[day.status]}`}>
        {day.exercises.map(({ id, status }, k) => {
          const { x, y, turn } = spots[k];
          const name = exercises.find((e) => e.id === id)?.name ?? 'Exercise';
          const text = `${name}, ${day.isToday ? 'today' : dayLabel(day.day)}: ${STATUS[status]}`;
          const Icon = ICONS[status];
          const style = { left: POND / 2 + x, top: POND / 2 + y };
          return status === 'locked' ? (
            <span key={id} className={`${s.lily} ${s.lilyLocked}`} style={style} role="img" aria-label={text}><Pad turn={turn} /></span>
          ) : (
            <button key={id} className={`${s.lily} ${s[`lily_${status}`]}`} style={style} aria-label={text}
              onClick={(ev) => {
                ev.stopPropagation();
                onOpen({ id, day: day.day, x: at.x + x, y: at.y + y });
              }}>
              <Pad turn={turn} />
              <Icon />
            </button>
          );
        })}
        {onAdd && (
          <button className={`${s.lily} ${s.lily_todo} ${s.add}`} style={{ left: POND / 2, top: POND / 2 }} aria-label="Add your exercises"
            onClick={(ev) => {
              ev.stopPropagation();
              onAdd();
            }}>
            <Pad turn={300} />
            <span className={s.plus} aria-hidden="true">+</span>
            <span className={s.speech} aria-hidden="true">ADD EXERCISES</span>
          </button>
        )}
        {day.status === 'locked' && <span className={s.lock}><Lock /></span>}
      </div>
      {day.bonus > 0 && (
        <span className={`${s.bonus} ${day.status === 'locked' ? s.lockedBonus : ''}`} role="img"
          aria-label={`${day.bonus} bonus ${day.bonus === 1 ? 'chest' : 'chests'}`}>
          <img src={chestUrl} alt="" />
          <span className={s.bonusCount} aria-hidden="true">+{day.bonus}</span>
        </span>
      )}
    </>
  );
}

export function PathScreen() {
  const { ui } = useApp();
  const state = useSave((x) => x.save);
  const notice = useUi((u) => u.notice);
  const today = useToday();
  const days = pathDays(state, today);
  const streak = currentStreak(state.days, today);
  const [open, setOpen] = useState<Open | null>(null);
  const todayRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    todayRef.current?.scrollIntoView?.({ block: 'center' });
  }, []);

  function dismiss() {
    setOpen(null);
    if (notice) ui.getState().setNotice(null);
  }

  const opened = open && state.exercises.find((e) => e.id === open.id);
  const left = open ? Math.min(Math.max(open.x, BUBBLE_HALF), 2 * CENTER - BUBBLE_HALF) : 0;

  return (
    <section className={s.screen}>
      <header className={s.hud}>
        <StreakPill streak={streak} />
        <CollectLink />
      </header>
      {notice && <p className={s.notice} role="alert" onClick={dismiss}>{notice}</p>}
      <div className={s.scroll} aria-label="Your path" onClick={dismiss}>
        <div className={s.column} style={{ height: TOP + (days.length - 1) * ROW + POND / 2 + TAIL }}>
          <svg className={s.trail} aria-hidden="true">
            <path className={s.band} d={trail(days.length)} />
            <path className={s.dots} d={trail(days.length)} />
          </svg>
          <span className={s.start}>You started here</span>
          <ol className={s.days}>
            {days.map((day, i) => {
              const at = point(i);
              const empty = day.isToday && day.status === 'today' && day.exercises.length === 0;
              return (
                <li key={day.day} ref={day.isToday ? todayRef : undefined} className={s.slot} style={{ left: at.x, top: at.y }}>
                  <DayPond day={day} at={at} exercises={state.exercises} onOpen={setOpen}
                    onAdd={empty ? () => ui.getState().setTab('exercises') : null} />
                </li>
              );
            })}
          </ol>
          {opened && open && (
            <div className={s.bubble} role="dialog" aria-label={opened.name} onClick={(ev) => ev.stopPropagation()}
              style={{ left, top: open.y - LILY / 2 - 12, '--arrow': `${open.x - left}px` } as React.CSSProperties}>
              <div className={s.bubbleText}>
                <h3 className={s.bubbleName}>{opened.name}</h3>
                <p className={s.bubbleSummary}>{exerciseSummary(opened)}</p>
              </div>
              <button className={s.play} aria-label={`Start ${opened.name}`} onClick={() => ui.getState().setOverlay({ screen: 'run', id: opened.id, day: open.day })}>
                <Play />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
