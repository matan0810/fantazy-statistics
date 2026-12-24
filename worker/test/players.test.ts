import { describe, expect, it } from 'vitest';
import { COLOURS, INVITE_MS, MEDALS } from '../../shared/medals';
import { parseLeague } from '../../shared/parse';
import { cleanUp } from '../src/cleanup';
import { readLeague } from '../src/league';
import { call, env } from './client';
import { admin, as, count, send, signIn } from './google';

const players = async () => parseLeague(await readLeague(env.DB)).players;
const player = async (id: number) => (await players()).find((p) => p.id === id);
const revision = () => Number(env.DB.raw.prepare('SELECT revision FROM state').get()?.revision);
const NEW = { he: 'תמר', en: 'Tamar', medal: 'lion' };

const inviteTo = async (token: string, id: number): Promise<string> => {
  const answer = await send('/admin/invite', { player: id }, token);
  expect(answer.status).toBe(200);
  return (await answer.json()).code;
};
/** Someone who opened their personal link and signed in. */
const member = async (id: number, sub: string) => {
  const code = await inviteTo(await admin(), id);
  const token = await signIn(sub);
  expect((await send('/me/player', { player: id, code }, token)).status).toBe(200);
  return token;
};

it('every player came with the medal they had', async () => {
  expect((await players()).map((p) => p.medal)).toEqual(MEDALS.slice(0, 9));
});

describe('a new player', () => {
  it('is added for everyone, with a colour of their own', async () => {
    const token = await admin();
    const from = revision();
    const answer = await send('/admin/player', NEW, token);
    expect(await answer.json()).toEqual({ player: 10, revision: from + 1 });
    expect(await player(10)).toEqual({
      id: 10,
      name: { he: 'תמר', en: 'Tamar' },
      color: COLOURS[0],
      medal: 'lion',
    });
  });

  it.each<[string, object, number]>([
    ['a name that is there', { ...NEW, he: 'מתן' }, 409],
    ['a medal someone wears', { ...NEW, medal: 'cook' }, 409],
    ['a medal there is not', { ...NEW, medal: '../x' }, 400],
    ['no name', { ...NEW, en: '' }, 400],
    ['a long name', { ...NEW, en: 'x'.repeat(21) }, 400],
    ['a hidden mark in the name', { ...NEW, he: 'תמר\u202e' }, 400],
    ['another field', { ...NEW, color: '#000000' }, 400],
  ])('is refused with %s', async (_, body, status) => {
    expect((await send('/admin/player', body, await admin())).status).toBe(status);
    expect(await players()).toHaveLength(9);
  });

  it('can be removed until they have a result, and the id is not used again', async () => {
    const token = await admin();
    await send('/admin/player', NEW, token);
    expect((await send('/admin/player/remove', { player: 10 }, token)).status).toBe(200);
    expect(await players()).toHaveLength(9);
    expect((await send('/admin/player/remove', { player: 4 }, token)).status).toBe(423);
    expect(await players()).toHaveLength(9);
    const again = await send('/admin/player', NEW, token);
    expect((await again.json()).player).toBe(11);
  });
});

describe('a personal link', () => {
  it('connects one account to its player, once', async () => {
    const code = await inviteTo(await admin(), 2);
    const nati = await signIn('nati');
    expect((await (await as(nati, '/me')).json()).player).toBeNull();
    expect((await send('/me/player', { player: 2, code }, nati)).status).toBe(200);
    expect((await (await as(nati, '/me')).json()).player).toBe(2);
    const other = await signIn('someone else');
    expect((await send('/me/player', { player: 2, code }, other)).status).toBe(404);
  });

  it('is good for its own player alone, and only the last one sent', async () => {
    const token = await admin();
    const first = await inviteTo(token, 2);
    const second = await inviteTo(token, 2);
    const nati = await signIn('nati');
    expect((await send('/me/player', { player: 1, code: second }, nati)).status).toBe(404);
    expect((await send('/me/player', { player: 2, code: first }, nati)).status).toBe(404);
    expect((await send('/me/player', { player: 2, code: second }, nati)).status).toBe(200);
  });

  it('expires after a week', async () => {
    const code = await inviteTo(await admin(), 2);
    env.DB.raw.prepare('UPDATE invites SET created_at = created_at - ?').run(INVITE_MS + 1);
    expect((await send('/me/player', { player: 2, code }, await signIn('nati'))).status).toBe(404);
    await cleanUp(env.DB);
    expect(count('invites')).toBe(0);
  });

  it('is not spent by someone who is a player already', async () => {
    const nati = await member(2, 'nati');
    const code = await inviteTo(await admin(), 1);
    expect((await send('/me/player', { player: 1, code }, nati)).status).toBe(409);
    expect((await send('/me/player', { player: 1, code }, await signIn('gabi'))).status).toBe(200);
  });

  it('is not made for a player who is connected, until the admin disconnects them', async () => {
    const nati = await member(2, 'nati');
    const token = await admin();
    expect((await send('/admin/invite', { player: 2 }, token)).status).toBe(409);
    expect(await (await as(token, '/admin/people')).json()).toEqual({
      members: [2],
      managers: [],
      invited: [],
      group: false,
    });
    expect((await send('/admin/disconnect', { player: 2 }, token)).status).toBe(204);
    expect((await send('/me/medal', { medal: 'lion' }, nati)).status).toBe(403);
    await inviteTo(token, 2);
  });

  it('keeps nothing readable, and goes with the account', async () => {
    const code = await inviteTo(await admin(), 2);
    expect(JSON.stringify(env.DB.raw.prepare('SELECT * FROM invites').all())).not.toContain(code);
    const nati = await signIn('nati');
    await send('/me/player', { player: 2, code }, nati);
    expect((await as(nati, '/me', 'DELETE')).status).toBe(204);
    expect(count('members')).toBe(0);
    expect(await player(2)).toMatchObject({ medal: 'trident' });
  });
});

