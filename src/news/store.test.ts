import { expect, it, vi } from 'vitest';
import { createNews } from './store';

it('follows the server, and keeps what it knows when there is no right answer', async () => {
  let answer: unknown = { message: { he: 'שלום', en: null } };
  const news = createNews(async () => {
    if (answer === 'down') throw new Error('down');
    return answer;
  });
  const told = vi.fn();
  news.subscribe(told);
  expect(news.message()).toBeNull();
  await news.refresh();
  await news.refresh();
  expect(news.message()).toEqual({ he: 'שלום', en: null });
  expect(told).toHaveBeenCalledTimes(1);
  for (answer of ['down', 'a page', {}, { message: { he: 7, en: null } }]) await news.refresh();
  expect(news.message()).toEqual({ he: 'שלום', en: null });
  answer = { message: null };
  await news.refresh();
  expect(news.message()).toBeNull();
});
