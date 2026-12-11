// Admin dashboard for the GitHub Pages build. Only reachable when signed in with an account listed in
// VITE_ADMIN_UIDS; the data itself is protected by firestore.rules (isAdmin), so hiding the page is
// not the security boundary, the rules are.
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Activity, ArrowDownUp, Ban, Undo2, Database, Gamepad2, KeyRound, LayoutDashboard, RefreshCw, Search, ShieldAlert, ShieldCheck, Star, Users } from 'lucide-react';
import { useAuth } from '../../lib/auth.jsx';
import { useI18n } from '../../lib/i18n.jsx';
import { useToast } from '../../lib/toast.jsx';
import { useDocumentMeta } from '../../lib/hooks.js';
import { adminBan, adminListBanned, adminListPlayers, adminUnban, passwordLoginEnabled } from '../../lib/firebase.js';
import { fetchDbArtists, publishCatalogToDb } from '../../lib/artistsDb.js';
import { seedDemoAccounts } from '../../lib/demoSeed.js';
import { DEMO_ACCOUNTS, usernameFromEmail } from '../../lib/accounts.js';
import { artists as catalog } from '../../lib/content.js';
import { levelFromXp } from '../../lib/progression.js';
import { Avatar, Spinner } from '../../components/ui.jsx';

const PROJECT = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const FIREBASE = `https://console.firebase.google.com/project/${PROJECT}`;
const nf = new Intl.NumberFormat();
const isDemo = (p) => /^demo_/.test(p.username || '');

function Kpi({ icon: I, label, value, sub, state }) {
  return (
    <div className="card relative overflow-hidden p-5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-wider text-mute">{label}</span>
        <I size={18} className={state === 'warn' ? 'text-neon' : 'text-blood'} aria-hidden />
      </div>
      <p className="display mt-3 text-5xl leading-none">{value}</p>
      {sub && <p className="mt-2 font-mono text-xs text-mute">{sub}</p>}
    </div>
  );
}

function Status({ ok, children }) {
  return (
    <li className="flex items-center gap-3 border-t border-white/5 px-5 py-3 font-mono text-[13px] first:border-t-0">
      <span className={`size-2 shrink-0 rounded-full ${ok === null ? 'bg-white/30' : ok ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-neon shadow-[0_0_10px_#ff3b47]'}`} />
      <span className="min-w-0">{children}</span>
    </li>
  );
}

