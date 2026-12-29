import { useState } from 'react';
import type { Player } from '../../../shared/types';
import {
  askPeople,
  closeGroup,
  disconnectPlayer,
  inviteGroup,
  invitePlayer,
  nameManager,
  removePlayer,
} from '../../admin/api';
import { routeHash } from '../../domain/routes';
import { useAnswer } from '../../hooks/useAnswer';
import { useI18n } from '../../i18n/context';
import { leagueStore, useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { AskPlayer, type PlayerAct } from './AskPlayer';
import { errorText } from './errorText';
import { GiveMedal } from './GiveMedal';
import { NewPlayer } from './NewPlayer';
import { PlayerRow } from './PlayerRow';
import { SendLink } from './SendLink';
import styles from '../Admin.module.css';

/** What is open over the list. */
type Asked =
  | { is: 'new' }
  | { is: 'medal'; player: Player }
  | { is: PlayerAct; player: Player }
  /** A link just made: one player's, or the group's. */
  | { is: 'link'; player: Player | null; code: string }
  | null;

interface Props {
  token: string;
  /** An admin, who may also name managers. */
  admin: boolean;
}

/** The players: adding one, the links that connect them, a medal for whoever asks, and managers. */
export function Players({ token, admin }: Props) {
  const { t } = useI18n();
  const league = useLeague();
  const { answer: people, error, load } = useAnswer(askPeople, token);
  const [asked, setAsked] = useState<Asked>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const close = () => setAsked(null);
  const run = (work: Promise<unknown>) => {
    setProblem(null);
    void work.then(load).catch((reason: unknown) => {
      setProblem(errorText(t, reason, { 423: t.admin.hasResults, 403: t.admin.adminOnly }));
      return load();
    });
  };
  const makeLink = (player: Player | null) =>
    run(
      (player ? invitePlayer(token, player.id) : inviteGroup(token)).then((code) =>
        setAsked({ is: 'link', player, code }),
      ),
    );
  const acts: Record<PlayerAct, (id: number) => Promise<unknown>> = {
    manager: (id) => nameManager(token, id, true),
    disconnect: (id) => disconnectPlayer(token, id),
    delete: (id) => removePlayer(token, id).then((s) => leagueStore.reach(s.revision)),
  };
  const failed = problem ?? (error === null ? null : errorText(t, error));
  return (
    <>
      {admin && (
        <a className={styles.link} href={routeHash({ name: 'admin' })}>
          {t.admin.title}
        </a>
      )}
      <h1 className={styles.title}>{t.admin.players}</h1>
      <p className={styles.hint}>{t.admin.linkHint}</p>
      <div className={styles.tasks}>
        <Button variant="primary" onClick={() => setAsked({ is: 'new' })}>
          {t.admin.newPlayer}
        </Button>
        <Button onClick={() => makeLink(null)}>{t.admin.group}</Button>
      </div>
      {people?.group && (
        <p className={styles.hint}>
          {t.admin.groupOut}{' '}
          <button type="button" className={styles.link} onClick={() => run(closeGroup(token))}>
            {t.admin.closeGroup}
          </button>
        </p>
      )}
      {failed && <p role="alert">{failed}</p>}
      <ul className={styles.log} aria-label={t.admin.players}>
        {league.players.map((player) => (
          <PlayerRow
            key={player.id}
            player={player}
            connected={people?.members.includes(player.id) ?? null}
            invited={people?.invited.includes(player.id) ?? false}
            manages={people?.managers.includes(player.id) ?? false}
            admin={admin}
            played={league.results.some((r) => r.player === player.id)}
            onInvite={() => makeLink(player)}
            onManager={() =>
              people?.managers.includes(player.id)
                ? run(nameManager(token, player.id, false))
                : setAsked({ is: 'manager', player })
            }
            onMedal={() => setAsked({ is: 'medal', player })}
            onDisconnect={() => setAsked({ is: 'disconnect', player })}
            onRemove={() => setAsked({ is: 'delete', player })}
          />
        ))}
      </ul>
      {asked?.is === 'new' && <NewPlayer token={token} onClose={close} />}
      {asked?.is === 'medal' && <GiveMedal token={token} player={asked.player} onClose={close} />}
      {asked?.is === 'link' && <SendLink {...asked} onClose={close} />}
      {(asked?.is === 'manager' || asked?.is === 'disconnect' || asked?.is === 'delete') && (
        <AskPlayer
          act={asked.is}
          player={asked.player}
          onYes={() => run(acts[asked.is](asked.player.id))}
          onClose={close}
        />
      )}
    </>
  );
}
