import { render } from '@testing-library/react';
import { App } from '../app/App';
import { createAppStores } from '../app/bootstrap';
import type { Clock } from '../game/clock';
import { MemoryRepository } from '../persistence/memoryRepository';
import type { SaveRepository } from '../persistence/repository';
import { StoreProvider } from '../state/StoreProvider';

/** Renders the whole app over an in-memory save, once the save is loaded. */
export async function renderApp(opts: { initial?: unknown; repo?: SaveRepository; clock?: Clock } = {}) {
  const repo = opts.repo ?? new MemoryRepository(opts.initial);
  const stores = createAppStores({ repo, clock: opts.clock });
  await stores.save.getState().init();
  render(
    <StoreProvider value={stores}>
      <App />
    </StoreProvider>,
  );
  return { stores, repo };
}
