import type { CSSProperties } from 'react';
import { headToHead } from '../../domain/headToHead';
import { routeHash } from '../../domain/routes';
import { useLeague } from '../../league';
import { useI18n } from '../../i18n/context';
import { Go } from '../../ui/Go';
import { Medal } from '../../ui/Medal';
import { useTint } from '../../look/tint';
import styles from './HeadToHead.module.css';

/** How a player fared against each rival: seasons above, seasons below, as one split rule. */
export function HeadToHead({ playerId }: { playerId: number }) {
  const { t, name } = useI18n();
  const tint = useTint();
  const league = useLeague();
  const meetings = headToHead(league, playerId);
  return (
    <>
      <p className={styles.hint}>{t.rivalsHint}</p>
      <ul className={styles.list}>
        {meetings.map(({ rival, above, below }) => {
          const share = above / (above + below);
          return (
            <li key={rival.id}>
              <a
                className={`${styles.row} lit`}
                href={routeHash({ name: 'duel', ids: [playerId, rival.id] })}
                style={{ '--share': share, '--color': tint(rival.color) } as CSSProperties}
              >
                <Medal player={rival} size={50} />
                <span className={styles.name}>{t.against(name(rival))}</span>
                <span className={`${styles.score} num`}>
                  <span className={styles.above}>{above}</span>
                  <span className={styles.dash}>-</span>
                  <span>{below}</span>
                </span>
                <Go />
                <span className={styles.bar} aria-hidden="true" />
                <span className="visually-hidden">
                  {t.above} {above}, {t.below} {below}, {t.together} {above + below}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}
