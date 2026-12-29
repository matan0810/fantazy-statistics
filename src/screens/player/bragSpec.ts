import { career, records, ALL_COMPETITIONS } from '../../domain/stats';
import { feats } from '../../domain/feats';
import { teamNames } from '../../domain/teamNames';
import { stories } from '../../domain/stories';
import type { League, Player } from '../../../shared/types';
import type { BragSpec } from '../../export/bragCard';
import type { Language, Strings } from '../../i18n/strings';
import { ART } from '../../ui/art';
import { medalOf } from '../../ui/enamel';
import type { RecordId } from '../records/chapters';
import { recordCards, type RecordCardData } from '../records/recordCards';
import { storyCards } from '../records/storyCards';

/** Records in the order they are worth showing off; the sad ones are nobody's business. */
const WORTH: readonly RecordId[] = [
  'titles',
  'streak',
  'form',
  'biggest',
  'leap',
  'above-champion',
  'without-title',
  'rivalry',
  'steadiest',
  'seasons',
  'loyal',
  'seconds',
  'thirds',
];

/** Records whose figure says it all. */
const PLAIN = new Set<RecordId>(['titles', 'seasons', 'seconds', 'thirds']);

/** The best record a player holds, over every competition. */
export function bestRecord(
  league: League,
  player: Player,
  t: Strings,
  name: (p: Player) => string,
): RecordCardData | undefined {
  const cards = [
    ...recordCards(records(league, ALL_COMPETITIONS), feats(league, ALL_COMPETITIONS), t, name),
    ...storyCards(stories(league, ALL_COMPETITIONS), t, name),
  ].filter((card) => card.player.id === player.id);
  return WORTH.flatMap((id) => cards.find((card) => card.id === id) ?? [])[0];
}

export function bragSpec(
  league: League,
  player: Player,
  t: Strings,
  name: (p: Player) => string,
  language: Language,
): BragSpec {
  const c = career(league, player);
  const record = bestRecord(league, player, t, name);
  // the card is always the dark gallery, whatever the visitor's look
  const { trophy, placeMedal } = ART.dark;
  const pictures = c.history.flatMap(({ season, result: { rank } }) => {
    if (c.titles > 0) return rank === 1 ? [trophy[season.competition]] : [];
    return rank === 2 || rank === 3 ? [placeMedal[season.competition][rank]] : [];
  });
  return {
    brand: t.brand,
    name: name(player),
    color: player.color,
    medal: medalOf(player),
    pictures,
    waiting: t.noTrophies,
    // Nobody shows off three zeros: before a first podium the card tells what there is.
    counts: c.podiums
      ? [
          { place: 1, value: c.titles, label: t.titles },
          { place: 2, value: c.seconds, label: t.seconds },
          { place: 3, value: c.thirds, label: t.thirds },
        ]
      : [
          { place: null, value: c.appearances, label: t.seasons },
          { place: null, value: c.bestRank ?? 0, label: t.bestPlace },
          { place: null, value: teamNames(c.history).length, label: t.teamCount },
        ],
    record: record
      ? {
          label: `${record.label}: \u2066${record.value}\u2069`,
          value: PLAIN.has(record.id) ? '' : record.sub,
        }
      : null,
    rtl: language === 'he',
  };
}
