import { useId, useState } from 'react';
import type { CompetitionId } from '../../shared/types';
import { COMPETITIONS } from '../domain/competitions';
import { useI18n } from '../i18n/context';
import { countedText } from '../i18n/counted';
import { DownIcon } from '../ui/icons';
import styles from './CompetitionFilter.module.css';

interface Props {
  active: readonly CompetitionId[];
  onToggle: (id: CompetitionId) => void;
}

/** One line that says which competitions are counted. Pressed, it opens to change them. */
export function CompetitionFilter({ active, onToggle }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={styles.filter}>
      <button
        type="button"
        className={styles.line}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span>{t.filterLabel}</span>
        <span className={styles.value}>
          {countedText(active, t)}
          <DownIcon />
        </span>
      </button>
      <div
        className={styles.choices}
        id={id}
        role="group"
        aria-label={t.filterLabel}
        hidden={!open}
      >
        {COMPETITIONS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={styles.choice}
            aria-pressed={active.includes(c.id)}
            onClick={() => onToggle(c.id)}
          >
            {t.competition[c.id]}
          </button>
        ))}
      </div>
    </div>
  );
}
