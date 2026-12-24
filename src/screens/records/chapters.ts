import { RECORD_CHAPTERS, type RecordChapterId } from '../../domain/routes';
import type { RecordCardData } from './recordCards';

/** Every record has one place on the page: the opening, or a chapter. */
const HERO = 'titles';
const CHAPTERS: Record<RecordChapterId, readonly string[]> = {
  leaders: ['streak', 'podiums', 'average', 'form', 'seasons'],
  margins: ['rivalry', 'closest', 'heartbreak', 'seconds', 'thirds', 'without-title', 'biggest'],
  stories: ['leap', 'above-champion', 'steadiest', 'wait', 'loyal'],
};

/** Lays the records out; one that nobody holds (few competitions chosen) is left out. */
export function arrange(cards: RecordCardData[]) {
  return {
    hero: cards.find((c) => c.id === HERO),
    chapters: RECORD_CHAPTERS.map((id) => ({
      id,
      cards: CHAPTERS[id].flatMap((card) => cards.find((c) => c.id === card) ?? []),
    })),
  };
}
