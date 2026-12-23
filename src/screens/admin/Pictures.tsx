import { useState } from 'react';
import { LIMITS } from '../../../shared/seasonDoc';
import { sendPicture } from '../../admin/api';
import { shrink } from '../../admin/shrink';
import { useI18n } from '../../i18n/context';
import { proofUrl } from '../../league/proofUrl';
import { Button } from '../../ui/Button';
import { CloseIcon } from '../../ui/icons';
import { errorText } from './errorText';
import styles from './Pictures.module.css';

interface Props {
  token: string;
  paths: string[];
  onChange: (step: (from: string[]) => string[]) => void;
}

/** The screenshots that prove the result: shrunk here, sent at once, held by the season. */
export function Pictures({ token, paths, onChange }: Props) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const add = async (files: File[]) => {
    setBusy(true);
    setProblem(null);
    for (const file of files.slice(0, LIMITS.proofs - paths.length)) {
      try {
        const jpeg = await shrink(file).catch(() => null);
        if (jpeg === null) setProblem(t.admin.notPicture);
        else {
          const path = await sendPicture(token, jpeg);
          onChange((from) => [...from, path]);
        }
      } catch (error) {
        setProblem(errorText(t, error));
      }
    }
    setBusy(false);
  };

  return (
    <fieldset className={styles.pictures}>
      <legend>{t.admin.pictures}</legend>
      <div className={styles.list}>
        {paths.map((path, i) => (
          <figure key={path}>
            <img src={proofUrl(path)} alt={t.proofOf(i + 1, paths.length)} />
            <Button
              icon
              aria-label={t.admin.removePicture(i + 1)}
              onClick={() => onChange((from) => from.filter((p) => p !== path))}
            >
              <CloseIcon />
            </Button>
          </figure>
        ))}
        {paths.length < LIMITS.proofs && (
          <label className={styles.add} data-busy={busy ? '' : undefined}>
            {busy ? t.admin.sending : t.admin.addPicture}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={busy}
              onChange={(e) => {
                void add([...(e.target.files ?? [])]);
                e.target.value = '';
              }}
            />
          </label>
        )}
      </div>
      {problem && <p role="alert">{problem}</p>}
    </fieldset>
  );
}
