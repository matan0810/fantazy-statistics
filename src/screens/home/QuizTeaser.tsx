import { useState } from 'react';
import { quiz } from '../../domain/quiz';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { ButtonLink } from '../../ui/Button';
import styles from './QuizTeaser.module.css';

/** The way into the quiz: one real team name, another every visit, and the question. */
export function QuizTeaser() {
  const { t } = useI18n();
  const league = useLeague();
  const [team] = useState(() => quiz(league)[0]?.entry.team);
  if (!team) return null;
  return (
    <section className={styles.teaser} aria-labelledby="quiz-title">
      <h2 className={styles.title} id="quiz-title">
        {t.quizTitle}
      </h2>
      <p className={styles.team} dir="auto">
        {team}
      </p>
      <p className={styles.hint}>{t.quizHint}</p>
      <ButtonLink variant="primary" href="#/quiz">
        {t.quizStart}
      </ButtonLink>
    </section>
  );
}
