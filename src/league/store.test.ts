import { describe, expect, it, vi } from 'vitest';
import players from '../data/players.json';
import proofs from '../data/proofs.json';
import results from '../data/results.json';
import seasons from '../data/seasons.json';
import { parseLeagueDoc } from '../../shared/leagueDoc';
import { createLeagueStore } from './store';

/** The league at a revision, its first player renamed so each copy is told apart. */
const doc = (revision: number, first = 'Gabi') => ({
  revision,
  players: players.map((p, i) => (i ? p : { ...p, name: { ...p.name, en: first } })),
  seasons,
  results,
  proofs,
});

function device({
  saved = null,
  answer,
  builtIn = 1,
}: { saved?: unknown; answer?: unknown; builtIn?: number } = {}) {
  let text = saved === null ? null : typeof saved === 'string' ? saved : JSON.stringify(saved);
  const store = createLeagueStore({
    builtIn: parseLeagueDoc(doc(builtIn, 'Built in')),
    load: async () => {
      if (answer === undefined) throw new Error('offline');
      return answer;
    },
    read: () => text,
    write: (next) => (text = next),
  });
  return { store, first: () => store.league().players[0]?.name.en, saved: () => text };
}

describe('the league a device shows', () => {
  it('is the built-in one on a first visit with no connection', async () => {
    const { store, first } = device();
    expect(first()).toBe('Built in');
    await store.refresh();
    expect(first()).toBe('Built in');
  });

  it('is the saved copy at once, and with no connection', async () => {
    const { store, first } = device({ saved: doc(3, 'Saved') });
    expect(first()).toBe('Saved');
    await store.refresh();
    expect(first()).toBe('Saved');
  });

  it('is the built-in one when a release brought a newer one than was saved', () => {
    expect(device({ saved: doc(3, 'Saved'), builtIn: 4 }).first()).toBe('Built in');
  });

  it('follows the server, tells the screens once and keeps the answer', async () => {
    const { store, first, saved } = device({ saved: doc(3, 'Saved'), answer: doc(4, 'New') });
    const told = vi.fn();
    store.subscribe(told);
    await store.refresh();
    expect(first()).toBe('New');
    expect(told).toHaveBeenCalledTimes(1);
    expect(JSON.parse(saved() ?? '')).toEqual(doc(4, 'New'));
    await store.refresh();
    expect(told).toHaveBeenCalledTimes(1);
  });

  it('does not redraw a first visit when the server has what is built in', async () => {
    const { store, saved } = device({ answer: doc(1, 'Built in') });
    const told = vi.fn();
    store.subscribe(told);
    await store.refresh();
    expect(told).not.toHaveBeenCalled();
    expect(saved()).not.toBeNull();
  });

  it('puts right a saved copy that was changed by hand, even with a high revision', async () => {
    const { store, first } = device({ saved: doc(999, 'Forged'), answer: doc(4, 'Real') });
    await store.refresh();
    expect(first()).toBe('Real');
  });

  it.each<[string, unknown]>([
    ['not JSON', '{'],
    ['markup', '"<img src=x onerror=alert(1)>"'],
    ['no revision', { ...doc(3), revision: undefined }],
    ['an empty league', { revision: 3, players: [], seasons: [], results: [], proofs: {} }],
    ['a proof elsewhere', { ...doc(3), proofs: { 1: ['https://evil.test/x.png'] } }],
  ])('refuses %s, saved or sent', async (_, bad) => {
    expect(device({ saved: bad }).first()).toBe('Built in');
    const sent = device({ saved: doc(3, 'Saved'), answer: bad });
    await sent.store.refresh();
    expect(sent.first()).toBe('Saved');
  });

  it('keeps what a release brought while the server is still behind it', async () => {
    const { store, first } = device({ answer: doc(3, 'Behind'), builtIn: 4 });
    await store.refresh();
    expect(first()).toBe('Built in');
    const changed = device({ saved: doc(99, 'Changed'), answer: doc(3, 'Behind'), builtIn: 4 });
    await changed.store.refresh();
    expect(changed.first()).toBe('Built in');
  });

  it('works where nothing can be stored', async () => {
    const no = () => {
      throw new Error('denied');
    };
    const store = createLeagueStore({
      builtIn: parseLeagueDoc(doc(1)),
      load: async () => doc(2, 'New'),
      read: no,
      write: no,
    });
    await store.refresh();
    expect(store.league().players[0]?.name.en).toBe('New');
  });
});
