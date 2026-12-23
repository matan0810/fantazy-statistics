import { useI18n } from '../i18n/context';
import { Button } from '../ui/Button';
import styles from './Admin.module.css';

/** In place of a screen whose file could not be loaded. */
export function NoConnection() {
  const { t } = useI18n();
  return (
    <main className={styles.page}>
      <p role="alert">{t.admin.errors.offline}</p>
      <Button onClick={() => window.location.reload()}>{t.admin.retry}</Button>
    </main>
  );
}
