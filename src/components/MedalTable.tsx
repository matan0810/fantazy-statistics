import { routeHash } from '../domain/routes';
import type { Career } from '../domain/stats';
import { goTo } from '../hooks/useRoute';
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

/** Ranked players with their medals. A row opens the player's page. */
export function MedalTable({ rows }: { rows: Career[] }) {
  const { t, name } = useI18n();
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
      <tbody>
        {rows.map((row, i) => {
          const href = routeHash({ name: 'player', id: row.player.id });
          return (
            <tr key={row.player.id} className={`${styles.row} lit`} onClick={() => goTo(href)}>
              <td>
                <RankBadge rank={i + 1} />
              </td>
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
