import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { isTauri } from '@tauri-apps/api/core';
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

// Installable web/PWA version: register the offline service worker. The desktop
// WebView loads bundled assets and does not use a service worker.
if (import.meta.env.PROD && !isTauri() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('No se pudo registrar el service worker:', err);
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
