import { describe, expect, it } from 'vitest';
import { roleOf } from './role';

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
