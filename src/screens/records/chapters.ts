import type { RecordCardData } from './recordCards';

/** Every record card has one place on the page: the opening, a feature or a chapter. */
const HERO = 'titles';
const FEATURES = ['rivalry', 'leap'];
export const CHAPTERS = {
  leaders: ['streak', 'podiums', 'average', 'form', 'seasons'],
  margins: ['closest', 'heartbreak', 'seconds', 'thirds', 'without-title', 'biggest'],
  stories: ['above-champion', 'steadiest', 'wait', 'loyal'],
} as const;
export type ChapterId = keyof typeof CHAPTERS;

/** Lays the cards out; a record nobody holds (few competitions chosen) is left out. */
export function arrange(cards: RecordCardData[]) {
  const pick = (ids: readonly string[]) =>
    ids.flatMap((id) => cards.find((c) => c.id === id) ?? []);
  const chapter = (id: ChapterId) => ({ id, cards: pick(CHAPTERS[id]) });
  return {
    hero: cards.find((c) => c.id === HERO),
    features: pick(FEATURES),
    chapters: [chapter('leaders'), chapter('margins'), chapter('stories')],
  };
}
