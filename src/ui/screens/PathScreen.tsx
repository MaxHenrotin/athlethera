import { useEffect, useRef } from 'react';
import chestUrl from '../../assets/chest-wood.webp';
import { pathNodes, type PathNode } from '../../game/path';
import { currentStreak } from '../../game/streak';
import { useApp, useSave, useToday } from '../../state/StoreProvider';
import { CollectLink } from '../components/CollectLink';
import { StreakPill } from '../components/StreakPill';
import { dayLabel } from '../format';
import s from './PathScreen.module.css';

const ROW = 128;
const TOP = 150;
/** The trail winds left and right like a snake (offsets from the middle, in px). */
const SWAY = [0, 54, 80, 54, 0, -54, -80, -54];
const CENTER = 150;

const point = (i: number) => ({ x: CENTER + SWAY[i % SWAY.length], y: TOP + i * ROW });

const Check = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="var(--ink)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
  </svg>
);
const Lock = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M7 10V8a5 5 0 0110 0v2h1a1 1 0 011 1v9a1 1 0 01-1 1H6a1 1 0 01-1-1v-9a1 1 0 011-1h1zm3 0h4V8a2 2 0 00-4 0v2z" />
  </svg>
);
const Play = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

/** The trail through every node: an S-curve between each pair. */
function trail(count: number): string {
  let d = `M${point(0).x} ${point(0).y}`;
  for (let i = 1; i < count; i++) {
    const a = point(i - 1), b = point(i);
    d += ` C${a.x} ${a.y + ROW / 2} ${b.x} ${b.y - ROW / 2} ${b.x} ${b.y}`;
  }
  return d;
}

function Bonus({ node, side }: { node: PathNode; side: 'left' | 'right' }) {
  if (node.chests < 2) return null;
  return (
    <span className={`${s.bonus} ${side === 'left' ? s.left : s.right} ${node.status === 'locked' ? s.lockedBonus : ''}`}
      role="img" aria-label={`${node.chests} chests`}>
      <img src={chestUrl} alt="" />
      <span className={s.bonusCount} aria-hidden="true">×{node.chests}</span>
    </span>
  );
}

export function PathScreen() {
  const { save, ui } = useApp();
  const state = useSave((x) => x.save);
  const today = useToday();
  const nodes = pathNodes(state, today);
  const streak = currentStreak(state.days, today);
  const record = state.days[today];
  const todayNode = nodes.find((n) => n.isToday)!;
  const running = state.session?.day === today;
  const hasActive = state.exercises.some((e) => e.active);
  const todayRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    todayRef.current?.scrollIntoView?.({ block: 'center' });
  }, []);

  async function openToday() {
    if (record) return ui.getState().setOverlay('end');
    if (!hasActive && !running) return ui.getState().setTab('exercises');
    await save.getState().startSession();
    ui.getState().setOverlay('session');
  }

  const [bubble, action] = record
    ? [null, "See today's session"]
    : running ? ['RESUME', "Resume today's session"]
    : hasActive ? ['START', "Start today's session"]
    : ['ADD EXERCISES', 'Add your exercises'];

  return (
    <section className={s.screen}>
      <header className={s.hud}>
        <StreakPill streak={streak} />
        <CollectLink earned={record?.chests ?? 0} max={todayNode.chests} />
      </header>
      <div className={s.scroll}>
        <div className={s.column} style={{ height: TOP + nodes.length * ROW }}>
          <svg className={s.trail} aria-hidden="true">
            <path className={s.band} d={trail(nodes.length)} />
            <path className={s.dots} d={trail(nodes.length)} />
          </svg>
          <span className={s.start}>You started here</span>
          <ol className={s.nodes}>
            {nodes.map((n, i) => {
              const { x, y } = point(i);
              // The day's name sits on the side facing the middle, a bonus chest on the outer side.
              const inner = x > CENTER ? 'left' : 'right';
              return (
                <li key={n.day} className={s.slot} style={{ left: x, top: y }}>
                  {n.isToday ? (
                    <button ref={todayRef} className={`${s.node} ${s.today} ${n.status === 'done' ? s.done : s.toStart}`}
                      aria-label={action} onClick={() => void openToday()}>
                      {bubble && <span className={s.bubble} aria-hidden="true">{bubble}</span>}
                      {n.status === 'done' ? <Check /> : <Play />}
                    </button>
                  ) : (
                    <span className={`${s.node} ${s[n.status]}`} role="img" aria-label={`${dayLabel(n.day)}: ${n.status}`}>
                      {n.status === 'done' ? <Check /> : n.status === 'missed' ? <Cross /> : <Lock />}
                    </span>
                  )}
                  <span className={`${s.label} ${inner === 'left' ? s.left : s.right} ${n.isToday ? s.todayLabel : ''}`} aria-hidden="true">
                    {n.isToday ? 'Today' : dayLabel(n.day)}
                  </span>
                  <Bonus node={n} side={inner === 'left' ? 'right' : 'left'} />
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
