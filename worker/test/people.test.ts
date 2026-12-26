import { describe, expect, it } from 'vitest';
import { INVITE_MS } from '../../shared/medals';
import { cleanUp } from '../src/cleanup';
import { env } from './client';
import { admin, as, codeOf as accountOf, count, send, signIn } from './google';

const codeOf = async (answer: Response): Promise<string> => {
  expect(answer.status).toBe(200);
  return (await answer.json()).code;
};
const groupLink = async (token: string) => codeOf(await send('/admin/group', {}, token));
const joinAs = (token: string, player: number, code: string) =>
  send('/me/player', { player, code, group: true }, token);
/** Someone who came in as this player, by the group's link. */
const member = async (player: number, sub: string) => {
  const token = await signIn(sub);
  expect((await joinAs(token, player, await groupLink(await admin()))).status).toBe(200);
  return token;
};
const people = async (token: string) => (await as(token, '/admin/people')).json();

describe('the group’s link', () => {
  it('lets each person in as a player nobody is yet', async () => {
    const code = await groupLink(await admin());
    const [nati, gabi] = [await signIn('nati'), await signIn('gabi')];
    expect(await (await send('/me/group', { code }, nati)).json()).toEqual({ members: [] });
    expect((await joinAs(nati, 2, code)).status).toBe(200);
    expect(await (await send('/me/group', { code }, gabi)).json()).toEqual({ members: [2] });
    expect((await joinAs(gabi, 2, code)).status).toBe(409);
    expect((await joinAs(gabi, 1, code)).status).toBe(200);
    // one account is one player
    expect((await joinAs(gabi, 3, code)).status).toBe(409);
    expect((await joinAs(await signIn('x'), 99, code)).status).toBe(404);
    expect(await people(await admin())).toMatchObject({ members: [1, 2], managers: [] });
  });

  it('gives a player to one of two who say it is them at the same moment', async () => {
    const code = await groupLink(await admin());
    const tokens = [await signIn('one'), await signIn('two')];
    const answers = await Promise.all(tokens.map((token) => joinAs(token, 5, code)));
    expect(answers.map((a) => a.status).sort()).toEqual([200, 409]);
  });

  it('stops when it is closed, replaced or a week old', async () => {
    const token = await admin();
    const nati = await signIn('nati');
    const works = async (code: string) => (await send('/me/group', { code }, nati)).status;
    const old = await groupLink(token);
    const code = await groupLink(token);
    expect([await works(old), await works(code)]).toEqual([404, 200]);
    expect(await people(token)).toMatchObject({ group: true });
    expect((await as(token, '/admin/group', 'DELETE')).status).toBe(204);
    expect(await works(code)).toBe(404);
    expect((await joinAs(nati, 2, code)).status).toBe(404);
    const late = await groupLink(token);
    env.DB.raw.prepare('UPDATE group_invite SET created_at = created_at - ?').run(INVITE_MS + 1);
    expect(await works(late)).toBe(404);
    expect(await people(token)).toMatchObject({ group: false });
    await cleanUp(env);
    expect(count('group_invite')).toBe(0);
  });

  it('is no personal link, nor the other way round, and is not kept readable', async () => {
    const token = await admin();
    const group = await groupLink(token);
    const own = await codeOf(await send('/admin/invite', { player: 2 }, token));
    const nati = await signIn('nati');
    expect((await send('/me/player', { player: 2, code: group }, nati)).status).toBe(404);
    expect((await joinAs(nati, 2, own)).status).toBe(404);
    expect(JSON.stringify(env.DB.raw.prepare('SELECT * FROM group_invite').all())).not.toContain(
      group,
    );
    // A personal link still out goes once its player is in.
    expect((await joinAs(nati, 2, group)).status).toBe(200);
    expect(count('invites')).toBe(0);
  });

  it('takes a session, and a code of the right form', async () => {
    const code = await groupLink(await admin());
    expect((await send('/me/group', { code })).status).toBe(401);
    expect((await send('/me/group', { code: 'x' }, await signIn('nati'))).status).toBe(400);
  });
});

