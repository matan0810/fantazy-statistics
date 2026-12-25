import { useI18n } from '../i18n/context';
import logo from '../assets/logo.webp';
import styles from './Header.module.css';

/** The logo, the trophy in a laurel wreath, and the site's name. */
export function Logo() {
  const { t } = useI18n();
  return (
    <span className={styles.wordmark}>
      <img className={styles.mark} src={logo} width={58} height={58} alt="" />
      <span className={styles.name}>{t.brand}</span>
    </span>
  );
}
