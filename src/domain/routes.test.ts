import { describe, expect, it } from 'vitest';
import { league } from './league';
import { isMissing, parseRoute, roomOf, routeHash, seasonShown, type Route } from './routes';

describe('routes', () => {
  it.each<[string, Route]>([
    ['', { name: 'home' }],
    ['#/', { name: 'home' }],
    ['#/season/12', { name: 'season', id: 12 }],
    ['#/player/4', { name: 'player', id: 4 }],
    ['#/player/4/euro', { name: 'player', id: 4, view: 'euro' }],
    ['#/player/4/rivals', { name: 'player', id: 4, view: 'rivals' }],
    ['#/player/9/trophies', { name: 'player', id: 9, view: 'trophies' }],
    ['#/seasons', { name: 'seasons' }],
    ['#/seasons/euro', { name: 'seasons', competition: 'euro' }],
    ['#/seasons/ucl/21', { name: 'seasons', competition: 'ucl', id: 21 }],
    ['#/seasons/euro/21', { name: 'seasons', competition: 'euro' }],
    ['#/seasons/<svg onload=alert(1)>', { name: 'seasons' }],
    ['#/players', { name: 'players' }],
    ['#/lines/ucl', { name: 'lines', competition: 'ucl' }],
    ['#/about', { name: 'about' }],
    ['#/how-to-use', { name: 'how-to-use' }],
    ['#/records/stories', { name: 'records', chapter: 'stories' }],
    ['#/records/constructor', { name: 'records' }],
    ['#/player/4/nba', { name: 'player', id: 4 }],
    ['#/records', { name: 'records' }],
    ['#/stats', { name: 'records' }],
    ['#/season/999', { name: 'home' }],
    ['#/player/abc', { name: 'home' }],
    ['#/duel/4/2', { name: 'duel', ids: [4, 2] }],
    ['#/duel/4/4', { name: 'home' }],
    ['#/duel/4', { name: 'home' }],
    ['#/duel/4/999', { name: 'home' }],
    ['#/duel/4/<svg onload=alert(1)>', { name: 'home' }],
    ['#/quiz', { name: 'quiz' }],
    ['#/privacy', { name: 'about' }],
    ['#/admin', { name: 'admin' }],
    ['#/admin/new', { name: 'admin', edit: 'new' }],
    ['#/admin/players', { name: 'admin', edit: 'players' }],
    ['#/my-medal', { name: 'my-medal' }],
    ['#/settings', { name: 'settings' }],
    [`#/join/2/${'a'.repeat(43)}`, { name: 'join', id: 2, code: 'a'.repeat(43) }],
    [`#/join/group/${'a'.repeat(43)}`, { name: 'join-group', code: 'a'.repeat(43) }],
    ['#/join/group/short', { name: 'home' }],
    ['#/join/2/<svg onload=alert(1)>', { name: 'home' }],
    ['#/join/2', { name: 'home' }],
    ['#/admin/12', { name: 'admin', edit: 12 }],
    ['#/admin/999', { name: 'admin' }],
    ['#/admin/<svg onload=alert(1)>', { name: 'admin' }],
    [`#/signed-in/${'a'.repeat(43)}`, { name: 'signed-in', end: 'a'.repeat(43) }],
    ['#/signed-in/expired', { name: 'signed-in', end: 'expired' }],
    ['#/signed-in/<svg onload=alert(1)>', { name: 'home' }],
    ['#/signed-in', { name: 'home' }],
    ['#/nowhere', { name: 'home' }],
    ['#/season/<img src=x onerror=alert(1)>', { name: 'home' }],
    ['#/season/12abc', { name: 'home' }],
    ['#/season/1e1', { name: 'home' }],
    ['#/season/-4', { name: 'home' }],
    ['#/player/javascript:alert(1)', { name: 'home' }],
    ['#/player/4/__proto__', { name: 'player', id: 4 }],
    ['#/player/4/constructor', { name: 'player', id: 4 }],
  ])('%s', (hash, route) => {
    expect(parseRoute(hash, league)).toEqual(route);
  });

  it('knows an address of something newer than this copy from a wrong one', () => {
    expect(isMissing('#/season/999', league)).toBe(true);
    expect(isMissing('#/player/999/euro', league)).toBe(true);
    expect(isMissing('#/duel/4/999', league)).toBe(true);
    expect(isMissing(`#/join/999/${'a'.repeat(43)}`, league)).toBe(true);
    // The competition is there and its season is not: the address is half of what it says.
    expect(isMissing('#/seasons/ucl/999', league)).toBe(true);
    expect(isMissing('#/admin/999', league)).toBe(true);
    for (const hash of [
      ...['', '#/', '#/season/12', '#/season/abc', '#/nowhere', '#/season/1e9', '#/duel/4/4'],
      ...[
        '#/seasons/ucl/21',
        '#/seasons/ucl/21?x',
        '#/seasons/nba/999',
        '#/player/4/x',
        '#/admin/12',
      ],
    ])
      expect(isMissing(hash, league)).toBe(false);
  });

  it('shows the season an address says, or the newest of the competition', () => {
    const shown = (hash: string) => seasonShown(parseRoute(hash, league), league)?.id;
    expect(shown('#/season/12')).toBe(12);
    expect(shown('#/seasons/ucl/21')).toBe(21);
    expect(shown('#/seasons/ucl')).toBe(22);
    expect(shown('#/seasons')).toBe(22);
    expect(shown('#/player/4')).toBeUndefined();
  });

  it('round-trips every route', () => {
    const all: Route[] = [
      { name: 'home' },
      { name: 'records' },
      { name: 'records', chapter: 'margins' },
      { name: 'seasons' },
      { name: 'seasons', competition: 'world-cup' },
      { name: 'players' },
      { name: 'lines' },
      { name: 'lines', competition: 'euro' },
      { name: 'about' },
      { name: 'how-to-use' },
      { name: 'quiz' },
      { name: 'duel', ids: [9, 1] },
      { name: 'season', id: 1 },
      { name: 'player', id: 9 },
      { name: 'my-medal' },
      { name: 'settings' },
      { name: 'admin', edit: 'players' },
      { name: 'join', id: 9, code: 'a'.repeat(43) },
      { name: 'join-group', code: 'a'.repeat(43) },
      { name: 'player', id: 9, view: 'ligat-haal' },
      { name: 'player', id: 9, view: 'seasons' },
    ];
    for (const r of all) expect(parseRoute(routeHash(r), league)).toEqual(r);
  });

  it('puts every screen of the league in one of the four rooms', () => {
    const room = (hash: string) => roomOf(parseRoute(hash, league));
    expect(['#/', '#/seasons/euro', '#/season/3'].map(room)).toEqual([
      'home',
      'seasons',
      'seasons',
    ]);
    for (const hash of ['#/players', '#/player/4', '#/duel/4/2', '#/lines', '#/quiz'])
      expect(room(hash)).toBe('players');
    expect(room('#/records/stories')).toBe('records');
    expect(room('#/admin')).toBeUndefined();
  });
});
