import { useId } from 'react';
import c from './chunky.module.css';
import s from './Stepper.module.css';

/** A number field with − and + buttons. The value is kept as typed; the form checks it on save. */
export function Stepper({ label, value, step, onChange }: { label: string; value: string; step: number; onChange: (v: string) => void }) {
  const id = useId();
  const bump = (d: number) => onChange(String(Math.max(0, (Number(value) || 0) + d)));
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>{label}</label>
      <span className={s.control}>
        <button type="button" className={`${c.btn} ${c.btnQuiet} ${c.btnSmall} ${s.step}`} aria-label={`Less: ${label}`} onClick={() => bump(-step)}>−</button>
        <input id={id} className={s.input} type="number" inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value)} />
        <button type="button" className={`${c.btn} ${c.btnQuiet} ${c.btnSmall} ${s.step}`} aria-label={`More: ${label}`} onClick={() => bump(step)}>+</button>
      </span>
    </div>
  );
}
