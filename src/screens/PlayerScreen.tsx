import { useMemo, useState } from 'react';
import { RankLines } from '../charts/RankLines';
import { seasonLabel } from '../domain/competitions';
import { routeHash } from '../domain/routes';
import { career as careerOf, playerById, rankChart } from '../domain/stats';
import type { CompetitionId } from '../../shared/types';
import { replaceAddress } from '../hooks/useRoute';
import { useLeague } from '../league';
import { useI18n } from '../i18n/context';
import { isolate } from '../i18n/isolate';
import { CompetitionTag, MetalDot, RankBadge } from '../ui/Badges';
import { Button } from '../ui/Button';
import { Go } from '../ui/Go';
import { Medal } from '../ui/Medal';
import { Section } from '../ui/Section';
import { Segmented } from '../ui/Segmented';
import { HeadToHead } from './player/HeadToHead';
import { TeamNames } from './player/TeamNames';
import { TrophyCase } from './player/TrophyCase';
import styles from './Player.module.css';

const HISTORY_PREVIEW = 8;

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
  const [showAll, setShowAll] = useState(false);
  if (!player || !c) return null;

  const rate = c.appearances ? Math.round((c.podiums / c.appearances) * 100) : 0;
  const first = c.history.at(-1)?.season;
  const career = c.byCompetition.find((cc) => cc.competition === picked) ?? c.byCompetition[0];
  if (!career) return null;
  const medals = [
    { rank: 1, count: c.titles, label: t.titles },
    { rank: 2, count: c.seconds, label: t.seconds },
    { rank: 3, count: c.thirds, label: t.thirds },
  ] as const;

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.id}>
          <Medal player={player} size={132} />
          <div>
            <h1 className={styles.name}>{name(player)}</h1>
            {first && (
              <p className={styles.since}>
                {t.memberSince(seasonLabel(first.year, first.competition))}
              </p>
            )}
          </div>
        </div>
        <div className={styles.record}>
          <dl className={styles.totals}>
            {medals.map((m) => (
              <div key={m.rank}>
                <dd className="num">{m.count}</dd>
                <dt>
                  <MetalDot rank={m.rank} />
                  {m.label}
                </dt>
              </div>
            ))}
            <div>
              <dd className="num">{c.appearances}</dd>
              <dt>{t.seasons}</dt>
            </div>
          </dl>
          {c.podiums > 0 && <p className={styles.since}>{t.podiumShare(c.podiums, rate)}</p>}
        </div>
      </header>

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
        <ul className={styles.history}>
          {(showAll ? c.history : c.history.slice(0, HISTORY_PREVIEW)).map((h) => (
            <li key={h.season.id}>
              <a
                className={`${styles.entry} lit`}
                href={routeHash({ name: 'season', id: h.season.id })}
              >
                <RankBadge rank={h.result.rank} />
                <span className={styles.entryMain}>
                  <span className={styles.entryTitle}>
                    <CompetitionTag id={h.season.competition} />
                    <span className="num">{seasonLabel(h.season.year, h.season.competition)}</span>
                  </span>
                  <span className={styles.entryTeam}>
                    {isolate(h.result.team ?? t.noTeamName)}, {t.ofField(h.field)}
                  </span>
                </span>
                <span
                  className={`${styles.entryPoints} num ${h.result.points === null ? styles.faint : ''}`}
                >
                  {h.result.points ?? '—'}
                </span>
                <Go />
              </a>
            </li>
          ))}
        </ul>
        {c.history.length > HISTORY_PREVIEW && (
          <div className={styles.more}>
            <Button onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
              {showAll ? t.showFewer : t.showAllSeasons(c.history.length)}
            </Button>
          </div>
        )}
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
