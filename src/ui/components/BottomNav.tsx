import { useApp, useUi } from '../../state/StoreProvider';
import type { Tab } from '../../state/uiStore';
import s from './BottomNav.module.css';

const PathIcon = () => (
  <svg viewBox="0 0 28 28" aria-hidden="true">
    <path d="M8 24c10-2 12-6 6-10s-4-8 6-10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 5" />
    <circle cx="8" cy="24" r="3.5" fill="currentColor" />
    <circle cx="20" cy="4.5" r="3.5" fill="currentColor" />
  </svg>
);

const ListIcon = () => (
  <svg viewBox="0 0 28 28" aria-hidden="true" fill="currentColor">
    <rect x="3" y="4" width="22" height="5" rx="2.5" />
    <rect x="3" y="11.5" width="22" height="5" rx="2.5" />
    <rect x="3" y="19" width="22" height="5" rx="2.5" />
  </svg>
);

const TABS: [Tab, string, () => React.JSX.Element][] = [['path', 'Path', PathIcon], ['exercises', 'Exercises', ListIcon]];

export function BottomNav() {
  const { ui } = useApp();
  const tab = useUi((u) => u.tab);
  return (
    <nav className={s.nav}>
      {TABS.map(([id, label, Icon]) => (
        <button key={id} className={`${s.tab} ${tab === id ? s.active : ''}`} aria-current={tab === id ? 'page' : undefined}
          onClick={() => ui.getState().setTab(id)}>
          <Icon />
          {label}
        </button>
      ))}
    </nav>
  );
}
