import { endSession } from '../../admin/api';
import { playerById } from '../../domain/stats';
import { useAccount } from '../../hooks/useAccount';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Medal } from '../../ui/Medal';
import { DeleteAccount } from './DeleteAccount';
import lines from '../../ui/Lines.module.css';

interface Props {
  onLeave: () => void;
  onDeleted: () => void;
}

/** Who is signed in on this device, signing out, and last of all deleting the account. */
export default function Account({ onLeave, onDeleted }: Props) {
  const { t, name } = useI18n();
  const league = useLeague();
  const { state, leave } = useAccount();
  // Inside another page's frame a click could be stolen.
  if (window.self !== window.top) return null;
  if (state.is === 'asking') return <p role="status">{t.loading}</p>;
  if (state.is === 'unreachable') return <p role="alert">{t.admin.errors.offline}</p>;
  if (state.is === 'out') return <p>{t.settings.ended}</p>;
  const { token, me } = state;
  const player = me.player === null ? undefined : playerById(league, me.player);
  const out = () => {
    leave();
    onLeave();
  };
  return (
    <>
      <div className={lines.row}>
        {t.settings.connected}
        <span className={lines.value}>
          {player ? name(player) : t.settings.noPlayer}
          {player && <Medal player={player} size={40} />}
        </span>
      </div>
      <button
        type="button"
        className={lines.row}
        onClick={() =>
          // Signed out here even when the server cannot be told.
          void endSession(token)
            .catch(() => undefined)
            .then(out)
        }
      >
        {t.settings.signOut}
      </button>
      <DeleteAccount
        token={token}
        me={me}
        onDeleted={() => {
          leave();
          onDeleted();
        }}
      />
    </>
  );
}
