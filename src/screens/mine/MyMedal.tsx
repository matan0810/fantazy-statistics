import { playerById } from '../../domain/stats';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { SignOut } from '../admin/SignOut';
import { ChooseLook } from './ChooseLook';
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
  if (player) return <ChooseLook token={token} player={player} />;
  if (admin) return <WhoAmI token={token} onJoined={onJoined} />;
  return (
    <div className={styles.gate}>
      <h1 className={styles.title}>{t.mine.notPlayerTitle}</h1>
      <p>{t.mine.notPlayer}</p>
      <SignOut token={token} onLeave={onLeave} />
    </div>
  );
}
