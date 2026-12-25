import type { CompetitionId } from '../../shared/types';
import type { HeroTrophy } from '../domain/heroSpots';
import { useLook, type Look } from '../look/look';

const pictures = import.meta.glob<string>('../assets/art/**/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

/** The pictures of a turn (art/spins.py): of a trophy alone, or of one in the hero picture. */
export const spinSheet = (look: Look, name: string) =>
  `${import.meta.env.BASE_URL}spins/${look}/${name}.webp`;

const FOLDER: Record<Look, string> = { dark: '', light: 'light/' };

function file(path: string): string {
  const src = pictures[`../assets/art/${path}.webp`];
  if (!src) throw new Error(`No picture ${path}`);
  return src;
}

const picture = (look: Look, name: string) => file(FOLDER[look] + name);

/** Where one trophy is seen in the hero picture. Both looks share the camera, and so these. */
const maskOf = (id: HeroTrophy) => ({
  wide: file(`mask/hero-${id}`),
  phone: file(`mask/hero-phone-${id}`),
});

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
    hero: {
      wide: picture(look, 'hero'),
      phone: picture(look, 'hero-phone'),
      mask: { euro: maskOf('euro'), ucl: maskOf('ucl'), 'world-cup': maskOf('world-cup') },
    },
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
