import { useId } from 'react';
import sealHappy from '../../assets/mascot/seal-happy.svg';
import c from './chunky.module.css';
import s from './ComingSoon.module.css';
import sheet from './Sheet.module.css';

/**
 * A feature that is not built yet, shown where it will live: what it will do, the things it will hold marked "Soon",
 * and a way back. `ai` marks the features AI will power.
 */
export function ComingSoon({ title, text, items = [], ai = false, onClose }: {
  title: string; text: string; items?: string[]; ai?: boolean; onClose: () => void;
}) {
  const id = useId();
  return (
    <div className={sheet.backdrop} onClick={(e) => e.target === e.currentTarget && onClose()} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className={`${sheet.sheet} ${s.soon}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        <img className={s.seal} src={sealHappy} alt="" />
        {ai && <span className={s.ai}>✨ AI</span>}
        <h2 id={id} className={s.title}>{title}</h2>
        <p className={s.text}>{text}</p>
        {items.length > 0 && (
          <ul className={s.items}>
            {items.map((item) => <li key={item}>{item}<span className={s.tag}>Soon</span></li>)}
          </ul>
        )}
        <button className={c.btn} autoFocus onClick={onClose}>Got it</button>
      </div>
    </div>
  );
}
