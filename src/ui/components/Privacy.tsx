import { useId, useState } from 'react';
import c from './chunky.module.css';
import soon from './ComingSoon.module.css';
import s from './Privacy.module.css';
import sheet from './Sheet.module.css';

/** What the save holds, in the player's words (see `SaveState`). */
const STORED = [
  'Your exercises, or your physio\'s plan and their name',
  'The days you exercised, and when you stopped because of pain',
  'Your streak, fish, ice blocks and badges',
  'How you use Floe, your goal and your theme',
];

/** Which data the app stores, and where. */
function PrivacySheet({ onClose }: { onClose: () => void }) {
  const id = useId();
  return (
    <div className={sheet.backdrop} onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        onClose();
      }}>
      <div className={`${sheet.sheet} ${soon.soon}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        <h2 id={id} className={soon.title}>Your data</h2>
        <p className={soon.text}>Floe keeps everything in this browser, on this device. There is no account, and your data is never sent anywhere.</p>
        <ul className={soon.items}>
          {STORED.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <p className={soon.text}>It sits in the browser's storage for this site. Clearing the site's data, or removing Floe, deletes it for good: there is no copy.</p>
        <button className={c.btn} autoFocus onClick={onClose}>Got it</button>
      </div>
    </div>
  );
}

/** A short line saying where the player's data stays, with the page that lists it. */
export function PrivacyNote() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p className={s.note}>
        <span aria-hidden="true">🔒 </span><span>Your data stays on this device.</span>{' '}
        <button className={s.link} onClick={() => setOpen(true)}>What's stored</button>
      </p>
      {open && <PrivacySheet onClose={() => setOpen(false)} />}
    </>
  );
}
