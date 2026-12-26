import { useState } from 'react';
import { cleanText } from '../../../shared/seasonDoc';
import {
  MESSAGE_DAYS,
  MESSAGE_MAX,
  type MessageDays,
  type SiteOverview,
} from '../../../shared/site';
import { putMessage, takeMessageDown } from '../../admin/api';
import type { Run } from '../../hooks/useSite';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Segmented } from '../../ui/Segmented';
import { errorText } from './errorText';
import { momentOf } from './moment';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  now: SiteOverview['message'];
  busy: boolean;
  run: Run;
}

/** One line to everyone, at the top of the site for as long as is chosen here. */
export function MessageForm({ token, now, busy, run }: Props) {
  const { t, language } = useI18n();
  const [he, setHe] = useState('');
  const [en, setEn] = useState('');
  const [days, setDays] = useState<MessageDays>(1);
  const [problem, setProblem] = useState<unknown>(null);
  const attempt = async (call: Parameters<Run>[0]) => {
    const wrong = await run(call);
    setProblem(wrong);
    return wrong === null;
  };
  const publish = async () => {
    const message = { he: cleanText(he), en: cleanText(en) || null, days };
    if (!(await attempt(putMessage(token, message)))) return;
    setHe('');
    setEn('');
  };
  const line = (label: string, lang: 'he' | 'en', value: string, set: (v: string) => void) => (
    <label className={`${styles.field} ${styles.wide}`}>
      <span>{label}</span>
      <input
        lang={lang}
        dir={lang === 'he' ? 'rtl' : 'ltr'}
        value={value}
        maxLength={MESSAGE_MAX}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
  return (
    <section className={styles.block} aria-labelledby="message">
      <h2 id="message">{t.admin.message}</h2>
      {now ? (
        <>
          <p className={styles.said} lang="he" dir="rtl">
            {now.he}
          </p>
          {now.en && (
            <p className={styles.said} lang="en" dir="ltr">
              {now.en}
            </p>
          )}
          <p>{t.admin.until(momentOf(language, now.until))}</p>
          <Button disabled={busy} onClick={() => void attempt(takeMessageDown(token))}>
            {t.admin.takeDown}
          </Button>
        </>
      ) : (
        <>
          <p>{t.admin.messageHint}</p>
          {line(t.admin.inHebrew, 'he', he, setHe)}
          {line(t.admin.inEnglish, 'en', en, setEn)}
          <div className={styles.field}>
            <span>{t.admin.stays}</span>
            <Segmented
              label={t.admin.stays}
              options={MESSAGE_DAYS.map((n) => ({ value: n, label: t.admin.days(n) }))}
              value={days}
              onChange={setDays}
            />
          </div>
          <Button disabled={busy || !cleanText(he)} onClick={() => void publish()}>
            {t.admin.putUp}
          </Button>
        </>
      )}
      {problem !== null && <p role="alert">{errorText(t, problem)}</p>}
    </section>
  );
}
