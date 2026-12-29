import { useState } from 'react';
import type { MedalName } from '../../shared/medals';
import type { Player } from '../../shared/types';
import type { PlayerSaved } from '../admin/api';
import { leagueStore } from '../league';
import { useSending } from './useSending';

/** A player's medal and colour while they are being chosen, and saving them. */
export function useLookChoice(
  player: Player,
  save: (medal: MedalName, colour: string) => Promise<PlayerSaved>,
  onSaved: () => void,
) {
  const [medal, setMedal] = useState<MedalName | null>(player.medal);
  const [colour, setColour] = useState(player.color);
  const { busy, error, clear, send } = useSending();
  return {
    error,
    busy,
    changed: medal !== null && (medal !== player.medal || colour !== player.color),
    send: () => {
      if (medal) void send(() => leagueStore.follow(save(medal, colour)).then(onSaved));
    },
    /** Back to what the player wears now. */
    reset: () => {
      clear();
      setMedal(player.medal);
      setColour(player.color);
    },
    picker: {
      player,
      medal,
      colour,
      onMedal: (next: MedalName) => {
        clear();
        setMedal(next);
      },
      onColour: (next: string) => {
        clear();
        setColour(next);
      },
    },
  };
}
