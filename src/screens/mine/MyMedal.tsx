import { useState } from 'react';
import type { MedalName } from '../../../shared/medals';
import type { Player } from '../../../shared/types';
import { chooseMedal } from '../../admin/api';
import { routeHash } from '../../domain/routes';
import { playerById } from '../../domain/stats';
import { goTo } from '../../hooks/useRoute';
import { useI18n } from '../../i18n/context';
import { leagueStore, useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { Medal } from '../../ui/Medal';
import { AccountActions } from '../admin/AccountActions';
import { errorText } from '../admin/errorText';
import { MedalPicker } from './MedalPicker';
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
  const [chosen, setChosen] = useState<MedalName | null>(player.medal);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const wear = async () => {
    if (!chosen) return;
    setBusy(true);
    try {
      const saved = await chooseMedal(token, chosen);
      await leagueStore.reach(saved.revision);
      goTo(routeHash({ name: 'player', id: player.id }));
    } catch (error) {
      setProblem(errorText(t, error, { 409: t.mine.taken, 403: t.mine.notPlayer }));
      // Someone else has it by now: the gallery shows only what is still free.
      await leagueStore.refresh();
      setBusy(false);
    }
  };
  return (
    <>
      <header className={styles.wearer}>
        <Medal player={{ ...player, medal: chosen }} size={132} />
        <div>
          <h1 className={styles.title}>{t.mine.title}</h1>
          <p>{name(player)}</p>
        </div>
      </header>
      <p className={styles.hint}>{t.mine.chooseText}</p>
      <MedalPicker
        player={player}
        chosen={chosen}
        onChoose={(medal) => {
          setProblem(null);
          setChosen(medal);
        }}
      />
      {/* Only once there is something to save: until then it would cover the gallery. */}
      {(chosen !== player.medal || problem) && (
        <div className={styles.bar}>
          {problem && <p role="alert">{problem}</p>}
          <Button
            variant="primary"
            disabled={busy || chosen === player.medal}
            onClick={() => void wear()}
          >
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
