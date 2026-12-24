import type { Player } from '../../../shared/types';
import { chooseMedal } from '../../admin/api';
import { routeHash } from '../../domain/routes';
import { playerById } from '../../domain/stats';
import { useLookChoice } from '../../hooks/useLookChoice';
import { goTo } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { Medal } from '../../ui/Medal';
import { AccountActions } from '../admin/AccountActions';
import { errorText } from '../admin/errorText';
import { LookPicker } from './LookPicker';
import { WhoAmI } from './WhoAmI';
import styles from '../Admin.module.css';

interface Props {
  token: string;
  /** Which player the account is connected to, as the server says. */
  player: number | null;
  /** The owner needs no link: they say which player they are. */
  admin: boolean;
  onJoined: () => void;
  onLeave: () => void;
}

/** A player's own corner: the one thing on the site that is theirs to change. */
export function MyMedal({ token, player: id, admin, onJoined, onLeave }: Props) {
  const { t } = useI18n();
  const league = useLeague();
  const player = id === null ? undefined : playerById(league, id);
  if (player) return <Choose token={token} player={player} onLeave={onLeave} />;
  if (admin) return <WhoAmI token={token} onJoined={onJoined} />;
  return (
    <div className={styles.gate}>
      <h1 className={styles.title}>{t.mine.notPlayerTitle}</h1>
      <p>{t.mine.notPlayer}</p>
      <AccountActions token={token} onLeave={onLeave} />
    </div>
  );
}

function Choose({ token, player, onLeave }: Pick<Props, 'token' | 'onLeave'> & { player: Player }) {
  const { t, name } = useI18n();
  const { picker, problem, busy, changed, send } = useLookChoice(
    player,
    (medal, colour) => chooseMedal(token, medal, colour),
    (error) => errorText(t, error, { 409: t.mine.taken, 403: t.mine.notPlayer }),
    () => goTo(routeHash({ name: 'player', id: player.id })),
  );
  return (
    <>
      <header className={styles.wearer}>
        <Medal player={{ ...player, medal: picker.medal, color: picker.colour }} size={132} />
        <div>
          <h1 className={styles.title}>{t.mine.title}</h1>
          <p>{name(player)}</p>
        </div>
      </header>
      <p className={styles.hint}>{t.mine.chooseText}</p>
      <LookPicker {...picker} />
      {/* Only once there is something to save: until then it would cover the gallery. */}
      {(changed || problem) && (
        <div className={styles.bar}>
          {problem && <p role="alert">{problem}</p>}
          <Button variant="primary" disabled={busy || !changed} onClick={send}>
            {busy ? t.mine.saving : t.mine.wear}
          </Button>
        </div>
      )}
      <section className={styles.block} aria-labelledby="account">
        <h2 id="account">{t.admin.account}</h2>
        <AccountActions token={token} onLeave={onLeave} />
      </section>
    </>
  );
}
