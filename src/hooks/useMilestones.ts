import { useMemo } from 'react';
import { milestones, type Milestone } from '../domain/milestones';
import { useLeague } from '../league';

/** A player's milestones by season, in the order the seasons ended. */
export function useMilestones(playerId: number): Map<number, Milestone[]> {
  const league = useLeague();
  return useMemo(() => {
    const own = new Map<number, Milestone[]>();
    for (const m of milestones(league))
      if (m.placing.player.id === playerId) {
        const { id } = m.placing.season;
        own.set(id, [...(own.get(id) ?? []), m]);
      }
    return own;
  }, [league, playerId]);
}
