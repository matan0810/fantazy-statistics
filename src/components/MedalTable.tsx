import { useRef } from 'react';
import { routeHash } from '../domain/routes';
import type { Career } from '../domain/stats';
import { goTo } from '../hooks/useRoute';
import { useRowMoves } from '../hooks/useRowMoves';
import { useI18n } from '../i18n/context';
import { MedalPips, MetalDot, RankBadge } from '../ui/Badges';
import { Go } from '../ui/Go';
import { Medal } from '../ui/Medal';
import styles from './MedalTable.module.css';

const MEDALS = [
  { key: 'titles', rank: 1 },
  { key: 'seconds', rank: 2 },
  { key: 'thirds', rank: 3 },
] as const;

interface Props {
  rows: Career[];
  /** The season's champion, when the table is one from the past: their row is lit. */
  champion?: number | undefined;
}

/**
 * Ranked players with their medals. A row opens the player's page, and slides to its new place
 * when the order changes. Whoever has yet to play a season is dimmed, with no rank.
 */
export function MedalTable({ rows, champion }: Props) {
  const { t, name } = useI18n();
  const body = useRef<HTMLTableSectionElement>(null);
  useRowMoves(body, rows.map((r) => r.player.id).join());
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">
            <span className="visually-hidden">{t.rank}</span>
          </th>
          <th scope="col">{t.player}</th>
          {MEDALS.map((m) => (
            <th key={m.key} scope="col" title={t[m.key]}>
              <MetalDot rank={m.rank} size={12} />
              <span className="visually-hidden">{t[m.key]}</span>
            </th>
          ))}
          <th scope="col" className={styles.hideSmall}>
            {t.seasons}
          </th>
          <td className={styles.go} />
        </tr>
      </thead>
      <tbody ref={body}>
        {rows.map((row, i) => {
          const href = routeHash({ name: 'player', id: row.player.id });
          return (
            <tr
              key={row.player.id}
              data-id={row.player.id}
              className={`${styles.row} lit`}
              data-champion={row.player.id === champion ? '' : undefined}
              data-waiting={row.appearances === 0 ? '' : undefined}
              onClick={() => goTo(href)}
            >
              <td>{row.appearances > 0 && <RankBadge rank={i + 1} />}</td>
              <td>
                <a className={styles.who} href={href} aria-label={t.openPlayer(name(row.player))}>
                  <Medal player={row.player} size={52} />
                  <span className={styles.name}>{name(row.player)}</span>
                  <span className={styles.pips}>
                    <MedalPips titles={row.titles} seconds={row.seconds} thirds={row.thirds} />
                  </span>
                </a>
              </td>
              {MEDALS.map((m) => (
                <td key={m.key} className={`${styles.count} num`}>
                  {row[m.key] || <span className={styles.none}>–</span>}
                </td>
              ))}
              <td className={`${styles.hideSmall} ${styles.seasons} num`}>{row.appearances}</td>
              <td className={styles.go}>
                <Go />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
