import { useState } from 'react';
import type { MedalName } from '../../shared/medals';
import type { Player } from '../../shared/types';
import type { PlayerSaved } from '../admin/api';
import { leagueStore } from '../league';

/** A player's medal and colour while they are being chosen, and saving them. */
export function useLookChoice(
  player: Player,
  save: (medal: MedalName, colour: string) => Promise<PlayerSaved>,
  /** What went wrong, in words. */
  explain: (error: unknown) => string,
  onSaved: () => void,
) {
  const [medal, setMedal] = useState<MedalName | null>(player.medal);
  const [colour, setColour] = useState(player.color);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!medal) return;
    setBusy(true);
    try {
      const saved = await save(medal, colour);
      await leagueStore.reach(saved.revision);
      onSaved();
    } catch (error) {
      setProblem(explain(error));
      // Someone else has it by now: the choice shows only what is still free.
      await leagueStore.refresh();
      setBusy(false);
    }
  };
  return {
    problem,
    busy,
    changed: medal !== null && (medal !== player.medal || colour !== player.color),
    send: () => void send(),
    /** Back to what the player wears now. */
    reset: () => {
      setProblem(null);
      setMedal(player.medal);
      setColour(player.color);
    },
    picker: {
      player,
      medal,
      colour,
      onMedal: (next: MedalName) => {
        setProblem(null);
        setMedal(next);
      },
      onColour: (next: string) => {
        setProblem(null);
        setColour(next);
      },
    },
  };
}
