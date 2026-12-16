// Fredoka SemiBold only: titles ask for the default weight and get the nearest one there is, 600.
import '@fontsource/fredoka/600.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './ui/theme.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { createAppStores, repositoryFor } from './app/bootstrap';
import { dayKey } from './game/clock';
import { StoreProvider } from './state/StoreProvider';

const stores = createAppStores({ repo: repositoryFor(location.search, dayKey(Date.now())) });
void stores.save.getState().init();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider value={stores}>
      <App />
    </StoreProvider>
  </StrictMode>,
);
