import { useCallback, useState } from 'react';
import { shareText } from '../../export/download';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { ShareIcon } from '../../ui/icons';
import { Toast } from '../../ui/Toast';
import styles from './QuizResult.module.css';

interface Props {
  score: number;
  of: number;
  /** The best score on this device, this round included. */
  best: number;
  onAgain: () => void;
}

/** The end of a round: the score, a word about it, and sending it to the family. */
export function QuizResult({ score, of, best, onAgain }: Props) {
  const { t } = useI18n();
  const [toast, setToast] = useState<string | null>(null);
  const clear = useCallback(() => setToast(null), []);
  const share = async () => {
    const url = `${window.location.origin}${import.meta.env.BASE_URL}#/quiz`;
    const done = await shareText(t.quizShareText(score, of), url);
    if (done === 'copied') setToast(t.copied);
    if (done === 'failed') setToast(t.shareFailed);
  };
  const level = score >= of * 0.8 ? 'high' : score >= of * 0.5 ? 'middle' : 'low';
  return (
    <div className={styles.result} role="status">
      <p className={`${styles.score} num`} aria-hidden="true">
        {score}
      </p>
      <p className={styles.of}>{t.quizScore(score, of)}</p>
      <p className={styles.verdict}>{t.quizVerdict[level]}</p>
      {best > 0 && <p className={`${styles.best} num`}>{t.quizBest(best)}</p>}
      <div className={styles.actions}>
        <Button variant="primary" onClick={onAgain}>
          {t.quizAgain}
        </Button>
        <Button onClick={() => void share()}>
          <ShareIcon />
          {t.quizShare}
        </Button>
      </div>
      <Toast message={toast} onDone={clear} />
    </div>
  );
}
