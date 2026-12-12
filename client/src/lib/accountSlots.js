// Several accounts on one device. Firebase keeps one signed-in user per app instance, so each account
// lives in its own named Firebase app ("slot"): its session is stored separately and stays signed in while
// another slot is active. Switching accounts = pointing the site at another slot and reloading.
// The registry below only holds what the site shows in the account menu (name, photo, provider), never a token.
export const SLOT_KEY = 'marap_slot';
export const ACCOUNTS_KEY = 'marap_accounts';
export const MAX_ACCOUNTS = 4;

const readJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const validSlot = (s) => /^[0-4]$/.test(String(s));

export const activeSlot = () => { const s = localStorage.getItem(SLOT_KEY); return validSlot(s) ? String(s) : '0'; };
/** Firebase app name for a slot; slot 0 is the default app, so existing sessions keep working. */
export const appNameFor = (slot) => (String(slot) === '0' ? '[DEFAULT]' : `slot-${slot}`);

export function listAccounts() {
  const raw = readJson(ACCOUNTS_KEY, []);
  return (Array.isArray(raw) ? raw : []).filter((a) => a && validSlot(a.slot) && typeof a.uid === 'string').slice(0, MAX_ACCOUNTS + 1);
}

const short = (v, n) => String(v || '').slice(0, n);

export function upsertAccount(slot, info) {
  const entry = { slot: String(slot), uid: short(info.uid, 128), name: short(info.name, 80), email: short(info.email, 120), photo: /^https:\/\//.test(info.photo || '') ? short(info.photo, 400) : '', provider: short(info.provider, 40) };
  const next = [...listAccounts().filter((a) => a.slot !== entry.slot), entry].sort((a, b) => a.slot.localeCompare(b.slot));
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
  return next;
}

export function removeAccount(slot) {
  const next = listAccounts().filter((a) => a.slot !== String(slot));
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(next));
  return next;
}

/** The first slot with no signed-in account, or null when the device is full. */
export function nextFreeSlot() {
  const used = new Set(listAccounts().map((a) => a.slot));
  for (let i = 0; i < MAX_ACCOUNTS; i += 1) if (!used.has(String(i))) return String(i);
  return null;
}
