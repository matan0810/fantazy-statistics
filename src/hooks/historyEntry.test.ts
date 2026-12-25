import { describe, expect, it } from 'vitest';
import {
  entryOf,
  nextOrigin,
  NO_ORIGIN,
  originOf,
  peekOf,
  withEntry,
  withOrigin,
  withPeek,
} from './historyEntry';

describe('history entry', () => {
  it('reads only a string id', () => {
    expect(entryOf({ entry: 'a.1' })).toBe('a.1');
    expect(entryOf({ entry: 3 })).toBeNull();
    expect(entryOf(null)).toBeNull();
    expect(entryOf('entry')).toBeNull();
  });

  it('keeps what else the state holds', () => {
    expect(withEntry({ other: 1 }, 'b.2')).toEqual({ other: 1, entry: 'b.2' });
    expect(withEntry(null, 'c.3')).toEqual({ entry: 'c.3' });
    expect(entryOf(withPeek({ entry: 'd.4' }, '#/player/4'))).toBe('d.4');
  });

  it('reads what is peeked at', () => {
    expect(peekOf(withPeek(null, '#/player/4'))).toBe('#/player/4');
    expect(peekOf({ peek: 4 })).toBeNull();
    expect(peekOf(null)).toBeNull();
  });

  it('reads only a sound origin', () => {
    const origin = { hash: '#/records', steps: 2 };
    expect(originOf(withOrigin(null, origin))).toEqual(origin);
    expect(originOf({ origin: { hash: '#/', steps: -3 } })).toEqual({ hash: '#/', steps: 0 });
    for (const bad of [null, {}, { origin: 1 }, { origin: { hash: 1, steps: 1 } }])
      expect(originOf(bad)).toBeNull();
    expect(originOf({ origin: { hash: '#/', steps: 0.5 } })).toBeNull();
  });

  it('remembers the page before, and through a walk along the seasons where it began', () => {
    const first = nextOrigin({ hash: '#/player/4', origin: NO_ORIGIN }, false);
    expect(first).toEqual({ hash: '#/player/4', steps: 1 });
    const second = nextOrigin({ hash: '#/season/22', origin: first }, true);
    expect(second).toEqual({ hash: '#/player/4', steps: 2 });
    expect(nextOrigin({ hash: '#/season/22', origin: NO_ORIGIN }, true)).toEqual(NO_ORIGIN);
  });
});
