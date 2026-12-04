import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { AccessibilityProvider } from './context/AccessibilityContext.jsx';
import './styles/global.css';

const container = document.getElementById('root');
const root = createRoot(container);

root.render(
  <LanguageProvider>
    <AccessibilityProvider>
      <App />
    </AccessibilityProvider>
  </LanguageProvider>
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* Offline caching is optional; the app still works online. */
    });
  });
}

/* The app uses HashRouter, so the static skip link must focus the main region
   directly instead of changing the route hash. */
const skipLink = document.querySelector('.skip-link');
skipLink?.addEventListener('click', (event) => {
  event.preventDefault();
  const main = document.getElementById('bloom-main');
  if (!main) return;
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: 'start' });
});
