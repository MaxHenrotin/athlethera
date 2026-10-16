import { useSave, useUi } from '../state/StoreProvider';
import { BottomNav } from '../ui/components/BottomNav';
import { DoneScreen } from '../ui/screens/DoneScreen';
import { ExerciseSheet } from '../ui/screens/ExerciseSheet';
import { ExercisesScreen } from '../ui/screens/ExercisesScreen';
import { PathScreen } from '../ui/screens/PathScreen';
import { RunScreen } from '../ui/screens/RunScreen';
import { StorageErrorScreen } from '../ui/screens/StorageErrorScreen';
import { TodayScreen } from '../ui/screens/TodayScreen';
import s from './App.module.css';

export function App() {
  const status = useSave((x) => x.status);
  const error = useSave((x) => x.error);
  const { tab, overlay, editing } = useUi((u) => u);
  if (status === 'loading') return null;
  return (
    <main className={s.app}>
      {status === 'error' && error ? <StorageErrorScreen error={error} />
        : overlay?.screen === 'today' ? <TodayScreen cancelled={overlay.cancelled} />
        : overlay?.screen === 'run' ? <RunScreen id={overlay.id} />
        : overlay?.screen === 'done' ? <DoneScreen id={overlay.id} chests={overlay.chests} again={overlay.again} />
        : (
          <>
            {tab === 'path' ? <PathScreen /> : <ExercisesScreen />}
            <BottomNav />
          </>
        )}
      {editing && <ExerciseSheet key={editing} id={editing} />}
    </main>
  );
}
