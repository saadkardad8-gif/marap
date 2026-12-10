import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from './api.js';
import { STATIC } from '../config.js';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!STATIC && !tokenStore.get());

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

  const accept = ({ token, user: u }) => { tokenStore.set(token); setUser(u); return u; };
  const login = useCallback(async (email, password) => accept(await api('/auth/login', { method: 'POST', body: { email, password } })), []);
  const register = useCallback(async (body) => accept(await api('/auth/register', { method: 'POST', body })), []);
  const logout = useCallback(() => { tokenStore.set(null); setUser(null); }, []);

  const value = useMemo(() => ({ user, ready, login, register, logout, refresh, setUser, isAdmin: user?.role === 'admin' }), [user, ready, login, register, logout, refresh]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
