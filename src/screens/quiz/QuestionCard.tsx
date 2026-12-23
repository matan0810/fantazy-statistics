import { useEffect, useRef, useState } from 'react';
import { seasonLabel } from '../../domain/competitions';
import type { Question } from '../../domain/quiz';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Medal } from '../../ui/Medal';
import styles from './QuestionCard.module.css';

interface Props {
  question: Question;
  number: number;
  of: number;
  onAnswer: (right: boolean) => void;
  onNext: () => void;
}

/** One team name and four players. The answer shows at once, with the season it is from. */
export function QuestionCard({ question, number, of, onAnswer, onNext }: Props) {
  const { t, name } = useI18n();
  const { entry, answer, options } = question;
  const [picked, setPicked] = useState<number | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const answered = picked !== null;
  const { season, result } = entry;

  // Enter goes on to the next question, without the mouse and without scrolling the page.
  useEffect(() => {
    if (answered) next.current?.focus({ preventScroll: true });
  }, [answered]);

  const pick = (id: number) => {
    if (answered) return;
    setPicked(id);
    onAnswer(id === answer.id);
  };
  const stateOf = (id: number) => {
    if (!answered) return undefined;
    if (id === answer.id) return 'right';
    return id === picked ? 'wrong' : 'rest';
  };

  return (
    <div className={styles.card}>
      <p className={`${styles.count} num`}>{t.quizCount(number, of)}</p>
      <p className={styles.team} dir="auto">
        {entry.team}
      </p>
      <div className={styles.options}>
        {options.map((player) => (
          <button
            key={player.id}
            type="button"
            className={`${styles.option} ${answered ? '' : 'lit'}`}
            data-state={stateOf(player.id)}
            aria-disabled={answered}
            onClick={() => pick(player.id)}
          >
            <Medal player={player} size={72} />
            {name(player)}
          </button>
        ))}
      </div>
      <div className={styles.after} role="status">
        {answered && (
          <>
            <p className={styles.verdict}>
              {picked === answer.id ? t.quizRight : t.quizWrong(name(answer))}
            </p>
            <p className={styles.where}>
              {t.competition[season.competition]} {seasonLabel(season.year, season.competition)}
              {result.rank !== null && `, ${t.rankValue(result.rank)}`}
            </p>
          </>
        )}
      </div>
      <Button
        ref={next}
        variant="primary"
        className={styles.next}
        data-ready={answered ? '' : undefined}
        disabled={!answered}
        onClick={onNext}
      >
        {number === of ? t.quizFinish : t.quizNext}
      </Button>
    </div>
  );
}
