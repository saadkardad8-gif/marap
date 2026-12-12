// Username + password accounts (Firebase Email/Password provider).
// Firebase Auth identifies these accounts by an e-mail address, so each username maps to an
// internal address on a domain nobody receives mail for. Firebase stores the password hashed
// (scrypt) and throttles repeated failures; the site itself never stores it.

export const USERNAME_DOMAIN = 'players.marap.app';
export const USERNAME_RE = /^[a-z0-9_.-]{3,24}$/;

/** "Rap.Fan " -> "rap.fan", "SAAD ISGA" -> "saad_isga" (spaces become underscores, as nobody can type a space in an e-mail address). */
export const normalizeUsername = (u) => String(u || '').trim().toLowerCase().replace(/\s+/g, '_');

export const usernameToEmail = (u) => `${normalizeUsername(u)}@${USERNAME_DOMAIN}`;

/** Username of an account created this way, or null for any other account (Google…). */
export function usernameFromEmail(email) {
  const m = String(email || '').match(/^([^@]+)@players\.marap\.app$/i);
  return m ? m[1] : null;
}

/** Returns a reason code, or null when the username is valid. */
export function checkUsername(u) {
  const n = normalizeUsername(u);
  if (n.length < 3) return 'short';
  if (n.length > 24) return 'long';
  if (!USERNAME_RE.test(n)) return 'chars';
  if (/^demo[_.-]/.test(n)) return 'reserved';
  return null;
}

/** Returns a reason code, or null when the password is acceptable (8+ chars with a letter and a digit). */
export function checkPassword(p) {
  const s = String(p || '');
  if (s.length < 8) return 'short';
  if (s.length > 128) return 'long';
  if (!/[A-Za-z]/.test(s) || !/\d/.test(s)) return 'weak';
  return null;
}

