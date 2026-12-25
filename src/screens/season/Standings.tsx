import { routeHash } from '../../domain/routes';
import type { Placing } from '../../domain/stats';
import { openPeek } from '../../hooks/usePeek';
import { useI18n } from '../../i18n/context';
import { isolate } from '../../i18n/isolate';
import { RankBadge } from '../../ui/Badges';
import { Go } from '../../ui/Go';
import { Medal } from '../../ui/Medal';
import styles from './Standings.module.css';
import { PeekLink } from '../../peek/PeekLink';

/** The final table. Each row opens the player's card. */
export function Standings({ table }: { table: Placing[] }) {
  const { t, name } = useI18n();
  return (
    <table className={styles.table}>
      <thead className="visually-hidden">
        <tr>
          <th scope="col">{t.rank}</th>
          <th scope="col">
            {t.player}, {t.team}
          </th>
          <th scope="col">{t.coach}</th>
          <th scope="col">{t.points}</th>
          <td className={styles.go} />
        </tr>
      </thead>
      <tbody>
        {table.map((p) => {
          const href = routeHash({ name: 'player', id: p.player.id });
          return (
            <tr
              key={p.player.id}
              className={`${styles.row} lit`}
              onClick={(e) => !e.defaultPrevented && openPeek(href)}
            >
              <td className={styles.rank}>
                <RankBadge rank={p.result.rank} />
              </td>
              <td>
                <PeekLink
                  className={styles.who}
                  href={href}
                  aria-label={t.openPlayer(name(p.player))}
                >
                  <Medal player={p.player} size={52} />
                  <span className={styles.whoText}>
                    <span className={styles.name}>{name(p.player)}</span>
                    <span className={styles.team}>{p.result.team ?? t.noTeamName}</span>
                    {p.result.coach && (
                      <span className={styles.coachInline}>
                        {t.coach}: {isolate(p.result.coach)}
                      </span>
                    )}
                  </span>
                </PeekLink>
              </td>
              <td className={styles.coach}>
                {p.result.coach && `${t.coach}: ${isolate(p.result.coach)}`}
              </td>
              <td className={`${styles.score} num`}>
                <span className={styles.points}>{p.result.points ?? '–'}</span>
                <span className={styles.gap}>
                  {p.gap !== null && <bdi dir="ltr">{p.gap === 0 ? '0' : `-${p.gap}`}</bdi>}
                </span>
              </td>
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
