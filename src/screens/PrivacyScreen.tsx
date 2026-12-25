import { lazy, Suspense, useState } from 'react';
import { readToken } from '../admin/token';
import { useI18n } from '../i18n/context';
import styles from './Admin.module.css';

// Only whoever is signed in needs its code.
const DeleteAccount = lazy(() => import('./admin/DeleteAccount'));

/** What the site keeps about anyone, for how long, and how it is deleted. */
export function PrivacyScreen() {
  const { t } = useI18n();
  const [token] = useState(readToken);
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t.privacy.title}</h1>
      {t.privacy.parts.map(({ title, text }) => (
        <section key={title} className={styles.block}>
          <h2>{title}</h2>
          <p>{text}</p>
        </section>
      ))}
      {token && (
        <Suspense>
          <DeleteAccount token={token} />
        </Suspense>
      )}
    </main>
  );
}
