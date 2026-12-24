import type { CompetitionId } from '../../shared/types';
import { useLook, type Look } from '../look/look';

const pictures = import.meta.glob<string>('../assets/art/**/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

const FOLDER: Record<Look, string> = { dark: '', light: 'light/' };

function picture(look: Look, name: string): string {
  const src = pictures[`../assets/art/${FOLDER[look]}${name}.webp`];
  if (!src) throw new Error(`No ${look} picture named ${name}`);
  return src;
}

/**
 * The rendered pictures (see art/README.md), once per look: the dark ones are drawn on the
 * page's own black, the light ones on nothing, with a shadow of their own.
 */
function artOf(look: Look) {
  const each = <T>(make: (id: CompetitionId) => T): Record<CompetitionId, T> => ({
    ucl: make('ucl'),
    'world-cup': make('world-cup'),
    euro: make('euro'),
    'ligat-haal': make('ligat-haal'),
  });
  return {
    hero: { wide: picture(look, 'hero'), phone: picture(look, 'hero-phone') },
    trophy: each((id) => picture(look, `trophy-${id}`)),
    /** The medal for second (silver) and third place (bronze): the trophy in relief. */
    placeMedal: each((id) => ({
      2: picture(look, `medal-${id}-2`),
      3: picture(look, `medal-${id}-3`),
    })),
    /** The trophy on the first of three marble blocks, and the two medals on the others. */
    podium: each((id) => picture(look, `podium-${id}`)),
  };
}

export const ART: Record<Look, ReturnType<typeof artOf>> = {
  light: artOf('light'),
  dark: artOf('dark'),
};

export const useArt = () => ART[useLook()];

const medals = import.meta.glob<string>('../assets/medals/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

/** The player's enamel medal, `src/assets/medals/<id>.webp`; undefined for a new player. */
export function medalOf(playerId: number): string | undefined {
  return medals[`../assets/medals/${playerId}.webp`];
}
