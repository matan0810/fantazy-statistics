import { lazy, Suspense, useState } from 'react';
import { readToken } from '../admin/token';
import { routeHash } from '../domain/routes';
import { useI18n } from '../i18n/context';
import type { Language } from '../i18n/strings';
import { setLook, useLook, type Look } from '../look/look';
import { Choice } from '../ui/Choice';
import lines from '../ui/Lines.module.css';
import styles from './Settings.module.css';

// Only whoever is signed in needs its code.
const Account = lazy(() => import('./settings/Account'));

// Each language is written in its own name, so whoever needs it can find it.
const LANGUAGES: Record<Language, string> = { he: 'עברית', en: 'English' };

/** What is each person's own to set on this device, and the account they signed in with. */
export function SettingsScreen() {
  const { t, language, setLanguage } = useI18n();
  const look = useLook();
  const [signedIn, setSignedIn] = useState(() => readToken() !== null);
  return (
    <main className={styles.page}>
      <h1>{t.settings.title}</h1>
      <section>
        <h2>{t.settings.display}</h2>
        <Choice<Look>
          label={t.look}
          value={look}
          options={[
            { value: 'light', label: t.looks.light },
            { value: 'dark', label: t.looks.dark },
          ]}
          onChange={setLook}
        />
        <Choice<Language>
          label={t.languageLabel}
          value={language}
          options={[
            { value: 'he', label: LANGUAGES.he },
            { value: 'en', label: LANGUAGES.en },
          ]}
          onChange={setLanguage}
        />
      </section>
      <section>
        <h2>{t.settings.account}</h2>
        {signedIn ? (
          <Suspense>
            <Account onLeave={() => setSignedIn(false)} />
          </Suspense>
        ) : (
          <a className={lines.row} href={routeHash({ name: 'my-medal' })}>
            {t.settings.signIn}
          </a>
        )}
      </section>
    </main>
  );
}
