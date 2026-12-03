import type { SealMood, SealMove } from '../game/seal';

export type Spot = { x: number; y: number };
/** The water beside the seal's floe: a lap to swim, and where the seal dives in and comes back up. */
export type Water = { lap: Spot & { rx: number; ry: number }; dive: [Spot, Spot] };
/** What the seal can be asked to play: one of its moves, the hop to a new day's floe, the cheer for a chest, hello. */
export type SealCue = SealMove | 'hop' | 'cheer' | 'hello';

/** The seal is drawn 72 px tall for its 220 units, its feet at its spot. */
const SCALE = 72 / 220;
const NS = 'http://www.w3.org/2000/svg';
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const arc = (k: number) => 4 * k * (1 - k);
const r1 = (v: number) => Math.round(v * 10) / 10;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** The seal's pose, in its own units: tilt, squash, head (drop, turn), raised flipper, and the ball (offset, spin, size). */
type Pose = { rot: number; sx: number; sy: number; hy: number; hr: number; fa: number; bx: number; by: number; br: number; bs: number };
const AWAKE: Pose = { rot: 0, sx: 1, sy: 1, hy: 0, hr: 0, fa: 0, bx: 0, by: 0, br: 0, bs: 1 };
/** Lying down as in `seal-rest`: the head 12 units lower, the ball beside it on the floe. */
const ASLEEP: Pose = { ...AWAKE, hy: 12, bx: 58, by: 85, br: 220, bs: 0.75 };
type Face = 'neutral' | 'happy' | 'rest';
type Dot = { el: SVGCircleElement; x: number; y: number; vx: number; vy: number; g: number; life: number; max: number };

/**
 * Brings the seal drawn in `root` to life on its floe, its feet at `home`: asleep (lying down, breathing, little
 * bubbles rising), or awake (bobbing with its ball, blinking, and now and then one of its moves at random). Cues play
 * one after the other and the seal comes back to `home` after each. With reduced motion it holds still.
 */
