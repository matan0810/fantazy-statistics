import { useI18n } from '../i18n/context';
import { openCounted } from '../layout/openCounted';
import styles from './NoneCounted.module.css';

/** In place of figures when no competition is counted, with the way to choose one. */
export function NoneCounted() {
  const { t } = useI18n();
  return (
    <p className={styles.none}>
      {t.noCompetitions}{' '}
      <button type="button" onClick={openCounted}>
        {t.chooseCompetitions}
      </button>
    </p>
  );
}
