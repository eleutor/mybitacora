import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { applyStoredLanguage } from './lib/i18n';
import { applyStoredTheme } from './lib/settings';
import './styles.css';

applyStoredLanguage();
applyStoredTheme();

// Ask the browser to keep our local data (notes, audios, photos) instead of evicting it.
if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
  void navigator.storage.persist().catch(() => {});
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
