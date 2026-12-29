import { IDLE_YEARS } from '../../../shared/account';
import { playerById } from '../../domain/stats';
import { useAccount } from '../../hooks/useAccount';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Medal } from '../../ui/Medal';
import { DeleteAccount } from './DeleteAccount';
import { Unreachable } from './Unreachable';
import lines from '../../ui/Lines.module.css';

/** Who is signed in on this device, and last of all deleting the account. */
export default function Account({ onDeleted }: { onDeleted: () => void }) {
  const { t, name } = useI18n();
  const league = useLeague();
  const { state, leave } = useAccount();
  // Inside another page's frame a click could be stolen.
  if (window.self !== window.top) return null;
  if (state.is === 'asking') return <p role="status">{t.loading}</p>;
  if (state.is === 'unreachable') return <Unreachable />;
  if (state.is === 'out') return null;
  const { token, me } = state;
  const player = me.player === null ? undefined : playerById(league, me.player);
  return (
    <>
      <div className={lines.row}>
        {t.settings.connected}
        <span className={lines.value}>
          {player ? name(player) : t.settings.noPlayer}
          {player && <Medal player={player} size={40} />}
        </span>
      </div>
      <p className={lines.note}>{t.settings.idle(IDLE_YEARS)}</p>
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
