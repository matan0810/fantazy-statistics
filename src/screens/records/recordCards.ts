import { routeHash } from '../../domain/routes';
import type { Feats } from '../../domain/feats';
import type { Records } from '../../domain/records';
import type { CompetitionId, Player } from '../../../shared/types';
import type { Strings } from '../../i18n/strings';
import { seasonTitle } from '../../i18n/seasonTitle';
import type { RecordId } from './chapters';

export interface RecordCardData {
  id: RecordId;
  label: string;
  player: Player;
  /** Whoever shares it, on a tie. */
  others?: Player[];
  value: string;
  sub: string;
  href: string;
}

/**
 * The record cards, each linked where its story is told: a career record opens the
 * player (on the competition it was set in, when there is one), a title race opens the
 * season it was decided in.
 */
export function recordCards(
  r: Records,
  f: Feats,
  t: Strings,
  name: (p: Player) => string,
): RecordCardData[] {
  const comp = (id: CompetitionId) => t.competition[id];
  const player = (p: Player, view?: CompetitionId) =>
    routeHash(view ? { name: 'player', id: p.id, view } : { name: 'player', id: p.id });
  const cards: RecordCardData[] = [];

  if (r.mostTitles)
    cards.push({
      id: 'titles',
      label: t.mostTitles,
      player: r.mostTitles.player,
      value: String(r.mostTitles.value),
      sub: t.titleCount(r.mostTitles.value),
      href: player(r.mostTitles.player),
    });
  if (r.longestStreak)
    cards.push({
      id: 'streak',
      label: t.longestStreak,
      player: r.longestStreak.player,
      value: String(r.longestStreak.value),
      sub: t.streakValue(r.longestStreak.value, comp(r.longestStreak.competition)),
      href: player(r.longestStreak.player, r.longestStreak.competition),
    });
  if (f.mostSeconds)
    cards.push({
      id: 'seconds',
      label: t.mostSeconds,
      player: f.mostSeconds.player,
      value: String(f.mostSeconds.value),
      sub: t.secondsValue(f.mostSeconds.value),
      href: player(f.mostSeconds.player),
    });
  if (r.biggestWin) {
    const s = r.biggestWin.placing.season;
    const rival = r.biggestWin.runnerUp ? name(r.biggestWin.runnerUp.player) : '—';
    cards.push({
      id: 'biggest',
      label: t.biggestWin,
      player: r.biggestWin.placing.player,
      value: `+${r.biggestWin.value}%`,
      sub: `${seasonTitle(t, s)} · ${t.biggestValue(r.biggestWin.value, rival)}`,
      href: routeHash({ name: 'season', id: s.id }),
    });
  }
  if (f.biggestLeap) {
    const { placing, from, value } = f.biggestLeap;
    const s = placing.season;
    cards.push({
      id: 'leap',
      label: t.biggestLeap,
      player: placing.player,
      value: `+${value}`,
      sub: t.leapValue(seasonTitle(t, s), from, placing.result.rank ?? 0),
      href: routeHash({ name: 'season', id: s.id }),
    });
  }
  if (f.rivalry) {
    const { leader, rival, wins, losses } = f.rivalry;
    cards.push({
      id: 'rivalry',
      label: t.rivalry,
      player: leader,
      value: `${wins}-${losses}`,
      sub: t.rivalryValue(name(rival), wins + losses),
      href: routeHash({ name: 'duel', ids: [leader.id, rival.id] }),
    });
  }
  const [veteran, ...others] = r.mostSeasons?.players ?? [];
  if (r.mostSeasons && veteran)
    cards.push({
      id: 'seasons',
      label: t.mostSeasons,
      player: veteran,
      others,
      value: String(r.mostSeasons.value),
      sub: t.seasons,
      href: player(veteran),
    });
  return cards;
}
