import { differences } from '../../../shared/correction';
import type { SeasonDoc } from '../../../shared/seasonDoc';
import { playerById } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { isolate } from '../../i18n/isolate';
import { useLeague } from '../../league';
import styles from '../Admin.module.css';

/** What one change did, value by value: whose, what, and both values. */
export function Differences({ before, after }: { before: SeasonDoc; after: SeasonDoc }) {
  const { t, name } = useI18n();
  const league = useLeague();
  const shown = (value: string | number | null) => (value === null ? '–' : isolate(String(value)));
  return (
    <ul className={styles.differences}>
      {differences(before, after).map(({ player, field, from, to }) => {
        const who = playerById(league, player);
        return (
          <li key={`${player} ${field}`}>
            {who && name(who)}, {t[field]}: {t.admin.fromTo(shown(from), shown(to))}
          </li>
        );
      })}
    </ul>
  );
}
