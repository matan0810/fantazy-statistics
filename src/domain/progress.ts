import type { League, Player } from '../../shared/types';
import { milestones, type Milestone } from './milestones';
import { lastTop } from './numbers';
import { ALL_COMPETITIONS, standings, type CompetitionFilter, type Placing } from './stats';
import { timeline } from './timeline';

/** A figure and everyone who holds it: a tie hides no one. */
export interface Shared {
  players: Player[];
  value: number;
}

/** Whoever has the most, or undefined when nobody has any. */
export function most(players: Player[]): Shared | undefined {
  const count = new Map<Player, number>();
  for (const player of players) count.set(player, (count.get(player) ?? 0) + 1);
  const value = Math.max(0, ...count.values());
  return value > 0
    ? { value, players: [...count].filter(([, n]) => n === value).map(([player]) => player) }
    : undefined;
}

export interface Battle {
  ahead: Placing;
  behind: Placing;
  value: number;
}

export interface Progress {
  /** The jump of the latest season that had one. */
  latestJump: (Milestone & { kind: 'jump' }) | undefined;
  biggestJump: (Milestone & { kind: 'jump' }) | undefined;
  mostJumps: Shared | undefined;
  mostBests: Shared | undefined;
  /** The longest time away before playing again. */
  comeback: (Milestone & { kind: 'comeback' }) | undefined;
  /** The fewest points between two neighbours in a table, the race for the title aside. */
  battle: Battle | undefined;
}

export function progress(league: League, filter: CompetitionFilter = ALL_COMPETITIONS): Progress {
  const all = milestones(league).filter((m) => filter.has(m.placing.season.competition));
  const jumps = all.filter((m) => m.kind === 'jump');
  const greatest = <T extends { value: number }>(items: T[]) => lastTop(items, (m) => m.value);
  return {
    latestJump: jumps.at(-1),
    biggestJump: greatest(jumps),
    mostJumps: most(jumps.map((m) => m.placing.player)),
    mostBests: most(all.filter((m) => m.kind === 'best').map((m) => m.placing.player)),
    comeback: greatest(all.filter((m) => m.kind === 'comeback')),
    battle: battle(league, filter),
  };
}

function battle(league: League, filter: CompetitionFilter): Battle | undefined {
  let best: Battle | undefined;
  for (const season of timeline(league, filter)) {
    const table = standings(league, season).slice(1);
    table.forEach((ahead, i) => {
      const behind = table[i + 1];
      if (!behind || ahead.result.points === null || behind.result.points === null) return;
      const value = ahead.result.points - behind.result.points;
      if (!best || value <= best.value) best = { ahead, behind, value };
    });
  }
  return best;
}
