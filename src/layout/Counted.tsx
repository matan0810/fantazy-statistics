import { COMPETITIONS } from '../domain/competitions';
import { useCompetitionFilter } from '../hooks/useCompetitionFilter';
import { useI18n } from '../i18n/context';
import { DownIcon } from '../ui/icons';
import styles from './SiteMenu.module.css';

interface Props {
  open: boolean;
  onToggle: (open: boolean) => void;
}

/** Which competitions the legends and the records count: a line of the menu that unfolds in place. */
export function Counted({ open, onToggle }: Props) {
  const { t } = useI18n();
  const { active, toggle } = useCompetitionFilter();
  return (
    <div className={styles.counted} data-open={open ? '' : undefined}>
      <button
        type="button"
        className={styles.page}
        aria-expanded={open}
        onClick={() => onToggle(!open)}
      >
        {t.filterLabel}
        <DownIcon />
      </button>
      {open && (
        <div role="group" aria-label={t.filterLabel} aria-describedby="counted-where">
          {COMPETITIONS.map(({ id }) => (
            <label key={id} className={styles.page}>
              {t.competition[id]}
              <input type="checkbox" checked={active.includes(id)} onChange={() => toggle(id)} />
            </label>
          ))}
          <p id="counted-where">{t.filterWhere}</p>
        </div>
      )}
    </div>
  );
}
