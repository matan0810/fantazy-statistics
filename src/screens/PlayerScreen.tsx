import { useMemo, useState } from 'react';
import { RankLines } from '../charts/RankLines';
import { routeHash } from '../domain/routes';
import { career as careerOf, playerById, rankChart } from '../domain/stats';
import type { CompetitionId } from '../../shared/types';
import { replaceAddress } from '../hooks/useRoute';
import { useLeague } from '../league';
import { useI18n } from '../i18n/context';
import { Medal } from '../ui/Medal';
import { Section } from '../ui/Section';
import { Segmented } from '../ui/Segmented';
import { HeadToHead } from './player/HeadToHead';
import { History } from './player/History';
import { Newcomer } from './player/Newcomer';
import { PlayerHead } from './player/PlayerHead';
import { TeamNames } from './player/TeamNames';
import { TrophyCase } from './player/TrophyCase';
import styles from './Player.module.css';

interface Props {
  id: number;
  /** The competition to open the career on, from the address. */
  competition?: CompetitionId;
}

export function PlayerScreen({ id, competition: fromAddress }: Props) {
  const { t, name } = useI18n();
  const league = useLeague();
  const player = playerById(league, id);
  const c = useMemo(() => (player ? careerOf(league, player) : null), [league, player]);
  const [picked, setPicked] = useState<CompetitionId>(fromAddress ?? 'ucl');
  // A tab writes itself into the address without a navigation, so the view can be shared.
  const pick = (competition: CompetitionId) => {
    setPicked(competition);
    replaceAddress(routeHash({ name: 'player', id, competition }));
  };
  if (!player || !c) return null;

  const career = c.byCompetition.find((cc) => cc.competition === picked) ?? c.byCompetition[0];
  if (!career)
    return (
      <main className={styles.page}>
        <Newcomer player={player} />
      </main>
    );

  return (
    <main className={styles.page}>
      <PlayerHead career={c} />

      <Section title={t.trophyCabinet} hint={t.trophyHint} id="trophies">
        <TrophyCase history={c.history} />
      </Section>

      <Section title={t.teamNames} hint={t.teamNamesHint} id="names">
        <TeamNames history={c.history} />
      </Section>

      <Section title={t.career} hint={t.careerHint} id="career">
        <div className={styles.career}>
          <Segmented
            label={t.pickCompetition}
            value={career.competition}
            onChange={pick}
            options={c.byCompetition.map((cc) => ({
              value: cc.competition,
              label: t.competition[cc.competition],
            }))}
          />
          <div className={`${styles.careerStats} num`}>
            <span>
              <b>{career.appearances}</b> {t.seasons}
            </span>
            <span>
              <b className={career.titles ? styles.gold : undefined}>{career.titles}</b> {t.titles}
            </span>
            <span>
              <b>{career.podiums}</b> {t.podiums}
            </span>
            {career.average !== null && (
              <span>
                <b>{career.average}</b> {t.average}
              </span>
            )}
            {career.best !== null && (
              <span>
                <b>{career.best}</b> {t.best}
              </span>
            )}
          </div>
          <RankLines chart={rankChart(league, career.competition)} focus={player.id} />
        </div>
      </Section>

      <Section title={t.headToHead} hint={t.headToHeadHint} id="head-to-head">
        <HeadToHead playerId={player.id} />
      </Section>

      <Section title={t.history} id="history">
        <History history={c.history} />
      </Section>

      <Section title={t.otherPlayers} id="others">
        <div className={styles.others}>
          {league.players
            .filter((p) => p.id !== player.id)
            .map((p) => (
              <a key={p.id} className={styles.other} href={routeHash({ name: 'player', id: p.id })}>
                <Medal player={p} size={36} />
                {name(p)}
              </a>
            ))}
        </div>
      </Section>
    </main>
  );
}
