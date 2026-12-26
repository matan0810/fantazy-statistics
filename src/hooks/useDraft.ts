import { useRef, useState } from 'react';
import { isObject } from '../../shared/parse';
import { sameSeason, seasonDoc } from '../../shared/seasonDoc';
import type { League } from '../../shared/types';
import { draftOf, newDraft, parseDraft, type Draft } from '../admin/draft';
import { latestSeason } from '../domain/stats';
import { readStored } from './storage';
import { SAVED } from '../saved';

const keyOf = (id: number | null) => `${SAVED.draft}:${id ?? 'new'}`;

const read = (id: number | null, league: League) => {
  try {
    return readStored(localStorage.getItem(keyOf(id)), null, (raw) => {
      const draft = isObject(raw) ? parseDraft(raw.draft, league) : undefined;
      return isObject(raw) && draft ? { draft, base: JSON.stringify(raw.base) } : undefined;
    });
  } catch {
    return null;
  }
};

export const hasDraft = (id: number | null, league: League) => read(id, league) !== null;

/**
 * The season being typed, kept on the device at every key: a phone may close the page while
 * its owner looks up a result in another app. `outdated` when the season itself was changed
 * after the typing began, so publishing would undo that change without a word.
 */
export function useDraft(league: League, id: number | null) {
  const now = id === null ? null : seasonDoc(league, id);
  const fresh = () => ({
    draft: now
      ? draftOf(league, now)
      : newDraft(league, 'ucl', (latestSeason(league, 'ucl')?.year ?? 2025) + 1),
    base: JSON.stringify(now),
  });
  const [kept] = useState(() => read(id, league));
  const [{ draft, base }, setState] = useState(kept ?? fresh);
  const [touched, setTouched] = useState(kept !== null);

  // A screenshot that was sent joins what was typed while it was on its way, not before.
  const latest = useRef(draft);

  const forget = () => {
    try {
      localStorage.removeItem(keyOf(id));
    } catch {
      // It was never kept.
    }
  };
  return {
    draft,
    touched,
    outdated: !sameSeason(JSON.parse(base), now),
    change: (step: (from: Draft) => Partial<Draft>) => {
      const next = { ...latest.current, ...step(latest.current) };
      latest.current = next;
      setState({ draft: next, base });
      setTouched(true);
      try {
        localStorage.setItem(keyOf(id), JSON.stringify({ draft: next, base: JSON.parse(base) }));
      } catch {
        // Keeping it is best-effort: it is on the screen.
      }
    },
    startOver: () => {
      forget();
      setTouched(false);
      const next = fresh();
      latest.current = next.draft;
      setState(next);
    },
    forget,
  };
}
