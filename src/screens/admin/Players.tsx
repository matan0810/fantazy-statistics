import { useState } from 'react';
import type { Player } from '../../../shared/types';
import { disconnectPlayer, invitePlayer, removePlayer } from '../../admin/api';
import { routeHash } from '../../domain/routes';
import { useOverview } from '../../hooks/useOverview';
import { useI18n } from '../../i18n/context';
import { leagueStore, useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { errorText } from './errorText';
import { GiveMedal } from './GiveMedal';
import { InviteLink } from './InviteLink';
import { NewPlayer } from './NewPlayer';
import { PlayerRow } from './PlayerRow';
import styles from '../Admin.module.css';

/** What is open over the list. */
type Asked = { is: 'new' } | { is: 'medal'; player: Player } | null;

/** The players: adding one, the personal link that connects them, and a medal for whoever asks. */
export function Players({ token }: { token: string }) {
  const { t } = useI18n();
  const league = useLeague();
  const { overview, error, load } = useOverview(token);
  const [asked, setAsked] = useState<Asked>(null);
  const [link, setLink] = useState<{ player: Player; code: string } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const close = () => setAsked(null);
  const run = (work: Promise<unknown>) => {
    setProblem(null);
    void work.then(load).catch((reason: unknown) => {
      setProblem(errorText(t, reason, { 423: t.admin.hasResults }));
      return load();
    });
  };
  const failed = problem ?? (error === null ? null : errorText(t, error));
  return (
    <>
      <a className={styles.link} href={routeHash({ name: 'admin' })}>
        {t.admin.title}
      </a>
      <h1 className={styles.title}>{t.admin.players}</h1>
      <p className={styles.hint}>{t.admin.linkHint}</p>
      <div className={styles.tasks}>
        <Button variant="primary" onClick={() => setAsked({ is: 'new' })}>
          {t.admin.newPlayer}
        </Button>
      </div>
      {failed && <p role="alert">{failed}</p>}
      <ul className={styles.log} aria-label={t.admin.players}>
        {league.players.map((player) => (
          <PlayerRow
            key={player.id}
            player={player}
            connected={overview?.members.includes(player.id) ?? null}
            invited={overview?.invited.includes(player.id) ?? false}
            played={league.results.some((r) => r.player === player.id)}
            onInvite={() =>
              run(invitePlayer(token, player.id).then((code) => setLink({ player, code })))
            }
            onMedal={() => setAsked({ is: 'medal', player })}
            onDisconnect={() => run(disconnectPlayer(token, player.id))}
            onRemove={() =>
              run(removePlayer(token, player.id).then((s) => leagueStore.reach(s.revision)))
            }
          />
        ))}
      </ul>
      {asked?.is === 'new' && <NewPlayer token={token} onClose={close} />}
      {asked?.is === 'medal' && <GiveMedal token={token} player={asked.player} onClose={close} />}
      {link && <InviteLink {...link} onClose={() => setLink(null)} />}
    </>
  );
}
