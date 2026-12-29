import type { RankLine, RankPoint } from '../domain/rankChart';

/** The result whose details are shown. */
export interface Probe {
  line: RankLine;
  point: RankPoint;
  /** Chosen, and so it stays when the mouse leaves. */
  pinned: boolean;
}
