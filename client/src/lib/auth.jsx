import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, tokenStore } from './api.js';
import { STATIC } from '../config.js';
import { SLOT_KEY, activeSlot, listAccounts, nextFreeSlot } from './accountSlots.js';
import { firebaseEnabled, hasGoogleSession, signInWithSocial, signInWithUsername, signOutGoogle, signUpWithUsername, watchAuth } from './firebase.js';
import { flushSave, linkAccount, resetDevice, startAutoSave } from './cloudSync.js';
import { ADMIN_UIDS, fetchDbArtists, publishCatalogToDb } from './artistsDb.js';
import { artists as catalog } from './content.js';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!STATIC && !tokenStore.get());
  // Google account (GitHub Pages build): null when playing as a guest on this device.
  const [google, setGoogle] = useState(null);
  const [googleBusy, setGoogleBusy] = useState(STATIC && hasGoogleSession());
  const [syncError, setSyncError] = useState(null);

  const refresh = useCallback(async () => {
    if (!STATIC && !tokenStore.get()) { setUser(null); setReady(true); return; }
    try { setUser((await api('/auth/me')).user); } catch { tokenStore.set(null); setUser(null); } finally { setReady(true); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const onUnauthorized = () => { tokenStore.set(null); setUser(null); };
    window.addEventListener('marap:unauthorized', onUnauthorized);
    return () => window.removeEventListener('marap:unauthorized', onUnauthorized);
  }, []);

  // Google session: link the account on sign-in, then keep the cloud save up to date.
  useEffect(() => {
    if (!STATIC || !firebaseEnabled || !hasGoogleSession()) return undefined;
    return subscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // One auth listener for the whole app, kept in refs so repeated sign-ins never stack listeners.
  const stopWatch = useRef(null);
  const stopSave = useRef(null);
  function subscribe() {
    if (stopWatch.current) return () => {};
    let alive = true;
    stopWatch.current = () => {}; // reserve while Firebase loads
    watchAuth(async (g) => {
      if (!alive) return;
      stopSave.current?.(); stopSave.current = null;
      if (!g) { setGoogle(null); setGoogleBusy(false); return; }
      setGoogleBusy(true);
      // Signing in must not depend on the cloud save: if the database is unreachable (offline, App Check or rules
      // refusing), the player is still signed in and plays with this device's progress, with a warning.
      // Auto-save stays off then, so a progress file we could not read is never overwritten by a blank one.
      let linked = false;
      try { await linkAccount(g); linked = true; } catch (e) { setSyncError(e?.code || e?.message || 'sync'); }
      setGoogle(g);
      if (linked) { stopSave.current = startAutoSave(g.uid, (e) => setSyncError(e?.message || 'sync')); setSyncError(null); }
      try {
        await refresh();
        // Admins: make sure every catalog artist exists in the database (first sign-in seeds it).
        if (linked && ADMIN_UIDS.includes(g.uid)) {
          const inDb = await fetchDbArtists({ fresh: true });
          if (!inDb || inDb.length < catalog.length) await publishCatalogToDb().catch((e) => setSyncError(e?.message || 'publish'));
        }
      } catch (e) {
        setSyncError(e?.message || 'sync');
      } finally { setGoogleBusy(false); }
    }).then((stop) => { stopWatch.current = stop; });
    return () => { alive = false; stopWatch.current?.(); stopWatch.current = null; stopSave.current?.(); };
  }

  const loginWithSocial = useCallback(async (kind = 'google') => {
    setSyncError(null);
    setGoogleBusy(true);
    try {
      await signInWithSocial(kind);
      subscribe();
    } catch (e) {
      setSyncError(e?.code || e?.message || 'auth');
      setGoogleBusy(false);
      throw e;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loginWithGoogle = useCallback(() => loginWithSocial('google'), [loginWithSocial]);

  /** Username + password: signs in, or creates the account first when `create` is true. */
  const loginWithPassword = useCallback(async (username, password, { create = false } = {}) => {
    setSyncError(null);
    setGoogleBusy(true);
    try {
      await (create ? signUpWithUsername : signInWithUsername)(username, password);
      subscribe();
    } catch (e) {
      setGoogleBusy(false);
      throw e;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Other accounts signed in on this device (each lives in its own Firebase slot, see accountSlots.js).
  const [accounts, setAccounts] = useState(() => listAccounts());
  useEffect(() => { setAccounts(listAccounts()); }, [google]);
  /** Points the site at another slot and reloads; the account we leave stays signed in. */
  const goToSlot = useCallback((slot, { adding = false } = {}) => {
    if (adding) sessionStorage.setItem('marap_adding_from', activeSlot());
    resetDevice(); // this device's progress belongs to the account we leave; it is already saved in the cloud
    localStorage.setItem(SLOT_KEY, String(slot));
    if (listAccounts().some((a) => a.slot === String(slot))) localStorage.setItem('marap_google', '1'); else localStorage.removeItem('marap_google');
    window.location.assign(`${import.meta.env.BASE_URL}${adding ? 'login?add=1' : ''}`);
  }, []);
  const switchAccount = useCallback(async (slot) => { await flushSave(); goToSlot(slot); }, [goToSlot]);
  const addAccount = useCallback(async () => {
    const slot = nextFreeSlot();
    if (slot === null) return false;
    await flushSave();
    goToSlot(slot, { adding: true });
    return true;
  }, [goToSlot]);

  const accept = ({ token, user: u }) => { tokenStore.set(token); setUser(u); return u; };
  const login = useCallback(async (email, password) => accept(await api('/auth/login', { method: 'POST', body: { email, password } })), []);
  const register = useCallback(async (body) => accept(await api('/auth/register', { method: 'POST', body })), []);
  const logout = useCallback(async () => {
    if (STATIC) {
      // The account keeps its progress in the cloud; this device starts over as a guest.
      if (google || hasGoogleSession()) await signOutGoogle();
      setGoogle(null);
      resetDevice();
      await refresh();
      return;
    }
    tokenStore.set(null); setUser(null);
  }, [google, refresh]);

  const value = useMemo(() => ({
    user, ready, login, register, logout, refresh, setUser, isAdmin: user?.role === 'admin',
    google, googleBusy, syncError, loginWithGoogle, loginWithSocial, loginWithPassword, googleEnabled: STATIC && firebaseEnabled,
    accounts, activeSlot: activeSlot(), switchAccount, addAccount, canAddAccount: nextFreeSlot() !== null,
    isSiteAdmin: Boolean(google && ADMIN_UIDS.includes(google.uid)),
  }), [user, ready, login, register, logout, refresh, google, googleBusy, syncError, loginWithGoogle, loginWithSocial, loginWithPassword, accounts, switchAccount, addAccount]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
