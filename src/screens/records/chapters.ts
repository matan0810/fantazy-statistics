import { RECORD_CHAPTERS, type RecordChapterId } from '../../domain/routes';
import type { RecordCardData } from './recordCards';

/** Every record has one place on the page. The podium is the last chapter, not the first. */
const CHAPTERS = {
  progress: ['latest-jump', 'biggest-jump', 'jumps', 'bests', 'leap', 'comeback'],
  margins: ['battle', 'rivalry', 'heartbreak', 'without-title'],
  stories: ['above-champion', 'steadiest', 'form', 'loyal', 'seasons'],
  leaders: ['titles', 'seconds', 'thirds', 'streak', 'biggest', 'wait'],
} as const satisfies Record<RecordChapterId, readonly string[]>;
export type RecordId = (typeof CHAPTERS)[RecordChapterId][number];

/** Lays the records out; one that nobody holds (few competitions chosen) is left out. */
export function arrange(cards: RecordCardData[]) {
  return RECORD_CHAPTERS.map((id) => ({
    id,
    cards: CHAPTERS[id].flatMap((card) => cards.find((c) => c.id === card) ?? []),
  }));
}
