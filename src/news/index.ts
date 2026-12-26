import { useSyncExternalStore } from 'react';
import { createNews } from './store';

const ANSWER_MS = 8000;

export const siteNews = createNews(async () => {
  const response = await fetch(`${__API_ORIGIN__}/site`, {
    credentials: 'omit',
    signal: AbortSignal.timeout(ANSWER_MS),
  });
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  return response.json();
});

export const useSiteMessage = () => useSyncExternalStore(siteNews.subscribe, siteNews.message);
