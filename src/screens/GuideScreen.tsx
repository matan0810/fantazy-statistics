import type { Route } from '../domain/routes';
import { routeHash } from '../domain/routes';
import { useI18n } from '../i18n/context';
import { Row, Rows } from '../ui/Row';
import styles from './Guide.module.css';

/** What a new visitor would not find alone: five steps, each leading to its screen, then questions. */
export function GuideScreen() {
  const { t } = useI18n();
  const steps: [Route, { title: string; text: string }][] = [
    [{ name: 'home' }, t.guide.home],
    [{ name: 'seasons' }, t.guide.seasons],
    [{ name: 'players' }, t.guide.players],
    [{ name: 'records' }, t.guide.records],
    [{ name: 'settings' }, t.guide.settings],
  ];
  return (
    <main className={styles.page}>
      <h1>{t.guide.title}</h1>
      <Rows>
        {steps.map(([route, { title, text }], i) => (
          <Row
            key={route.name}
            href={routeHash(route)}
            lead={<span className={`${styles.step} num`}>{i + 1}</span>}
            title={title}
            sub={text}
          />
        ))}
      </Rows>
      <section>
        <h2>{t.guide.questions}</h2>
        {t.guide.answers.map(([question, answer]) => (
          <details key={question} className={styles.question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
    </main>
  );
}
