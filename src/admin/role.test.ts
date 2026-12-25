import { describe, expect, it } from 'vitest';
import { roleOf, whoFrom } from './role';

describe('what the menu shows whoever signed in', () => {
  const me = { code: '0000-0000-0000', manager: false };
  it.each([
    [{ ...me, admin: true, player: null }, 'admin'],
    [{ ...me, admin: true, player: 4 }, 'admin'],
    [{ ...me, admin: false, player: 2 }, 'player'],
    [{ ...me, admin: false, player: 2, manager: true }, 'manager'],
    [{ ...me, admin: false, player: null }, 'none'],
  ] as const)('%j', (account, role) => {
    expect(roleOf(account)).toBe(role);
  });
});

describe('who is signed in on this device', () => {
  it('is nobody without a session, whatever was kept', () => {
    expect(whoFrom('admin:4', false)).toEqual({ signedIn: false, role: 'none', player: null });
  });

  it('is a role and a player', () => {
    expect(whoFrom('player:4', true)).toEqual({ signedIn: true, role: 'player', player: 4 });
    expect(whoFrom('admin:', true)).toEqual({ signedIn: true, role: 'admin', player: null });
  });

  it('asks again for what an older version did not keep', () => {
    expect(whoFrom('manager', true)).toMatchObject({ role: 'manager', player: undefined });
    expect(whoFrom(null, true)).toMatchObject({ role: 'admin', player: undefined });
    expect(whoFrom('owner:4', true)).toMatchObject({ player: undefined });
  });
});
