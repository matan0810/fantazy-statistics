import { parseLeagueDoc, type LeagueDoc } from '../../shared/leagueDoc';
import type { League } from '../../shared/types';
import { signal } from '../signal';
import { readStored } from '../storage';

interface Parts {
  builtIn: LeagueDoc;
  /** Asks the server; rejects when it cannot be reached. */
  load: () => Promise<unknown>;
  /** The saved text, or null; and saving it. Either may throw (private mode, a full disk). */
  read: () => string | null;
  write: (text: string) => void;
}

/**
 * The league the site shows, from three places in turn: the copy saved on this device, or the
 * one built into the site when that is newer or nothing valid is saved, at once and with no
 * connection; then the server's, as soon as it answers. The server's wins over any saved
 * copy, so one that was tampered with lasts until the next answer at most.
 */
export function createLeagueStore({ builtIn, load, read, write }: Parts) {
  let saved: string | null = null;
  try {
    saved = read();
  } catch {
    // No storage: the built-in league.
  }
  const kept = readStored<LeagueDoc | null>(saved, null, parseLeagueDoc);
  const useKept = kept !== null && kept.revision >= builtIn.revision;
  let doc = useKept ? kept : builtIn;
  /** What is shown, as text; null for the built-in league, known by its revision alone. */
  let shown = useKept ? saved : null;
  let asking: Promise<void> | undefined;
  const changed = signal();

  const take = (raw: unknown) => {
    const next = parseLeagueDoc(raw);
    if (next.revision < builtIn.revision) {
      // A server not yet brought up to this release: what the site came with is newer.
      if (shown === null) return;
      shown = null;
      doc = builtIn;
      changed.tell();
      return;
    }
    const text = JSON.stringify(raw);
    if (text === shown) return;
    const same = shown === null && next.revision === doc.revision;
    shown = text;
    try {
      write(text);
    } catch {
      // Saving is best-effort: this visit still shows it.
    }
    if (same) return;
    doc = next;
    changed.tell();
  };

  /** Resolves when the server answered or could not; what is shown stays when it could not. */
  const refresh = (): Promise<void> =>
    (asking ??= load()
      .then(take)
      .catch(() => undefined)
      .finally(() => (asking = undefined)));

  /** After a change of our own: asks again if an answer on its way was from before it. */
  const reach = async (revision: number): Promise<void> => {
    for (let i = 0; i < 2 && doc.revision < revision; i++) await refresh();
  };

  return {
    league: (): League => doc.league,
    revision: () => doc.revision,
    subscribe: changed.subscribe,
    refresh,
    reach,
    /** Waits for a change of our own and for the league here to have it, or whatever refused it. */
    follow: async <Saved extends { revision: number }>(change: Promise<Saved>): Promise<Saved> => {
      try {
        const saved = await change;
        await reach(saved.revision);
        return saved;
      } catch (error) {
        await refresh();
        throw error;
      }
    },
  };
}
