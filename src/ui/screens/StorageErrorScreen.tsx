import type { StorageError } from '../../state/saveStore';
import c from '../components/chunky.module.css';
import s from './StorageErrorScreen.module.css';

const COPY: Record<StorageError, [string, string]> = {
  read: ["Your progress can't be loaded", 'The browser refused to read the saved data. Reload the page to try again.'],
  write: ["Your progress can't be saved", 'The browser refused to store the last change. Reload the page to try again.'],
  'newer-version': ['Athlethera was updated', 'Your progress was saved by a newer version. Reload the page to get it.'],
};

export function StorageErrorScreen({ error }: { error: StorageError }) {
  const [title, text] = COPY[error];
  return (
    <section className={s.screen}>
      <div className={`${c.card} ${s.box}`}>
        <h1 className={s.title}>{title}</h1>
        <p className={s.text}>{text}</p>
        <button className={c.btn} onClick={() => window.location.reload()}>Reload</button>
      </div>
    </section>
  );
}
