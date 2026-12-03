import { useEffect, useId, useRef } from 'react';
import { sealUnlocks, type SealMood } from '../../game/seal';
import { useSave } from '../../state/StoreProvider';
import { PATH_WIDTH } from '../island';
import { sealMotion, type Spot, type Water } from '../sealMotion';
import { costumeUrl } from './Seal';
import s from './LiveSeal.module.css';

/**
 * The water beside a floe centred at (`cx`, `cy`) with the `outline` edge: on its open side, toward the middle of
 * the room left there, a lap that goes up and down along the floe, where the seal dives in (behind) and comes back up
 * (in front).
 */
function waterBeside(cx: number, cy: number, outline: Spot[]): Water {
  const side = cx <= PATH_WIDTH / 2 ? 1 : -1;
  const edge = cx + side * Math.max(...outline.map((p) => p.x * side));
  const reachY = Math.max(...outline.map((p) => p.y));
  const room = side > 0 ? PATH_WIDTH - edge : edge;
  const x = edge + (side * room) / 2;
  return {
    lap: { x, y: cy + reachY * 0.15, rx: Math.max(8, room / 2 - 36), ry: reachY * 0.5 },
    dive: [{ x, y: cy - reachY * 0.3 }, { x, y: cy + reachY * 0.75 }],
  };
}

/**
 * The seal on today's floe, alive: the mascot's own shapes, cut into parts that move (`sealMotion`), with its costume
 * on. Drawn over the whole day in path pixels, so it can leave the floe for the water. On mount it hops in `from`
 * yesterday's floe, or `cheer`s a chest just earned; when the chest unlocks a new move, it plays it at once. A tap
 * says hello.
 */
export function LiveSeal({ home, floe, height, mood, from, cheer, onCued }: {
  home: Spot; floe: { cx: number; cy: number; outline: Spot[] }; height: number; mood: SealMood;
  from: Spot | null; cheer: boolean; onCued: () => void;
}) {
  const costume = useSave((x) => x.save.costume);
  const clip = useId();
  const svg = useRef<SVGSVGElement>(null);
  const motion = useRef<ReturnType<typeof sealMotion> | null>(null);
  const shown = useRef(mood);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const m = sealMotion(svg.current!, home, waterBeside(floe.cx, floe.cy, floe.outline), shown.current, reduce);
    motion.current = m;
    if (from) m.play('hop', from);
    if (cheer) m.play('cheer');
    if (from || cheer) onCued();
    return () => m.stop();
    // The seal comes to life once, where it first stands; cues are read on mount only.
  }, []);

  useEffect(() => {
    const fresh = sealUnlocks(shown.current, mood).filter((u) => u !== 'awake');
    shown.current = mood;
    motion.current?.setMood(mood);
    if (fresh.length) motion.current?.play(fresh[fresh.length - 1]);
  }, [mood]);

  const url = costume && costumeUrl(costume);
  const worn = url && <image href={url} x="30" y="-5" width="220" height="220" />;
  return (
    <svg ref={svg} className={s.layer} width={PATH_WIDTH} height={height} aria-hidden="true">
      <clipPath id={clip}><rect data-part="clip" x="-2000" y="-3000" width="4360" height="6000" /></clipPath>
      <g data-part="low" />
      <g clipPath={`url(#${clip})`}>
        <g data-part="seal" className={s.seal} onClick={(e) => { e.stopPropagation(); motion.current?.play('hello'); }}>
          <g data-part="body">
            <ellipse cx="64" cy="156" rx="21" ry="8" fill="#1A3FCC" transform="rotate(-18 64 156)" />
            <ellipse cx="126" cy="142" rx="62" ry="27" fill="#2D5BFF" />
            <ellipse cx="130" cy="151" rx="38" ry="13" fill="#7FA2FF" />
            <ellipse data-part="fin-down" cx="154" cy="162" rx="16" ry="6" fill="#1A3FCC" />
            <ellipse data-part="fin-up" cx="200" cy="128" rx="17" ry="6.5" fill="#1A3FCC" display="none" />
            {costume === 'medal' && worn}
            <g data-part="head">
              <circle cx="170" cy="110" r="31" fill="#2D5BFF" />
              <g data-part="cheeks" fill="#FFB8AC" display="none"><circle cx="150" cy="120" r="4.5" /><circle cx="192" cy="120" r="4.5" /></g>
              <ellipse cx="171" cy="121" rx="13" ry="9" fill="#EAF4FB" />
              <g fill="#7FA2FF"><circle cx="164" cy="123" r="1.3" /><circle cx="166.5" cy="123" r="1.3" /><circle cx="175.5" cy="123" r="1.3" /><circle cx="178" cy="123" r="1.3" /></g>
              <ellipse cx="171" cy="116" rx="4.5" ry="3.2" fill="#0E2A47" />
              <path data-part="smile" d="M166 126 q5 4 10 0" stroke="#0E2A47" strokeWidth="2.4" strokeLinecap="round" fill="none" display="none" />
              <g data-part="eyes">
                <circle cx="161" cy="104" r="5" fill="#0E2A47" /><circle cx="162.6" cy="102.4" r="1.7" fill="#FFFFFF" />
                <circle cx="181" cy="104" r="5" fill="#0E2A47" /><circle cx="182.6" cy="102.4" r="1.7" fill="#FFFFFF" />
              </g>
              <g data-part="happy" stroke="#0E2A47" strokeWidth="3" strokeLinecap="round" fill="none" display="none">
                <path d="M156 106 q5 -7 10 0" /><path d="M176 106 q5 -7 10 0" />
              </g>
              <g data-part="shut" stroke="#0E2A47" strokeWidth="3" strokeLinecap="round" fill="none" display="none">
                <path d="M156 104 q5 4 10 0" /><path d="M176 104 q5 4 10 0" />
              </g>
              {costume !== 'medal' && worn}
            </g>
          </g>
          <g data-part="ball">
            <circle cx="172" cy="66" r="16" fill="#FF6B57" />
            <path d="M160.5 60.4 A16 16 0 0 1 183.5 60.4" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          </g>
        </g>
      </g>
      <g data-part="high" />
    </svg>
  );
}
