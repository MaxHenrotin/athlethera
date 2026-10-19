import { render } from '@testing-library/react';
import { App } from '../app/App';
import { createAppStores } from '../app/bootstrap';
import type { Clock } from '../game/clock';
import { MemoryRepository } from '../persistence/memoryRepository';
import type { SaveRepository } from '../persistence/repository';
import { createInitialState } from '../game/state';
import { StoreProvider } from '../state/StoreProvider';

/**
 * Renders the whole app over an in-memory save, once the save is loaded. Without a save, the player has just chosen to
 * train on their own; `fresh` opens the app for the very first time, on the welcome screen.
 */
export async function renderApp(opts: { initial?: unknown; repo?: SaveRepository; clock?: Clock; fresh?: boolean } = {}) {
  const initial = opts.initial ?? (opts.fresh ? undefined : { ...createInitialState(), mode: 'solo' });
  const repo = opts.repo ?? new MemoryRepository(initial);
  const stores = createAppStores({ repo, clock: opts.clock });
  await stores.save.getState().init();
  render(
    <StoreProvider value={stores}>
      <App />
    </StoreProvider>,
  );
  return { stores, repo };
}
