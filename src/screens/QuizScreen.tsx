import { useState } from 'react';
import { quiz } from '../domain/quiz';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useI18n } from '../i18n/context';
import { useLeague } from '../league';
import { QuestionCard } from './quiz/QuestionCard';
import { QuizResult } from './quiz/QuizResult';
import styles from './Quiz.module.css';

// Keys keep the site's first name, like every other saved choice.
const BEST_KEY = 'hall-of-fame:quiz-best';
const readBest = (v: unknown) =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 100 ? v : undefined;

/** "Whose team is it?": ten team names, each with four players to choose from. */
export function QuizScreen() {
  const { t } = useI18n();
  const league = useLeague();
  // A round is drawn once: a league that changes meanwhile must not swap the questions.
  const [round, setRound] = useState(() => quiz(league));
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [best, setBest] = useLocalStorage<number>(BEST_KEY, 0, readBest);
  const question = round[index];

  const next = () => {
    if (index + 1 === round.length && score > best) setBest(score);
    setIndex(index + 1);
  };
  const again = () => {
    setRound(quiz(league));
    setIndex(0);
    setScore(0);
  };

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t.quizTitle}</h1>
      {question ? (
        <QuestionCard
          key={index}
          question={question}
          number={index + 1}
          of={round.length}
          onAnswer={(right) => right && setScore(score + 1)}
          onNext={next}
        />
      ) : (
        <QuizResult score={score} of={round.length} best={best} onAgain={again} />
      )}
    </main>
  );
}
