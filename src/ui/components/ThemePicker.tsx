import { THEMES, type Theme } from '../../game/state';
import { useApp, useSave } from '../../state/StoreProvider';
import s from './ThemePicker.module.css';

const NAMES: Record<Theme, string> = { floes: 'Floes', plain: 'Simple list' };

/** The theme, as two options in one pill: in the rules bubble on the path, at the bottom of the simple list. */
export function ThemePicker() {
  const { save } = useApp();
  const theme = useSave((x) => x.save.theme);
  return (
    <div className={s.picker} role="radiogroup" aria-label="Theme">
      {THEMES.map((t) => (
        <button key={t} type="button" role="radio" aria-checked={theme === t} className={theme === t ? s.on : ''}
          onClick={() => void save.getState().setTheme(t)}>
          {NAMES[t]}
        </button>
      ))}
    </div>
  );
}
