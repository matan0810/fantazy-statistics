import type { Player } from '../../../shared/types';
import { chooseMedal } from '../../admin/api';
import { routeHash } from '../../domain/routes';
import { useLookChoice } from '../../hooks/useLookChoice';
import { goTo } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { Problem } from '../admin/Problem';
import { LookPicker } from './LookPicker';
import styles from '../Admin.module.css';

/** A player's medal and colour, chosen and saved. */
export function ChooseLook({ token, player }: { token: string; player: Player }) {
  const { t, name } = useI18n();
  const { picker, error, busy, changed, send, reset } = useLookChoice(
    player,
    (medal, colour) => chooseMedal(token, medal, colour),
    () => goTo(routeHash({ name: 'player', id: player.id })),
  );
  return (
    <>
      <header className={styles.wearer}>
        <div>
          <h1 className={styles.title}>{t.mine.title}</h1>
          <p>{name(player)}</p>
        </div>
      </header>
      <p className={styles.hint}>{t.mine.chooseText}</p>
      <LookPicker {...picker} />
      {/* Only once there is something to save: until then it would cover the gallery. */}
      {(changed || error !== null) && (
        <div className={styles.bar}>
          <Problem error={error} here={{ 409: t.mine.taken, 403: t.mine.notPlayer }} />
          <Button variant="primary" disabled={busy || !changed} onClick={send}>
            {busy ? t.mine.saving : t.mine.wear}
          </Button>
          <Button disabled={busy} onClick={reset}>
            {t.cancel}
          </Button>
        </div>
      )}
    </>
  );
}