describe('choosing a medal', () => {
  it('changes one’s own, for everyone at once', async () => {
    const nati = await member(2, 'nati');
    const tag = (await call('/league')).headers.get('ETag') ?? '';
    expect((await send('/me/medal', { medal: 'lion' }, nati)).status).toBe(200);
    expect(await player(2)).toMatchObject({ medal: 'lion', color: '#d9566b' });
    expect((await call('/league', { headers: { 'If-None-Match': tag } })).status).toBe(200);
    expect((await send('/me/medal', { medal: 'lion' }, nati)).status).toBe(200);
  });

  it('never touches another player, nor anything else', async () => {
    const nati = await member(2, 'nati');
    expect((await send('/me/medal', { medal: 'lion', player: 4 }, nati)).status).toBe(400);
    expect((await send('/me/medal', { medal: 'cook' }, nati)).status).toBe(409);
    expect((await send('/me/medal', { medal: 'crown jewels' }, nati)).status).toBe(400);
    for (const path of ['/admin/medal', '/admin/player', '/admin/season', '/admin/correct'])
      expect((await send(path, {}, nati)).status).toBe(403);
    expect((await players()).map((p) => p.medal)).toEqual(MEDALS.slice(0, 9));
  });

  it('takes a session, and a player', async () => {
    for (const path of ['/me/medal', '/me/player']) expect((await send(path, {})).status).toBe(401);
    expect((await send('/me/medal', { medal: 'lion' }, await signIn())).status).toBe(403);
  });

  it('gives a medal to one of two who want it at the same moment', async () => {
    const [nati, gabi] = [await member(2, 'nati'), await member(1, 'gabi')];
    const answers = await Promise.all(
      [nati, gabi].map((token) => send('/me/medal', { medal: 'lion' }, token)),
    );
    expect(answers.map((a) => a.status).sort()).toEqual([200, 409]);
  });

  it('comes with a colour nobody else has', async () => {
    const nati = await member(2, 'nati');
    const look = (color: unknown) => send('/me/medal', { medal: 'trident', color }, nati);
    expect((await look(COLOURS[0])).status).toBe(200);
    expect(await player(2)).toMatchObject({ medal: 'trident', color: COLOURS[0] });
    // the one they left is free again, and theirs can be sent again
    expect((await look(COLOURS[0])).status).toBe(200);
    expect((await look('#d9566b')).status).toBe(200);
    expect((await look('#6f93e6')).status).toBe(409);
    for (const colour of ['#000000', 'red', 7, null, '#D9566B;'])
      expect((await look(colour)).status).toBe(400);
    expect(await player(2)).toMatchObject({ color: '#d9566b' });
  });

  it('gives a colour to one of two who want it at the same moment', async () => {
    const [nati, gabi] = [await member(2, 'nati'), await member(1, 'gabi')];
    await Promise.all([
      send('/me/medal', { medal: 'lion', color: COLOURS[0] }, nati),
      send('/me/medal', { medal: 'owl', color: COLOURS[0] }, gabi),
    ]);
    const colours = (await players()).map((p) => p.color);
    expect(new Set(colours).size).toBe(colours.length);
  });

  it('can be done by the admin for a player who does not sign in', async () => {
    const token = await admin();
    const answer = await send('/admin/medal', { player: 7, medal: 'owl' }, token);
    expect(answer.status).toBe(200);
    expect(await player(7)).toMatchObject({ medal: 'owl' });
    expect((await send('/admin/medal', { player: 99, medal: 'lion' }, token)).status).toBe(404);
  });
});
