import type { Player } from '../../../shared/types';
import { useI18n } from '../../i18n/context';
import { Button } from '../../ui/Button';
import { MoreIcon } from '../../ui/icons';
import { Medal } from '../../ui/Medal';
import { Menu } from '../../ui/Menu';
import styles from '../Admin.module.css';

interface Props {
  player: Player;
  /** To an account; null until the server says. */
  connected: boolean | null;
  invited: boolean;
  manages: boolean;
  /** Whoever is looking is an admin: only they name managers, and delete a player. */
  admin: boolean;
  /** Has results, and so is part of the league's history for good. */
  played: boolean;
  onInvite: () => void;
  onMedal: () => void;
  onDisconnect: () => void;
  onRemove: () => void;
  onManager: () => void;
}

/** A player in the admin's list: who they are, whether they are connected, and what can be done. */
export function PlayerRow({ player, connected, invited, manages, admin, played, ...on }: Props) {
  const { t, name } = useI18n();
  const about = manages
    ? t.admin.manages
    : connected
      ? t.admin.connected
      : invited
        ? t.admin.invited
        : t.admin.notConnected;
  const items = [
    ...(connected ? [] : [{ key: 'invite', label: t.admin.invite, onSelect: on.onInvite }]),
    { key: 'medal', label: t.admin.changeMedal, onSelect: on.onMedal },
    ...(connected && admin
      ? [
          {
            key: 'manager',
            label: manages ? t.admin.endManager : t.admin.nameManager,
            onSelect: on.onManager,
          },
        ]
      : []),
    // A manager cannot disconnect another one: the server refuses it too.
    ...(connected && (admin || !manages)
      ? [{ key: 'disconnect', label: t.admin.disconnect, onSelect: on.onDisconnect }]
      : []),
    ...(admin && !played
      ? [{ key: 'remove', label: t.admin.removePlayer, onSelect: on.onRemove }]
      : []),
  ];
  return (
    <li>
      <span className={styles.who}>
        <Medal player={player} size={48} />
        <span>
          {name(player)}
          <small>{connected !== null && about}</small>
        </span>
      </span>
      <Menu
        label={t.admin.actionsFor(name(player))}
        items={items}
        trigger={(props) => (
          <Button {...props} icon variant="quiet" aria-label={t.admin.actionsFor(name(player))}>
            <MoreIcon />
          </Button>
        )}
      />
    </li>
  );
}
