import type { Costume } from '../../game/state';
import { useSave } from '../../state/StoreProvider';
import s from './Seal.module.css';

/** The costumes' art (`src/assets/mascot/costumes/`): each costume over the seal, and its shop thumbnail. */
const FILES = import.meta.glob<string>('../../assets/mascot/costumes/*.svg', { eager: true, import: 'default' });
export const costumeUrl = (costume: Costume, thumb = false) => FILES[`../../assets/mascot/costumes/${costume}${thumb ? '-thumb' : ''}.svg`];

/**
 * The seal in one of its states (`src`), wearing the costume the player picked. The resting seal's head sits lower, so
 * a costume worn on the head or the neck moves down with it (`rest`); the medal does not.
 */
export function Seal({ src, rest = false, className = '', style }: { src: string; rest?: boolean; className?: string; style?: React.CSSProperties }) {
  const costume = useSave((x) => x.save.costume);
  return (
    <span className={`${s.seal} ${className}`} style={style} aria-hidden="true">
      <img src={src} alt="" />
      {costume && <img className={rest && costume !== 'medal' ? s.lower : undefined} src={costumeUrl(costume)} alt="" />}
    </span>
  );
}
