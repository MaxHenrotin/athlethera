import { useEffect } from 'react';
import { OPEN_GAP_MS } from '../game/opens';
import { useApp, useSave, useToday, useUi } from '../state/StoreProvider';
import { BottomNav } from '../ui/components/BottomNav';
import { DoneScreen } from '../ui/screens/DoneScreen';
import { ExerciseSheet } from '../ui/screens/ExerciseSheet';
import { ExercisesScreen } from '../ui/screens/ExercisesScreen';
import { OnboardingScreen } from '../ui/screens/OnboardingScreen';
import { PathScreen } from '../ui/screens/PathScreen';
import { RunScreen } from '../ui/screens/RunScreen';
import { StorageErrorScreen } from '../ui/screens/StorageErrorScreen';
import { TodayScreen } from '../ui/screens/TodayScreen';
import s from './App.module.css';

export function App() {
  const status = useSave((x) => x.status);
  const error = useSave((x) => x.error);
  const started = useSave((x) => x.save.mode !== null);
  const theme = useSave((x) => x.save.theme);
  const { tab, overlay, editing } = useUi((u) => u);
  const { save } = useApp();
  const today = useToday();
  // A new day may follow missed ones, which an ice block covers when it can, and a chest left unopened.
  useEffect(() => {
    if (status === 'ready') void save.getState().turnDay();
  }, [save, status, today]);
  // Coming back after a while away counts as a new open (the first one is recorded on load).
  useEffect(() => {
    let hiddenAt = 0;
    const onChange = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt >= OPEN_GAP_MS) void save.getState().reopen();
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, [save]);
  if (status === 'loading') return null;
  return (
    <main className={s.app}>
      {status === 'error' && error ? <StorageErrorScreen error={error} />
        : !started ? <OnboardingScreen />
        : overlay?.screen === 'run' ? <RunScreen id={overlay.id} day={overlay.day} />
        : overlay?.screen === 'done' ? <DoneScreen id={overlay.id} outcome={overlay.outcome} pain={overlay.pain} />
        : (
          <>
            {tab === 'exercises' ? <ExercisesScreen /> : theme === 'plain' ? <TodayScreen /> : <PathScreen />}
            <BottomNav />
          </>
        )}
      {editing && <ExerciseSheet key={editing} id={editing} />}
    </main>
  );
}
