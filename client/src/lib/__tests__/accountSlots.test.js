import { beforeEach, describe, expect, it } from 'vitest';
import { activeSlot, appNameFor, listAccounts, nextFreeSlot, removeAccount, upsertAccount, SLOT_KEY, MAX_ACCOUNTS } from '../accountSlots.js';

const acc = (uid, extra = {}) => ({ uid, name: `N${uid}`, email: `${uid}@x.com`, photo: '', provider: 'google.com', ...extra });

describe('account slots', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to slot 0, the default Firebase app', () => {
    expect(activeSlot()).toBe('0');
    expect(appNameFor('0')).toBe('[DEFAULT]');
    expect(appNameFor('2')).toBe('slot-2');
  });

  it('ignores a tampered slot value', () => {
    localStorage.setItem(SLOT_KEY, '../../x');
    expect(activeSlot()).toBe('0');
  });

  it('stores one entry per slot and updates it in place', () => {
    upsertAccount('0', acc('a'));
    upsertAccount('1', acc('b'));
    upsertAccount('0', acc('a', { name: 'Renamed' }));
    expect(listAccounts().map((x) => [x.slot, x.name])).toEqual([['0', 'Renamed'], ['1', 'Nb']]);
  });

  it('only keeps https photos', () => {
    upsertAccount('0', acc('a', { photo: 'javascript:alert(1)' }));
    expect(listAccounts()[0].photo).toBe('');
    upsertAccount('0', acc('a', { photo: 'https://lh3.googleusercontent.com/abc' }));
    expect(listAccounts()[0].photo).toContain('https://');
  });

  it('frees a slot on sign-out and reuses the first free one', () => {
    upsertAccount('0', acc('a')); upsertAccount('1', acc('b'));
    expect(nextFreeSlot()).toBe('2');
    removeAccount('0');
    expect(nextFreeSlot()).toBe('0');
  });

  it('is full at MAX_ACCOUNTS', () => {
    for (let i = 0; i < MAX_ACCOUNTS; i += 1) upsertAccount(String(i), acc(`u${i}`));
    expect(nextFreeSlot()).toBeNull();
  });

  it('survives corrupted storage', () => {
    localStorage.setItem('marap_accounts', '{nope');
    expect(listAccounts()).toEqual([]);
  });
});
