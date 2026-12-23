import heroPhone from '../assets/art/hero-phone.webp';
import hero from '../assets/art/hero.webp';
import podiumEuro from '../assets/art/podium-euro.webp';
import podiumLeague from '../assets/art/podium-ligat-haal.webp';
import podiumUcl from '../assets/art/podium-ucl.webp';
import podiumWorldCup from '../assets/art/podium-world-cup.webp';
import trophyEuro from '../assets/art/trophy-euro.webp';
import trophyLeague from '../assets/art/trophy-ligat-haal.webp';
import trophyUcl from '../assets/art/trophy-ucl.webp';
import trophyWorldCup from '../assets/art/trophy-world-cup.webp';
import type { CompetitionId } from '../domain/types';

/** The rendered pictures (see art/README.md). Each is drawn on the page's own black. */
export const HERO = { wide: hero, phone: heroPhone };

export const TROPHY: Record<CompetitionId, string> = {
  ucl: trophyUcl,
  'world-cup': trophyWorldCup,
  euro: trophyEuro,
  'ligat-haal': trophyLeague,
};

/** Gold, silver and bronze of the competition's trophy on three marble blocks. */
export const PODIUM: Record<CompetitionId, string> = {
  ucl: podiumUcl,
  'world-cup': podiumWorldCup,
  euro: podiumEuro,
  'ligat-haal': podiumLeague,
};

const medals = import.meta.glob<string>('../assets/medals/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

/** The player's enamel medal, `src/assets/medals/<id>.webp`; undefined for a new player. */
export function medalOf(playerId: number): string | undefined {
  return medals[`../assets/medals/${playerId}.webp`];
}
