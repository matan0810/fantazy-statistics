import { useRef, useState } from 'react';
import { sameSeason, seasonDoc } from '../../shared/seasonDoc';
import type { League } from '../../shared/types';
import { draftOf, newDraft, parseKept, type Draft, type KeptDraft } from '../admin/draft';
import { MAIN_COMPETITION } from '../domain/competitions';
import { latestSeason } from '../domain/stats';
import { SAVED } from '../saved';
import { drop, keep, load } from '../storage';

const keyOf = (id: number | null) => `${SAVED.draft}:${id ?? 'new'}`;

const read = (id: number | null, league: League) =>
  load<KeptDraft | null>(keyOf(id), null, (raw) => parseKept(raw, league));

export const hasDraft = (id: number | null, league: League) => read(id, league) !== null;

/**
 * The season being typed, kept on the device at every key: a phone may close the page while
 * its owner looks up a result in another app. `outdated` when the season itself was changed
 * after the typing began, so publishing would undo that change without a word.
 */
export function useDraft(league: League, id: number | null) {
  const now = id === null ? null : seasonDoc(league, id);
  const fresh = (): KeptDraft => ({
    draft: now
      ? draftOf(league, now)
      : newDraft(
          league,
          MAIN_COMPETITION,
          (latestSeason(league, MAIN_COMPETITION)?.year ?? 2025) + 1,
        ),
    base: now,
  });
  const [kept] = useState(() => read(id, league));
  const [{ draft, base }, setState] = useState(kept ?? fresh);
  const [touched, setTouched] = useState(kept !== null);

  // A screenshot that was sent joins what was typed while it was on its way, not before.
  const latest = useRef(draft);

  const forget = () => drop(keyOf(id));
  return {
    draft,
    touched,
    outdated: !sameSeason(base, now),
    change: (step: (from: Draft) => Partial<Draft>) => {
      const next = { draft: { ...latest.current, ...step(latest.current) }, base };
      latest.current = next.draft;
      setState(next);
      setTouched(true);
      keep(keyOf(id), next);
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
