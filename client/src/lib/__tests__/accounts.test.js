// Username + password accounts: validation and the username <-> internal e-mail mapping.
import { describe, expect, it } from 'vitest';
import { checkPassword, checkUsername, normalizeUsername, usernameFromEmail, usernameToEmail } from '../accounts.js';

describe('usernames', () => {
  it('normalizes and maps to the internal address both ways', () => {
    expect(normalizeUsername('  Rap.Fan ')).toBe('rap.fan');
    expect(normalizeUsername('SAAD ISGA')).toBe('saad_isga');
    expect(checkUsername('SAAD ISGA')).toBeNull();
    expect(usernameToEmail('SAAD ISGA')).toBe('saad_isga@players.marap.app');
    expect(usernameToEmail('Rap.Fan')).toBe('rap.fan@players.marap.app');
    expect(usernameFromEmail('rap.fan@players.marap.app')).toBe('rap.fan');
    expect(usernameFromEmail('someone@gmail.com')).toBeNull();
  });

  it('validates length, characters and the reserved demo prefix', () => {
    expect(checkUsername('ab')).toBe('short');
    expect(checkUsername('a'.repeat(25))).toBe('long');
    expect(checkUsername('rap fan')).toBeNull(); // the space becomes an underscore
    expect(checkUsername('x@y')).toBe('chars');
    expect(checkUsername('demo_hacker')).toBe('reserved');
    expect(checkUsername('Rap.Fan_212')).toBeNull();
  });
});

describe('passwords', () => {
  it('needs 8+ characters with a letter and a digit', () => {
    expect(checkPassword('abc12')).toBe('short');
    expect(checkPassword('abcdefgh')).toBe('weak');
    expect(checkPassword('12345678')).toBe('weak');
    expect(checkPassword('x'.repeat(129) + '1')).toBe('long');
    expect(checkPassword('rapfan2026')).toBeNull();
  });
});
