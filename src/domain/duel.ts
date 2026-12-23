import type { League, Season } from '../../shared/types';
import { standings, type Placing } from './stats';
import { timeline } from './timeline';

export interface Encounter {
  season: Season;
  /** The two players' places, in the order asked for. */
  places: [Placing, Placing];
  /** Which of the two finished higher. */
  winner: 0 | 1;
  /** Points between them, when the season's points are known. */
  gap: number | null;
}

export interface DuelSide {
  /** Seasons finished above the other. */
  wins: number;
  /** Titles won in seasons both played. */
  titles: number;
  /** Most seasons in a row above the other. */
  streak: number;
  /** The season finished furthest above the other. */
  biggest: Encounter | undefined;
}

export interface Duel {
  /** Newest first. */
  encounters: Encounter[];
  sides: [DuelSide, DuelSide];
}

function side(encounters: Encounter[], who: 0 | 1): DuelSide {
  let run = 0;
  let streak = 0;
  let biggest: Encounter | undefined;
  for (const e of encounters) {
    run = e.winner === who ? run + 1 : 0;
    streak = Math.max(streak, run);
    if (e.winner === who && (e.gap ?? 0) > (biggest?.gap ?? 0)) biggest = e;
  }
  return {
    wins: encounters.filter((e) => e.winner === who).length,
    titles: encounters.filter((e) => e.places[who].result.rank === 1).length,
    streak,
    biggest,
  };
}

/** Two players against each other: every season in which both have a known place. */
export function duel(league: League, first: number, second: number): Duel {
  const encounters = timeline(league).flatMap((season): Encounter[] => {
    const table = standings(league, season);
    const a = table.find((p) => p.player.id === first);
    const b = table.find((p) => p.player.id === second);
    if (a?.result.rank == null || b?.result.rank == null) return [];
    const [x, y] = [a.result.points, b.result.points];
    return [
      {
        season,
        places: [a, b],
        winner: a.result.rank < b.result.rank ? 0 : 1,
        gap: x === null || y === null ? null : Math.abs(x - y),
      },
    ];
  });
  return {
    sides: [side(encounters, 0), side(encounters, 1)],
    encounters: encounters.reverse(),
  };
}
