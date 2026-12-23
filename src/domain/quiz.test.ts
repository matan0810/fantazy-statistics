import { describe, expect, it } from 'vitest';
import { league } from './league';
import { askable, quiz, QUESTIONS } from './quiz';

/** The same "random" numbers every run (a linear congruential generator). */
const seeded = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

describe('whose team is it?', () => {
  it('asks ten different names, each with four different players and the owner among them', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const round = quiz(league, seeded(seed));
      expect(round).toHaveLength(QUESTIONS);
      expect(new Set(round.map((q) => q.entry.team)).size).toBe(QUESTIONS);
      for (const q of round) {
        expect(new Set(q.options.map((p) => p.id)).size).toBe(4);
        expect(q.options).toContain(q.answer);
        expect(q.entry.result.player).toBe(q.answer.id);
      }
    }
  });

  it('asks about a player twice at most, while there are enough players', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const ids = quiz(league, seeded(seed)).map((q) => q.answer.id);
      for (const id of ids) expect(ids.filter((x) => x === id).length).toBeLessThanOrEqual(2);
    }
  });

  it('never asks a name that says whose it is', () => {
    const names = askable(league).map((q) => q.entry.team);
    expect(names).toContain('FC Omelette');
    expect(names).not.toContain('Rotem FC');
    expect(names.length).toBeGreaterThan(60);
  });

  it('still makes a round in a league with few names', () => {
    const small = { ...league, results: league.results.filter((r) => r.season <= 2) };
    expect(quiz(small, seeded(7)).length).toBeGreaterThan(3);
  });
});
