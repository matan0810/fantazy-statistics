import { lazy, Suspense, useState } from 'react';
import { useWho } from '../admin/role';
import { useI18n } from '../i18n/context';
import { LANGUAGES, type Language } from '../i18n/strings';
import {
  COLOURS,
  setColour,
  setLook,
  useColour,
  useLook,
  type Colour,
  type Look,
} from '../look/look';
import { Choice } from '../ui/Choice';
import { SiteLinks } from './settings/SiteLinks';
import { Unreachable } from './settings/Unreachable';
import styles from './Settings.module.css';

// Only whoever is signed in needs its code. With no connection, or in a page left open over a
// release, it does not come: that part says so, and the rest of the settings go on.
const Account = lazy(() => import('./settings/Account').catch(() => ({ default: Unreachable })));

/** What is each person's own to set on this device, what is about the site, and the account they signed in with. */
export function SettingsScreen() {
  const { t, language, setLanguage } = useI18n();
  const look = useLook();
  const colour = useColour();
  const { signedIn } = useWho();
  const [deleted, setDeleted] = useState(false);
  return (
    <main className={styles.page}>
      <h1>{t.settings.title}</h1>
      <section>
        <h2>{t.settings.display}</h2>
        <Choice<Language>
          label={t.language}
          value={language}
          options={LANGUAGES.map((value) => ({ value, label: t.languages[value], lang: value }))}
          onChange={setLanguage}
        />
        <Choice<Look>
          label={t.look}
          value={look}
          options={[
            { value: 'light', label: t.looks.light },
            { value: 'dark', label: t.looks.dark },
          ]}
          onChange={setLook}
        />
        <Choice<Colour>
          label={t.accent}
          value={colour}
          options={COLOURS.map((value) => ({
            value,
            label: t.accents[value],
            swatch: `var(--swatch-${value})`,
          }))}
          onChange={setColour}
        />
      </section>
      <section>
        <h2>{t.settings.site}</h2>
        <SiteLinks />
      </section>
      {signedIn && (
        <section>
          <h2>{t.settings.account}</h2>
          <Suspense>
            <Account onDeleted={() => setDeleted(true)} />
          </Suspense>
        </section>
      )}
      {deleted && !signedIn && (
        <section>
          <h2>{t.settings.account}</h2>
          <p className={styles.done} role="status">
            {t.settings.deleted}
          </p>
        </section>
      )}
    </main>
  );
}
