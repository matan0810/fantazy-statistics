import { useI18n } from '../i18n/context';
import logo from '../assets/logo.webp';
import styles from './Header.module.css';

/** The logo, a temple with the trophy in it, and the site's name. */
export function Logo() {
  const { t } = useI18n();
  return (
    <span className={styles.wordmark}>
      <img className={styles.mark} src={logo} width={50} height={50} alt="" />
      <span className={styles.name}>{t.brand}</span>
    </span>
  );
}