export default function SiteAdmin() {
  const { t } = useI18n();
  const toast = useToast();
  const loc = useLocation();
  const { google, isSiteAdmin, ready, googleEnabled } = useAuth();
  useDocumentMeta(t('adm.title'));

  const [players, setPlayers] = useState(null);
  const [dbArtists, setDbArtists] = useState(null);
  const [pwLogin, setPwLogin] = useState(null);
  const [banned, setBanned] = useState(new Set());
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState({ key: 'xp', dir: -1 });

  const load = async () => {
    setError(null);
    try {
      const [p, a, pw, b] = await Promise.all([adminListPlayers(), fetchDbArtists({ fresh: true }), passwordLoginEnabled().catch(() => null), adminListBanned().catch(() => new Set())]);
      setPlayers(p); setDbArtists(a ?? []); setPwLogin(pw); setBanned(b);
    } catch (e) { setError(e?.code || e?.message || 'error'); setPlayers([]); }
  };
  useEffect(() => { if (isSiteAdmin) load(); }, [isSiteAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (players || [])
      .filter((p) => !term || [p.username, p.city, p.uid].some((v) => v?.toLowerCase().includes(term)))
      .sort((a, b) => {
        const va = sort.key === 'games' ? a.stats?.gamesPlayed || 0 : a[sort.key] ?? '';
        const vb = sort.key === 'games' ? b.stats?.gamesPlayed || 0 : b[sort.key] ?? '';
        return (va > vb ? 1 : va < vb ? -1 : 0) * sort.dir;
      });
  }, [players, q, sort]);

  if (!googleEnabled) return <Navigate to="/" replace />;
  if (!ready) return <div className="grid min-h-[50vh] place-items-center"><Spinner className="size-8" /></div>;
  if (!google) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (!isSiteAdmin) {
    return (
      <div className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-4 text-center">
        <div className="card p-8">
          <ShieldAlert className="mx-auto text-neon" size={40} />
          <h1 className="display mt-4 text-4xl">{t('adm.denied')}</h1>
          <p className="mt-2 text-sm text-mute">{t('adm.deniedSub')}</p>
          <Link to="/" className="btn btn-primary mt-6">{t('nav.home')}</Link>
        </div>
      </div>
    );
  }

  const list = players || [];
  const real = list.filter((p) => !isDemo(p));
  const totalXp = list.reduce((s, p) => s + (p.xp || 0), 0);
  const totalGames = list.reduce((s, p) => s + (p.stats?.gamesPlayed || 0), 0);
  const demoCount = list.filter(isDemo).length;
  const active7 = list.filter((p) => p.updatedAt && Date.now() - new Date(p.updatedAt) < 7 * 864e5).length;
  const inDb = new Set((dbArtists || []).map((a) => a.slug));
  const sortBy = (key) => setSort((s) => ({ key, dir: s.key === key ? -s.dir : -1 }));

  const run = async (name, fn) => {
    setBusy(name);
    try { await fn(); await load(); } catch (e) { toast(`${t('common.error')} · ${e?.code || e?.message}`, 'error'); } finally { setBusy(''); }
  };
  const publish = () => run('publish', async () => toast(t('artists.published', { n: await publishCatalogToDb() })));
  const toggleBan = (p) => {
    const isBanned = banned.has(p.uid);
    if (!isBanned && !window.confirm(t('adm.banConfirm', { name: p.username }))) return;
    run(`ban-${p.uid}`, async () => { await (isBanned ? adminUnban : adminBan)(p.uid); toast(t(isBanned ? 'adm.unbanned' : 'adm.banned', { name: p.username })); });
  };
  const seed = () => run('seed', async () => {
    const r = await seedDemoAccounts({ apiKey: import.meta.env.VITE_FIREBASE_API_KEY, projectId: PROJECT });
    toast(t('adm.seeded', { n: r.length }));
  });

  const Th = ({ k, children, className = '' }) => (
    <th className={`px-4 py-3 font-mono text-[11px] font-normal uppercase tracking-wider text-mute ${className}`}>
      {k ? <button type="button" onClick={() => sortBy(k)} className="inline-flex items-center gap-1 hover:text-white">{children}<ArrowDownUp size={11} className={sort.key === k ? 'text-blood' : ''} /></button> : children}
    </th>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-blood"><LayoutDashboard size={14} />{t('adm.kicker')}</p>
          <h1 className="display mt-2 text-6xl leading-none sm:text-7xl"><span className="chrome">{t('adm.title')}</span></h1>
          <p className="mt-3 flex items-center gap-2 text-sm text-mute">
            {google.photo && <img src={google.photo} alt="" referrerPolicy="no-referrer" className="size-6 rounded-full" />}
            {t('adm.signedAs')} <span className="font-mono text-white">{google.email}</span>
            <span className="rounded-full bg-blood px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">admin</span>
          </p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={() => run('reload', async () => {})} disabled={!!busy}>
          {busy === 'reload' ? <Spinner className="size-4" /> : <RefreshCw size={15} />}{t('adm.refresh')}
        </button>
      </header>

      {error && <p className="mt-6 rounded-2xl border border-neon/30 bg-neon/10 px-4 py-3 font-mono text-sm" role="alert">{t('adm.loadError')} · {error}</p>}

      <section className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5" aria-label={t('adm.kpis')}>
        <Kpi icon={Users} label={t('adm.players')} value={players ? nf.format(list.length) : '…'} sub={t('adm.playersSub', { real: real.length, demo: demoCount })} />
        <Kpi icon={Activity} label={t('adm.active')} value={players ? nf.format(active7) : '…'} sub={t('adm.activeSub')} />
        <Kpi icon={Gamepad2} label={t('adm.games')} value={players ? nf.format(totalGames) : '…'} sub={t('adm.gamesSub')} />
        <Kpi icon={Star} label="XP" value={players ? nf.format(totalXp) : '…'} sub={t('adm.xpSub')} />
        <Kpi icon={Database} label={t('adm.artists')} value={dbArtists ? `${inDb.size}/${catalog.length}` : '…'} sub="Cloud Firestore" state={dbArtists && inDb.size < catalog.length ? 'warn' : ''} />
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="card overflow-hidden p-0" aria-labelledby="adm-players">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <h2 id="adm-players" className="display text-3xl">{t('adm.players')}</h2>
            <label className="relative">
              <span className="sr-only">{t('adm.search')}</span>
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
              <input className="input h-10 w-56 pl-9 text-sm" placeholder={t('adm.search')} value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-black/30"><tr>
                <Th k="username">{t('adm.colPlayer')}</Th><Th k="city">{t('adm.colCity')}</Th>
                <Th k="xp" className="text-right">XP</Th><Th k="games" className="text-right">{t('adm.colGames')}</Th>
                <Th k="updatedAt">{t('adm.colSeen')}</Th><Th>{t('adm.colAccount')}</Th><Th className="text-right">{t('adm.colBoard')}</Th>
              </tr></thead>
              <tbody>
                {!players && <tr><td colSpan={7} className="px-4 py-10 text-center"><Spinner className="mx-auto size-6" /></td></tr>}
                {players && !rows.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-mute">{t('adm.none')}</td></tr>}
                {rows.map((p) => (
                  <tr key={p.uid} className="border-t border-white/5 hover:bg-white/[.03]">
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-3">
                        <Avatar user={p} size={30} />
                        <span className="min-w-0">
                          <span className="block truncate font-bold">{p.username}</span>
                          <span className="block font-mono text-[10px] text-mute">{p.uid.slice(0, 10)}…</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-mute">{p.city || '—'}</td>
                    <td className="px-4 py-3 text-right font-mono">{nf.format(p.xp || 0)}<span className="ml-2 text-[10px] text-mute">niv {levelFromXp(p.xp || 0)}</span></td>
                    <td className="px-4 py-3 text-right font-mono">{p.stats?.gamesPlayed || 0}</td>
                    <td className="px-4 py-3 font-mono text-xs text-mute">{p.updatedAt ? new Date(p.updatedAt).toLocaleString() : '—'}</td>
                    <td className="px-4 py-3">
                      {isDemo(p) ? <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] uppercase">demo</span>
                        : p.uid === google.uid ? <span className="rounded-full bg-blood px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-ink">{t('adm.you')}</span>
                        : <span className="font-mono text-[10px] uppercase text-mute">{t('adm.player')}</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isDemo(p) && <span className="font-mono text-[10px] uppercase text-mute" title={t('adm.demoHiddenHint')}>{t('adm.demoHidden')}</span>}
                      {p.uid !== google.uid && !isDemo(p) && (
                        <button type="button" onClick={() => toggleBan(p)} disabled={!!busy}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase transition ${banned.has(p.uid) ? 'bg-neon/15 text-neon hover:bg-neon/25' : 'bg-white/5 text-mute hover:bg-neon/15 hover:text-neon'}`}
                          aria-label={t(banned.has(p.uid) ? 'adm.unban' : 'adm.ban', { name: p.username })}>
                          {busy === `ban-${p.uid}` ? <Spinner className="size-3" /> : banned.has(p.uid) ? <Undo2 size={11} /> : <Ban size={11} />}
                          {t(banned.has(p.uid) ? 'adm.bannedTag' : 'adm.visible')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="space-y-6">
          <section className="card overflow-hidden p-0" aria-labelledby="adm-system">
            <h2 id="adm-system" className="flex items-center gap-2 border-b border-white/10 px-5 py-4 display text-2xl"><ShieldCheck size={18} className="text-blood" />{t('adm.system')}</h2>
            <ul>
              <Status ok>Firebase · {PROJECT}</Status>
              <Status ok>{t('adm.googleOn')}</Status>
              <Status ok={pwLogin}>{pwLogin === null ? t('adm.pwUnknown') : pwLogin ? t('adm.pwOn') : t('adm.pwOff')}</Status>
              <Status ok={!error}>{t('adm.rules')}</Status>
              <Status ok={dbArtists ? inDb.size >= catalog.length : null}>{t('adm.artistsDb', { n: inDb.size, total: catalog.length })}</Status>
              <Status ok={demoCount >= DEMO_ACCOUNTS.length ? true : null}>{t('adm.demoAccounts', { n: demoCount, total: DEMO_ACCOUNTS.length })}</Status>
            </ul>
          </section>

          <section className="card space-y-3 p-5" aria-labelledby="adm-actions">
            <h2 id="adm-actions" className="display text-2xl">{t('adm.actions')}</h2>
            <button type="button" className="btn btn-primary w-full justify-center" onClick={publish} disabled={!!busy}>
              {busy === 'publish' ? <Spinner className="size-4" /> : <Database size={15} />}{t('artists.publish')}
            </button>
            <button type="button" className="btn btn-ghost w-full justify-center" onClick={seed} disabled={!!busy || pwLogin === false}>
              {busy === 'seed' ? <Spinner className="size-4" /> : <Users size={15} />}{t('adm.seed')}
            </button>
            {pwLogin === false && <p className="text-xs text-mute">{t('adm.seedNeedsPw')} <a className="text-blood underline" href={`${FIREBASE}/authentication/providers`} target="_blank" rel="noreferrer">Firebase</a></p>}
            <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
              <a className="btn btn-ghost btn-sm justify-center" href={`${FIREBASE}/authentication/users`} target="_blank" rel="noreferrer"><KeyRound size={13} />Auth</a>
              <a className="btn btn-ghost btn-sm justify-center" href={`${FIREBASE}/firestore`} target="_blank" rel="noreferrer"><Database size={13} />Firestore</a>
            </div>
          </section>

          <section className="card overflow-hidden p-0" aria-labelledby="adm-artists">
            <h2 id="adm-artists" className="border-b border-white/10 px-5 py-4 display text-2xl">{t('adm.artists')}</h2>
            <ul className="max-h-80 overflow-y-auto">
              {catalog.map((a) => (
                <li key={a.slug} className="flex items-center justify-between gap-3 border-t border-white/5 px-5 py-2.5 text-sm first:border-t-0">
                  <Link to={`/artists/${a.slug}`} className="truncate hover:text-blood">{a.name}</Link>
                  <span className={`font-mono text-[10px] uppercase ${inDb.has(a.slug) ? 'text-emerald-400' : 'text-neon'}`}>{inDb.has(a.slug) ? 'db ✓' : t('adm.missing')}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
      <p className="mt-6 font-mono text-[11px] text-mute">{t('adm.footnote', { who: usernameFromEmail(google.email) || google.email })}</p>
    </div>
  );
}
