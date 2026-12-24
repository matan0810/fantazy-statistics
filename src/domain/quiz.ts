import type { League, Player } from '../../shared/types';
import { career } from './stats';
import { teamNames, type NamedEntry } from './teamNames';

export interface Question {
  /** The team name asked about, in the season it did best. */
  entry: NamedEntry;
  answer: Player;
  /** Four players, the answer among them. */
  options: Player[];
}

export const QUESTIONS = 10;
const OPTIONS = 4;
/** No round is mostly about the two who played the most. */
const PER_PLAYER = 2;

type Random = () => number;

function shuffled<T>(items: readonly T[], random: Random): T[] {
  return items
    .map((item) => ({ item, at: random() }))
    .sort((a, b) => a.at - b.at)
    .map(({ item }) => item);
}

/** Team names that belong to one player and do not give the player away. */
export function askable(league: League): { entry: NamedEntry; answer: Player }[] {
  const all = league.players.flatMap((answer) =>
    teamNames(career(league, answer).history).map((entry) => ({ entry, answer })),
  );
  const owners = new Map<string, number>();
  for (const { entry } of all) {
    const key = entry.team.toLowerCase();
    owners.set(key, (owners.get(key) ?? 0) + 1);
  }
  return all.filter(({ entry, answer }) => {
    const team = entry.team.toLowerCase();
    return (
      owners.get(team) === 1 &&
      !Object.values(answer.name).some((name) => team.includes(name.toLowerCase()))
    );
  });
}

/** A round of "whose team is it?": other names every time. */
export function quiz(league: League, random: Random = Math.random): Question[] {
  const pool = shuffled(askable(league), random);
  // Someone new, with no season yet, would be an answer nobody could believe.
  const known = league.players.filter((p) => league.results.some((r) => r.player === p.id));
  const asked = new Map<number, number>();
  const spread = pool.filter(({ answer }) => {
    const count = (asked.get(answer.id) ?? 0) + 1;
    asked.set(answer.id, count);
    return count <= PER_PLAYER;
  });
  // A small league fills the round with the names left over.
  const rest = pool.filter((q) => !spread.includes(q));
  return shuffled([...spread, ...rest].slice(0, QUESTIONS), random).map(({ entry, answer }) => {
    const others = shuffled(
      known.filter((p) => p.id !== answer.id),
      random,
    );
    return {
      entry,
      answer,
      options: shuffled([answer, ...others.slice(0, OPTIONS - 1)], random),
    };
  });
}
