import heroPhone from '../assets/art/hero-phone.webp';
import hero from '../assets/art/hero.webp';
import bronzeUcl from '../assets/art/medal-ucl-3.webp';
import silverUcl from '../assets/art/medal-ucl-2.webp';
import bronzeWorldCup from '../assets/art/medal-world-cup-3.webp';
import silverWorldCup from '../assets/art/medal-world-cup-2.webp';
import bronzeEuro from '../assets/art/medal-euro-3.webp';
import silverEuro from '../assets/art/medal-euro-2.webp';
import bronzeLeague from '../assets/art/medal-ligat-haal-3.webp';
import silverLeague from '../assets/art/medal-ligat-haal-2.webp';
import podiumEuro from '../assets/art/podium-euro.webp';
import podiumLeague from '../assets/art/podium-ligat-haal.webp';
import podiumUcl from '../assets/art/podium-ucl.webp';
import podiumWorldCup from '../assets/art/podium-world-cup.webp';
import trophyEuro from '../assets/art/trophy-euro.webp';
import trophyLeague from '../assets/art/trophy-ligat-haal.webp';
import trophyUcl from '../assets/art/trophy-ucl.webp';
import trophyWorldCup from '../assets/art/trophy-world-cup.webp';
import type { CompetitionId } from '../../shared/types';

/** The rendered pictures (see art/README.md). Each is drawn on the page's own black. */
export const HERO = { wide: hero, phone: heroPhone };

export const TROPHY: Record<CompetitionId, string> = {
  ucl: trophyUcl,
  'world-cup': trophyWorldCup,
  euro: trophyEuro,
  'ligat-haal': trophyLeague,
};

/** The medal for second (silver) and third place (bronze): the trophy in relief. */
export const PLACE_MEDAL: Record<CompetitionId, Record<2 | 3, string>> = {
  ucl: { 2: silverUcl, 3: bronzeUcl },
  'world-cup': { 2: silverWorldCup, 3: bronzeWorldCup },
  euro: { 2: silverEuro, 3: bronzeEuro },
  'ligat-haal': { 2: silverLeague, 3: bronzeLeague },
};

/** The trophy on the first of three marble blocks, and the two medals on the others. */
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
