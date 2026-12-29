import type { Player, Season } from '../../../shared/types';
import { seasonLabel } from '../../domain/competitions';
import type { Milestone } from '../../domain/milestones';
import type { Progress, Shared } from '../../domain/progress';
import { routeHash } from '../../domain/routes';
import type { Strings } from '../../i18n/strings';
import type { RecordId } from './chapters';
import type { RecordCardData } from './recordCards';

/** The cards of whoever got better, came back, or fought for one point far from the title. */
export function progressCards(p: Progress, t: Strings, name: (p: Player) => string) {
  const label = (s: Season) =>
    `${t.competition[s.competition]} ${seasonLabel(s.year, s.competition)}`;
  const cards: RecordCardData[] = [];
  const jump = (id: RecordId, title: string, m: (Milestone & { kind: 'jump' }) | undefined) => {
    if (m)
      cards.push({
        id,
        label: title,
        player: m.placing.player,
        value: `+${m.value}%`,
        signed: true,
        sub: `${label(m.placing.season)} · ${t.jumpValue(m.from, m.to)}`,
        href: routeHash({ name: 'season', id: m.placing.season.id }),
      });
  };
  const count = (id: RecordId, title: string, shared: Shared | undefined, sub: string) => {
    const [player, ...others] = shared?.players ?? [];
    if (shared && player)
      cards.push({
        id,
        label: title,
        player,
        others,
        value: String(shared.value),
        signed: false,
        sub,
        href: routeHash({ name: 'player', id: player.id }),
      });
  };
  jump('latest-jump', t.latestJump, p.latestJump);
  // The same jump twice would say nothing.
  if (p.biggestJump !== p.latestJump) jump('biggest-jump', t.biggestJump, p.biggestJump);
  count('jumps', t.mostJumps, p.mostJumps, t.mostJumpsValue);
  count('bests', t.mostBests, p.mostBests, t.mostBestsValue);
  if (p.comeback) {
    const { placing, value } = p.comeback;
    cards.push({
      id: 'comeback',
      label: t.comeback,
      player: placing.player,
      value: String(value),
      signed: false,
      sub: `${label(placing.season)} · ${t.comebackValue(value)}`,
      href: routeHash({ name: 'season', id: placing.season.id }),
    });
  }
  if (p.battle) {
    const { ahead, behind, value } = p.battle;
    cards.push({
      id: 'battle',
      label: t.battle,
      player: ahead.player,
      value: value === 0 ? t.tie : `+${value}`,
      signed: value !== 0,
      sub: `${label(ahead.season)} · ${t.battleValue(ahead.result.rank ?? 0, name(behind.player))}`,
      href: routeHash({ name: 'season', id: ahead.season.id }),
    });
  }
  return cards;
}
