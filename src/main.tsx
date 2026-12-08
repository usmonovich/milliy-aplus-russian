import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { flush, initStore } from './core/store';

// Service worker: offline use and installation. A newly installed worker means an
// update; the app shows a banner. Progress lives in IndexedDB + localStorage and
// survives updates (the service worker never stores user data).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) window.dispatchEvent(new Event('sw-update'));
        });
      });
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void reg.update().catch(() => undefined); });
    }).catch(() => undefined);
  });
}

window.addEventListener('apply-update', () => { void flush().then(() => location.reload()); });

// Hide the tab bar while the on-screen keyboard is open (touch devices).
if (matchMedia('(pointer: coarse)').matches) {
  const isField = (el: EventTarget | null) => el instanceof HTMLElement && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'file', 'button'].includes((el as HTMLInputElement).type)));
  document.addEventListener('focusin', (e) => { if (isField(e.target)) document.documentElement.classList.add('kb-open'); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!isField(document.activeElement)) document.documentElement.classList.remove('kb-open'); }, 50));
}

const t0 = performance.now();
initStore().then(() => {
  createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
  const splash = document.getElementById('splash');
  if (splash) {
    const wait = Math.max(0, 600 - (performance.now() - t0));
    setTimeout(() => { splash.style.opacity = '0'; setTimeout(() => splash.remove(), 400); }, wait);
  }
});
