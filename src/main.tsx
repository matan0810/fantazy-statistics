import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { isMissing } from './domain/routes';
import { LanguageProvider } from './i18n/LanguageProvider';
import { leagueStore } from './league';
import { siteNews } from './news';
import { sendError } from './report/sendError';
import { serviceWorkerUrl } from './security/scriptUrl';
import './styles/global.css';
import './styles/interaction.css';
import { ErrorBoundary } from './ui/ErrorBoundary';

// What no screen caught. What one did comes from the ErrorBoundary.
window.addEventListener('error', (e) => sendError(e.error));
window.addEventListener('unhandledrejection', (e) => sendError(e.reason));

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

const show = () =>
  createRoot(root).render(
    <StrictMode>
      <LanguageProvider>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </LanguageProvider>
    </StrictMode>,
  );

const latest = leagueStore.refresh();
void siteNews.refresh();
// The page opens at once with the copy it has. Only the address of a season entered since
// waits for the server, a moment: the old copy would send it home.
const PATIENCE_MS = 4000;
if (isMissing(window.location.hash, leagueStore.league()))
  void Promise.race([latest, new Promise((done) => setTimeout(done, PATIENCE_MS))]).then(show);
else show();

// An installed site stays open for days: coming back to it looks for new results and a new message.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  void leagueStore.refresh();
  void siteNews.refresh();
});

// Offline copy and "install from the browser" (no install button: the browser offers it).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const url = serviceWorkerUrl(import.meta.env.BASE_URL);
    // One overload per kind of address, so each branch picks its own.
    (typeof url === 'string'
      ? navigator.serviceWorker.register(url)
      : navigator.serviceWorker.register(url)
    ).catch(() => undefined);
  });
}
