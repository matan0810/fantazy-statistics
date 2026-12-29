import { useSyncExternalStore } from 'react';
import { askOpen } from '../server';
import { createNews } from './store';

export const siteNews = createNews(() => askOpen('/site'));

export const useSiteMessage = () => useSyncExternalStore(siteNews.subscribe, siteNews.message);
