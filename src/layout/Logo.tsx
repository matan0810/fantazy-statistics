import { useI18n } from '../i18n/context';
import { Emblem } from '../ui/Emblem';
import styles from './Header.module.css';

/** The mark and wordmark: the wreathed trophy and the site's name. */
export function Logo() {
  const { t } = useI18n();
  return (
    <span className={styles.wordmark}>
      <Emblem size={46} className={styles.mark} />
      <span className={styles.name}>{t.brand}</span>
    </span>
  );
}
