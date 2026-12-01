import { THEMES, type Theme } from '../../game/state';
import { useApp, useSave } from '../../state/StoreProvider';
import s from './ThemePicker.module.css';

const LABELS: Record<Theme, { icon: string; name: string }> = {
  floes: { icon: '❄️', name: 'Floes' },
  islands: { icon: '🌱', name: 'Islands' },
  plain: { icon: '📋', name: 'Simple list' },
};

/** The switch at the top left: the current theme's icon over the browser's own picker, so the phone shows its list. */
export function ThemePicker() {
  const { save } = useApp();
  const theme = useSave((x) => x.save.theme);
  return (
    <label className={s.picker}>
      <span aria-hidden="true">{LABELS[theme].icon}</span>
      <select className={s.select} aria-label="Theme" value={theme} onChange={(e) => void save.getState().setTheme(e.target.value as Theme)}>
        {THEMES.map((t) => <option key={t} value={t}>{LABELS[t].name}</option>)}
      </select>
    </label>
  );
}