export function sealMotion(root: SVGSVGElement, home: Spot, water: Water, start: SealMood, reduce: boolean) {
  const part = (name: string) => root.querySelector<SVGGraphicsElement>(`[data-part="${name}"]`)!;
  const [seal, body, head, finUp, finDown, ball, eyes, clip, low, high] =
    ['seal', 'body', 'head', 'fin-up', 'fin-down', 'ball', 'eyes', 'clip', 'low', 'high'].map(part);
  const FACES: Record<Face, SVGGraphicsElement[]> = {
    neutral: [eyes], happy: [part('happy'), part('cheeks'), part('smile')], rest: [part('shut')],
  };
  const P = { ...(start.awake ? AWAKE : ASLEEP), x: home.x, y: home.y, face: 1, faceTo: 1 };
  let mood = start;
  let clock = 0;
  let last = 0;
  let frame = 0;
  let busy = false;
  /** The water's surface while the seal is in it: what lies below is hidden. */
  let line: number | null = null;
  let nextMove = 5;
  let nextBlink = 2;
  let nextBubble = 1;
  let queue = Promise.resolve();
  const jobs = new Set<() => void>();
  const dots: Dot[] = [];

  const tween = (d: number, fn: (k: number) => void) => new Promise<void>((done) => {
    const from = clock;
    const job = () => {
      const k = d > 0 ? Math.min(1, (clock - from) / d) : 1;
      fn(k);
      if (k >= 1) { jobs.delete(job); done(); }
    };
    jobs.add(job);
  });
  const show = (el: SVGGraphicsElement, on: boolean) => el.setAttribute('display', on ? 'inline' : 'none');
  function face(f: Face) {
    for (const [name, els] of Object.entries(FACES)) for (const el of els) show(el, name === f);
  }
  function flipper(up: boolean) { show(finUp, up); show(finDown, !up); }
  const rest = () => (mood.awake ? AWAKE : ASLEEP);
  const restFace = (): Face => (mood.awake ? 'neutral' : 'rest');
  const turn = (dx: number) => { if (Math.abs(dx) > 2) P.faceTo = dx > 0 ? 1 : -1; };
  /** Where a point of the seal's own drawing is on the path (its tilt left aside). */
  const at = (lx: number, ly: number) => ({ x: P.x + (lx - 140) * SCALE * P.face, y: P.y + (ly - 170) * SCALE });

  function draw(bob: number, lift: number, lid: number) {
    seal.setAttribute('transform', `translate(${r1(P.x)} ${r1(P.y)}) rotate(${r1(P.rot * P.faceTo)}) scale(${r3(SCALE * P.face * P.sx)} ${r3(SCALE * P.sy)}) translate(-140 -170)`);
    body.setAttribute('transform', `translate(0 ${r1(bob)})`);
    head.setAttribute('transform', `translate(0 ${r1(P.hy)}) rotate(${r1(P.hr)} 150 132)`);
    finUp.setAttribute('transform', `rotate(${r1(P.fa)} 186 140) rotate(-55 200 128)`);
    ball.setAttribute('transform', `translate(${r1(172 + P.bx)} ${r1(66 + P.by + lift)}) rotate(${r1(P.br)}) scale(${r3(P.bs)}) translate(-172 -66)`);
    eyes.setAttribute('transform', `translate(0 104) scale(1 ${lid}) translate(0 -104)`);
    clip.setAttribute('height', String(line === null ? 6000 : line + 3000));
  }

  // Water and confetti
  function dot(where: SVGGraphicsElement, x: number, y: number, r: number, fill: string, vx: number, vy: number, g: number, life: number) {
    const el = document.createElementNS(NS, 'circle');
    el.setAttribute('r', String(r));
    el.setAttribute('fill', fill);
    where.appendChild(el);
    dots.push({ el, x, y, vx, vy, g, life, max: life });
  }
  function ripple(x: number, y: number, from: number, to: number, d = 1.1, o = 0.9) {
    const el = document.createElementNS(NS, 'ellipse');
    el.setAttribute('cx', String(r1(x)));
    el.setAttribute('cy', String(r1(y)));
    el.setAttribute('fill', 'none');
    el.setAttribute('stroke', '#fff');
    el.setAttribute('stroke-width', '2.5');
    low.appendChild(el);
    void tween(d, (k) => {
      const rx = lerp(from, to, k);
      el.setAttribute('rx', String(r1(rx)));
      el.setAttribute('ry', String(r1(rx * 0.32)));
      el.setAttribute('opacity', String(r3(o * (1 - k))));
    }).then(() => el.remove());
  }
  function splash({ x, y }: Spot) {
    ripple(x, y, 10, 46);
    for (let i = 0; i < 12; i++) dot(high, x, y, 2 + Math.random() * 1.5, '#fff', (Math.random() - 0.5) * 140, -180 - Math.random() * 120, 900, 0.6);
  }

  // Moves shared by the cues
  function settle(to: Pose, d: number) {
    const from = { ...P };
    return tween(d, (k) => {
      const e = ease(k);
      for (const key of Object.keys(to) as (keyof Pose)[]) P[key] = lerp(from[key], to[key], e);
    });
  }
  const crouch = (d = 0.14, s = 0.82) => tween(d, (k) => { const e = ease(k); P.sx = lerp(1, 1.1, e); P.sy = lerp(1, s, e); });
  const land = () => tween(0.22, (k) => { const q = Math.sin(k * Math.PI) * 0.16; P.sx = 1 + q * 0.6; P.sy = 1 - q; });
  function jump(from: Spot, to: Spot, h: number, d: number, tilt: [number, number] = [-10, 8], each?: (k: number) => void) {
    return tween(d, (k) => {
      const s = 0.12 * arc(k);
      P.x = lerp(from.x, to.x, k);
      P.y = lerp(from.y, to.y, k) - h * arc(k);
      P.rot = lerp(tilt[0], tilt[1], k);
      P.sx = 1 - s * 0.5;
      P.sy = 1 + s;
      each?.(k);
    });
  }

  // The cues
  async function hello() {
    face('happy');
    flipper(true);
    await tween(1.5, (k) => {
      const env = Math.min(1, Math.sin(k * Math.PI) * 3);
      P.fa = 22 * env * Math.sin(k * Math.PI * 6);
      P.hr = -6 * env;
    });
  }
  async function juggle() {
    await tween(0.3, (k) => { P.hr = -14 * ease(k); });
    await tween(2.6, (k) => {
      const b = Math.abs(Math.sin(k * Math.PI * 5));
      P.by = -80 * b;
      P.br += 6;
      P.hr = -14 + 5 * (1 - b) ** 6;
    });
  }
  async function hop(from: Spot) {
    turn(home.x - from.x);
    P.face = P.faceTo;
    await crouch();
    await jump(from, home, 90, 0.9);
    await land();
  }
  async function dive() {
    const [down, up] = water.dive;
    turn(down.x - P.x);
    await crouch(0.18, 0.76);
    await jump(home, down, 50, 0.5, [-15, 60]);
    line = down.y;
    splash(down);
    await tween(0.3, (k) => { P.y = down.y + 40 * k; P.rot = lerp(60, 80, k); });
    seal.setAttribute('visibility', 'hidden');
    const shadow = document.createElementNS(NS, 'ellipse');
    shadow.setAttribute('rx', '22');
    shadow.setAttribute('ry', '7');
    shadow.setAttribute('fill', '#0E2A47');
    shadow.setAttribute('opacity', '.18');
    low.appendChild(shadow);
    let bubble = 0;
    await tween(1.2, (k) => {
      const x = lerp(down.x, up.x, ease(k));
      const y = lerp(down.y, up.y, ease(k));
      shadow.setAttribute('cx', String(r1(x)));
      shadow.setAttribute('cy', String(r1(y + 6)));
      if (clock - bubble > 0.12) {
        bubble = clock;
        dot(low, x + (Math.random() - 0.5) * 16, y, 2 + Math.random() * 2, '#fff', 0, -30, 0, 0.6);
      }
    });
    shadow.remove();
    line = up.y;
    Object.assign(P, { x: up.x, y: up.y + 40, rot: -60 });
    turn(home.x - up.x);
    seal.removeAttribute('visibility');
    splash(up);
    await jump({ x: P.x, y: P.y }, home, 90, 0.75, [-60, 0], (k) => { if (k > 0.5) line = null; });
    await land();
  }
  async function swim() {
    const { lap } = water;
    const a0 = Math.atan2((home.y - lap.y) / lap.ry, (home.x - lap.x) / lap.rx);
    const point = (a: number) => ({ x: lap.x + lap.rx * Math.cos(a), y: lap.y + lap.ry * Math.sin(a) });
    const entry = point(a0);
    turn(entry.x - P.x);
    await crouch();
    await jump(home, entry, 45, 0.55, [-15, 30]);
    line = entry.y;
    splash(entry);
    await tween(0.25, (k) => { P.y = entry.y + 13 * k; P.rot = lerp(30, 0, k); });
    let wake = 0;
    await tween(7, (k) => {
      const a = a0 + k * 4 * Math.PI;
      const p = point(a);
      if (Math.abs(Math.sin(a)) > 0.05) P.faceTo = -Math.sin(a) > 0 ? 1 : -1;
      P.x = p.x;
      P.y = p.y + 13 + 1.5 * Math.sin(clock * 5);
      P.hr = 4 * Math.sin(clock * 3);
      line = p.y;
      if (clock - wake > 0.28) { wake = clock; ripple(p.x, p.y, 8, 28, 1, 0.8); }
    });
    P.hr = 0;
    turn(home.x - P.x);
    splash({ x: P.x, y: line ?? P.y });
    await jump({ x: P.x, y: P.y }, home, 60, 0.6, [-40, 0], (k) => { if (k > 0.45) line = null; });
    await land();
  }
  async function cheer() {
    face('happy');
    flipper(true);
    await crouch(0.18, 0.75);
    const h = at(170, 90);
    const colors = ['#FF6B57', '#7FA2FF', '#FFFFFF', '#2D5BFF'];
    for (let n = 0; n < 26; n++) dot(high, h.x, h.y, 2.5 + Math.random() * 2, colors[n % 4], (Math.random() - 0.5) * 280, -200 - Math.random() * 160, 650, 1.5);
    await Promise.all([
      jump(home, home, 60, 0.8, [0, 0]),
      tween(0.8, (k) => { P.by = -110 * arc(k); P.br = 360 * k; P.fa = 22 * Math.sin(k * Math.PI * 4); }),
    ]);
    await land();
    await tween(0.5, () => {});
  }

  async function act(cue: SealCue, from?: Spot) {
    busy = true;
    if (from) Object.assign(P, from);
    face('neutral');
    flipper(false);
    await settle(AWAKE, 0.25);
    if (cue === 'hop') { if (from) await hop(from); }
    else await { hello, ball: juggle, dive, swim, cheer }[cue]();
    flipper(false);
    P.faceTo = 1;
    face(restFace());
    await settle(rest(), 0.5);
    busy = false;
    nextMove = clock + 6 + Math.random() * 8;
  }

  function loop(t: number) {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    clock += dt;
    for (const job of [...jobs]) job();
    if (!busy) Object.assign(P, home);
    P.face += (P.faceTo - P.face) * Math.min(1, dt * 14);
    let bob = 0;
    let lift = 0;
    if (!busy && !reduce) {
      if (mood.awake) {
        const w = 0.5 - 0.5 * Math.cos((clock / 1.4) * Math.PI * 2);
        bob = -3 * w;
        lift = -10 * w;
        if (mood.moves.length && clock > nextMove) {
          nextMove = Infinity;
          play(mood.moves[Math.floor(Math.random() * mood.moves.length)]);
        }
      } else {
        P.sy = 1 - 0.035 * Math.sin(clock * 2.4);
        if (clock > nextBubble) {
          const z = at(206, 96);
          dot(high, z.x, z.y, 3 + Math.floor(Math.random() * 3), '#7FA2FF', 10, -22, 0, 2);
          nextBubble = clock + 1.6;
        }
      }
    }
    const b = clock - nextBlink;
    if (b >= 0.13) nextBlink = clock + 2.5 + Math.random() * 3;
    draw(bob, lift, !reduce && b > 0 && b < 0.13 ? 0.1 : 1);
    for (let i = dots.length - 1; i >= 0; i--) {
      const d = dots[i];
      d.life -= dt;
      d.vy += d.g * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.el.setAttribute('cx', String(r1(d.x)));
      d.el.setAttribute('cy', String(r1(d.y)));
      d.el.setAttribute('opacity', String(r3(Math.min(1, (d.life / d.max) * 2))));
      if (d.life <= 0) { d.el.remove(); dots.splice(i, 1); }
    }
    frame = requestAnimationFrame(loop);
  }

  /** Plays a cue after the ones already waiting. `from` is where a hop starts. */
  function play(cue: SealCue, from?: Spot) {
    if (reduce) return;
    queue = queue.then(() => act(cue, from));
  }

  face(restFace());
  flipper(false);
  frame = requestAnimationFrame(loop);

  return {
    play,
    /** The seal wakes up, or lies down to sleep, when the day's mood changes. */
    setMood(next: SealMood) {
      const changed = next.awake !== mood.awake;
      mood = next;
      if (!changed) return;
      if (reduce) { Object.assign(P, rest()); face(restFace()); return; }
      queue = queue.then(async () => {
        busy = true;
        face(restFace());
        await settle(rest(), 0.6);
        if (mood.awake) await tween(0.4, (k) => { P.sy = 1 + 0.06 * Math.sin(k * Math.PI); });
        busy = false;
        nextMove = clock + 4;
      });
    },
    stop() {
      cancelAnimationFrame(frame);
      jobs.clear();
    },
  };
}
