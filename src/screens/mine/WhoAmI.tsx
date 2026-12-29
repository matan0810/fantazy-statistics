import { invitePlayer, joinPlayer } from '../../admin/api';
import { useI18n } from '../../i18n/context';
import { PickMe } from './PickMe';

/** The admin says which player they are, with no link to send to themselves. */
export function WhoAmI({ token, onJoined }: { token: string; onJoined: () => void }) {
  const { t } = useI18n();
  return (
    <PickMe
      hint={t.mine.whoAmIText}
      here={{ 409: t.mine.playerTaken }}
      join={async (id) => {
        await joinPlayer(token, id, await invitePlayer(token, id));
        onJoined();
      }}
    />
  );
}