describe('a manager', () => {
  const name = (token: string, player: number, manager: unknown = true) =>
    send('/admin/manager', { player, manager }, token);

  it('is named by an admin alone, among the connected', async () => {
    const token = await admin();
    const nati = await member(2, 'nati');
    expect((await name(token, 3)).status).toBe(409);
    expect((await name(token, 2, 'yes')).status).toBe(400);
    expect((await name(nati, 2)).status).toBe(403);
    expect((await name(token, 2)).status).toBe(204);
    expect(await (await as(nati, '/me')).json()).toMatchObject({ manager: true, admin: false });
    expect(await people(token)).toMatchObject({ members: [2], managers: [2] });
    // not even a manager can name one
    await member(1, 'gabi');
    expect((await name(nati, 1)).status).toBe(403);
  });

  it('manages the players, and nothing of the results', async () => {
    const nati = await member(2, 'nati');
    expect((await as(nati, '/admin/people')).status).toBe(403);
    await name(await admin(), 2);
    expect(await people(nati)).toMatchObject({ members: [2] });
    const added = await send('/admin/player', { he: 'תמר', en: 'Tamar', medal: 'lion' }, nati);
    expect(added.status).toBe(200);
    expect((await send('/admin/medal', { player: 7, medal: 'owl' }, nati)).status).toBe(200);
    await codeOf(await send('/admin/invite', { player: 3 }, nati));
    await groupLink(nati);
    expect((await as(nati, '/admin/group', 'DELETE')).status).toBe(204);
    for (const path of ['season', 'undo', 'correct', 'pictures', 'manager', 'player/remove'])
      expect((await send(`/admin/${path}`, {}, nati)).status).toBe(403);
    expect((await as(nati, '/admin/overview')).status).toBe(403);
  });

  it('disconnects players, but no admin and no other manager', async () => {
    const token = await admin();
    const cut = (by: string, player: number) => send('/admin/disconnect', { player }, by);
    const nati = await member(2, 'nati');
    await member(1, 'gabi');
    await member(3, 'david');
    expect((await joinAs(token, 4, await groupLink(token))).status).toBe(200);
    await name(token, 2);
    await name(token, 1);
    expect((await cut(nati, 4)).status).toBe(403);
    expect((await cut(nati, 1)).status).toBe(403);
    expect((await cut(nati, 3)).status).toBe(204);
    expect((await cut(token, 1)).status).toBe(204);
    expect(await people(token)).toMatchObject({ members: [2, 4], managers: [2] });
  });

  it('is one no longer once the admin says so, or once disconnected', async () => {
    const token = await admin();
    const nati = await member(2, 'nati');
    await name(token, 2);
    await name(token, 2, false);
    expect((await as(nati, '/admin/people')).status).toBe(403);
    await name(token, 2);
    await send('/admin/disconnect', { player: 2 }, token);
    expect((await joinAs(nati, 2, await groupLink(token))).status).toBe(200);
    expect((await as(nati, '/admin/people')).status).toBe(403);
  });
});

describe('the log of the players', () => {
  const lines = async (token: string) => {
    const { changes } = await (await as(token, '/admin/overview')).json();
    return changes
      .reverse()
      .map((c: Record<string, unknown>) => ({ act: c.site, player: c.player, by: c.by }));
  };

  it('says what was done, to which player and by whom, and no name', async () => {
    const token = await admin();
    const owner = await accountOf('the owner');
    const nati = await member(2, 'nati');
    const theirs = await accountOf('nati');
    await send('/admin/player', { he: 'תמר', en: 'Tamar', medal: 'lion' }, token);
    await send('/admin/invite', { player: 10 }, token);
    await send('/admin/manager', { player: 2, manager: true }, token);
    await as(nati, '/admin/group', 'DELETE');
    await as(nati, '/admin/group', 'DELETE');
    await send('/admin/manager', { player: 2, manager: false }, token);
    await send('/admin/disconnect', { player: 2 }, token);
    await send('/admin/disconnect', { player: 2 }, token);
    await send('/admin/player/remove', { player: 10 }, token);
    // Refused, and so not there.
    await send('/admin/player/remove', { player: 4 }, token);
    const line = (act: string, player: number | null, by = owner) => ({ act, player, by });
    expect(await lines(token)).toEqual([
      line('group', null),
      line('join', 2, theirs),
      line('player-new', 10),
      line('invite', 10),
      line('manager', 2),
      line('group-closed', null, theirs),
      line('manager-end', 2),
      line('disconnect', 2),
      line('player-delete', 10),
    ]);
    const kept = JSON.stringify(env.DB.raw.prepare('SELECT * FROM changes').all());
    expect(kept).not.toMatch(/תמר|Tamar/);
  });

  it('is only for admins, has nothing to undo, and forgets the code of a deleted account', async () => {
    const token = await admin();
    const nati = await member(2, 'nati');
    expect((await as(nati, '/admin/overview')).status).toBe(403);
    expect((await send('/admin/undo', { change: 2 }, token)).status).toBe(400);
    expect((await as(nati, '/me', 'DELETE')).status).toBe(204);
    expect((await lines(token))[1]).toEqual({ act: 'join', player: 2, by: null });
  });
});
