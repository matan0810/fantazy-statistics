import { describe, expect, it } from 'vitest';
import { corrected, differences, type Correction } from './correction';
import { parseLeague } from './parse';
import { seasonDoc, withSeason } from './seasonDoc';
import players from '../src/data/players.json';
import proofs from '../src/data/proofs.json';
import results from '../src/data/results.json';
import seasons from '../src/data/seasons.json';

const league = parseLeague({ players, seasons, results, proofs });
const doc = (id: number) => {
  const found = seasonDoc(league, id);
  if (!found) throw new Error(`No season ${id}`);
  return found;
};
// Champions League 25/26: Gabi 876, Matan 859, Nati 799.
const NATI: Correction = { player: 2, field: 'points', from: 799, to: 860 };

describe('a correction', () => {
  it('changes one value and moves the places after it', () => {
    const next = corrected(doc(22), NATI);
    if (!next) throw new Error('refused');
    expect(differences(doc(22), next)).toEqual([
      { player: 2, field: 'points', from: 799, to: 860 },
      { player: 2, field: 'rank', from: 3, to: 2 },
      { player: 4, field: 'rank', from: 2, to: 3 },
    ]);
    expect(() => withSeason(league, 22, next)).not.toThrow();
  });

  it('keeps the order of players who come out level', () => {
    const next = corrected(doc(22), { ...NATI, to: 859 });
    expect(next?.results.map((r) => r.player).slice(0, 3)).toEqual([1, 4, 2]);
  });

  it('of a name leaves everything else as it was', () => {
    const team = doc(22).results.find((r) => r.player === 2)?.team ?? '';
    const next = corrected(doc(22), { player: 2, field: 'team', from: team, to: 'Blue' });
    expect(next && differences(doc(22), next)).toEqual([
      { player: 2, field: 'team', from: team, to: 'Blue' },
    ]);
  });

  it.each<[string, Correction]>([
    ['over a value that is not there', { ...NATI, from: 798 }],
    ['to the same value', { ...NATI, to: 799 }],
    ['of someone who did not play', { ...NATI, player: 3 }],
    ['to points that are not a whole number', { ...NATI, to: 1.5 }],
    ['to points as text', { ...NATI, to: '860' }],
    ['to points below nothing', { ...NATI, to: -1 }],
    ['to too many points', { ...NATI, to: 100_001 }],
    ['to an empty name', { player: 2, field: 'team', from: 'Red & Gold', to: '' }],
    [
      'to a name with hidden marks',
      { player: 2, field: 'team', from: 'Red & Gold', to: 'a\u202e' },
    ],
    ['to an endless name', { player: 2, field: 'team', from: 'Red & Gold', to: 'x'.repeat(61) }],
  ])('is refused %s', (_, fix) => {
    expect(corrected(doc(22), fix)).toBeUndefined();
  });

  it('never fills in points that were lost', () => {
    const lost = league.seasons.find((s) => s.pointsLost);
    if (!lost) throw new Error('No such season');
    for (const { player } of doc(lost.id).results)
      expect(corrected(doc(lost.id), { player, field: 'points', from: 0, to: 5 })).toBeUndefined();
  });
});
