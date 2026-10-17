import type { StorageError } from '../../state/saveStore';
import c from '../components/chunky.module.css';
import s from './StorageErrorScreen.module.css';

const TITLE: Record<StorageError, string> = {
  read: "Your progress can't be loaded",
  write: "Your progress can't be saved",
  'newer-version': 'Athlethera was updated',
};

export function StorageErrorScreen({ error }: { error: StorageError }) {

  return (
    <section className={s.screen}>
      <div className={`${c.card} ${s.box}`}>
        <h1 className={s.title}>{TITLE[error]}</h1>
        <button className={c.btn} onClick={() => window.location.reload()}>Reload</button>
      </div>
    </section>
  );
}
