import { COMPETITIONS } from '../../domain/competitions';
import { useCompetitionFilter } from '../../hooks/useCompetitionFilter';
import { useI18n } from '../../i18n/context';
import lines from '../../ui/Lines.module.css';
import styles from '../Settings.module.css';

/** Which competitions the medal table at home and the records count: chosen here, once. */
export function Counted() {
  const { t } = useI18n();
  const { active, toggle } = useCompetitionFilter();
  return (
    <section>
      <h2 id="counted">{t.filterLabel}</h2>
      <div role="group" aria-labelledby="counted" aria-describedby="counted-where">
        {COMPETITIONS.map(({ id }) => (
          <label key={id} className={`${lines.row} ${styles.check}`}>
            {t.competition[id]}
            <input type="checkbox" checked={active.includes(id)} onChange={() => toggle(id)} />
          </label>
        ))}
      </div>
      <p id="counted-where" className={lines.note}>
        {t.filterWhere}
      </p>
    </section>
  );
}
