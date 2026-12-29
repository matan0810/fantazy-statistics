import { routeHash } from '../domain/routes';
import { medalTable } from '../domain/career';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { Row } from '../ui/Row';
import { Rows } from '../ui/Rows';
import { PlayerGrid } from './players/PlayerGrid';
import styles from './Room.module.css';

/** Everyone by their medal, and under them the ways to set them against each other. */
export function PlayersScreen() {
  const { t } = useI18n();
  const table = medalTable(useLeague());
  const [first, second] = table;
  return (
    <main className={styles.list}>
      <h1 className={styles.title}>{t.nav.players}</h1>
      <p className={styles.note}>{t.playersNote}</p>
      <PlayerGrid table={table} />
      <Rows>
        {first && second && (
          <Row
            href={routeHash({ name: 'duel', ids: [first.player.id, second.player.id] })}
            title={t.duelTitle}
            sub={t.duelHint}
          />
        )}
        <Row href={routeHash({ name: 'lines' })} title={t.linesTitle} sub={t.linesShort} />
        <Row href={routeHash({ name: 'quiz' })} title={t.quizTitle} sub={t.quizShort} />
      </Rows>
    </main>
  );
}
