import { useMemo } from 'react';
import type { PlayerView } from '../domain/routes';
import { career as careerOf } from '../domain/career';
import { playerById } from '../domain/stats';
import { replaceRoute } from '../hooks/useRoute';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Segmented } from '../ui/Segmented';
import { HeadToHead } from './player/HeadToHead';
import { Newcomer } from './player/Newcomer';
import { PlayerHead } from './player/PlayerHead';
import { Seasons } from './player/Seasons';
import { TrophyCase } from './player/TrophyCase';
import styles from './Player.module.css';

/** Who a player is, and one tab at a time: their trophies, their seasons, their rivals. */
export function PlayerScreen({ id, view }: { id: number; view?: PlayerView }) {
  const { t } = useI18n();
  const league = useLeague();
  const player = playerById(league, id);
  const career = useMemo(() => (player ? careerOf(league, player) : null), [league, player]);
  if (!player || !career) return null;
  if (!career.appearances)
    return (
      <main className={styles.page}>
        <Newcomer player={player} />
      </main>
    );

  // An empty cabinet is no way to open a page.
  const first = career.podiums ? 'trophies' : 'seasons';
  const shown = view ?? first;
  // The seasons of one competition are the seasons tab too.
  const isTab = shown === 'trophies' || shown === 'seasons' || shown === 'rivals';
  const tab = isTab ? shown : 'seasons';
  const tabs = [
    { value: 'trophies', label: t.trophyCabinet },
    { value: 'seasons', label: t.playerSeasons },
    { value: 'rivals', label: t.playerRivals },
  ] as const;

  return (
    <main className={styles.page}>
      <PlayerHead career={career} />
      <Segmented
        label={t.playerTabs}
        value={tab}
        onChange={(next) =>
          replaceRoute(next === first ? { name: 'player', id } : { name: 'player', id, view: next })
        }
        options={tabs}
      />
      <section
        className={styles.tab}
        data-tab={tab}
        aria-label={tabs.find((x) => x.value === tab)?.label}
      >
        {tab === 'trophies' && <TrophyCase player={player} history={career.history} />}
        {tab === 'seasons' && (
          <Seasons career={career} {...(isTab ? {} : { competition: shown })} />
        )}
        {tab === 'rivals' && <HeadToHead playerId={player.id} />}
      </section>
    </main>
  );
}
