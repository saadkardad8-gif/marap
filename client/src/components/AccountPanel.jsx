// "Account & security" console: what the signed-in account is, where its data lives and how it is
// protected, shown like an engineering status panel. Everything here is read from the live session.
import { useEffect, useState } from 'react';
import { Check, Copy, Database, Download, KeyRound, Lock, RefreshCw, Server, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { useToast } from '../lib/toast.jsx';
import { artistsDbEnabled, fetchDbArtists, publishCatalogToDb } from '../lib/artistsDb.js';
import { artists as catalog } from '../lib/content.js';
import { Spinner } from './ui.jsx';
import { usernameFromEmail } from '../lib/accounts.js';

const PROJECT = import.meta.env.VITE_FIREBASE_PROJECT_ID;

function ago(iso, t) {
  if (!iso) return t('acct.never');
  const s = Math.max(0, Math.round((Date.now() - new Date(iso)) / 1000));
  if (s < 60) return t('acct.secondsAgo', { n: s });
  if (s < 3600) return t('acct.minutesAgo', { n: Math.round(s / 60) });
  return new Date(iso).toLocaleString();
}

function Dot({ state }) {
  const c = state === 'ok' ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : state === 'warn' ? 'bg-blood shadow-[0_0_10px_#ffcc00]' : 'bg-neon shadow-[0_0_10px_#ff3b47]';
  return <span className={`inline-block size-2 shrink-0 rounded-full ${c}`} aria-hidden />;
}

function Row({ icon: I, label, children, state }) {
  return (
    <div className="grid grid-cols-[1.25rem_8.5rem_1fr] items-center gap-3 border-t border-white/5 px-4 py-3 text-sm first:border-t-0 sm:grid-cols-[1.25rem_11rem_1fr]">
      <I size={15} className="text-mute" aria-hidden />
      <span className="font-mono text-[11px] uppercase tracking-wider text-mute">{label}</span>
      <span className="flex min-w-0 items-center gap-2 font-mono text-[13px]">{state && <Dot state={state} />}<span className="min-w-0 truncate">{children}</span></span>
    </div>
  );
}

export default function AccountPanel() {
  const { t } = useI18n();
  const toast = useToast();
  const { user, google, isSiteAdmin, syncError } = useAuth();
  const [lastSync, setLastSync] = useState(() => localStorage.getItem('marap_last_sync'));
  const [, tick] = useState(0);
  const [copied, setCopied] = useState(false);
  const [db, setDb] = useState({ loading: true, count: null });
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    const on = (e) => setLastSync(e.detail);
    window.addEventListener('marap:synced', on);
    const id = setInterval(() => tick((n) => n + 1), 15000); // keeps "x s ago" fresh
    return () => { window.removeEventListener('marap:synced', on); clearInterval(id); };
  }, []);

  const loadDb = async () => {
    setDb({ loading: true, count: null });
    const rows = await fetchDbArtists({ fresh: true });
    setDb({ loading: false, count: rows ? rows.length : null });
  };
  useEffect(() => { if (artistsDbEnabled) loadDb(); }, []);

  if (!google) return null;
  const handle = usernameFromEmail(google.email);

  const copyUid = async () => {
    try { await navigator.clipboard.writeText(google.uid); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ }
  };
  const exportData = () => {
    const data = { exportedAt: new Date().toISOString(), account: { uid: google.uid, email: google.email }, player: JSON.parse(localStorage.getItem('marap_player') || 'null'), history: JSON.parse(localStorage.getItem('marap_history') || '[]') };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = `marap-${user?.username || 'export'}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const publish = async () => {
    setPublishing(true);
    try { const n = await publishCatalogToDb(); toast(t('artists.published', { n })); await loadDb(); }
    catch (e) { toast(e?.code === 'permission-denied' ? t('artists.publishDenied') : `${t('common.error')} (${e?.code || e?.message})`, 'error'); }
    finally { setPublishing(false); }
  };

  const dbState = db.loading ? 'warn' : db.count == null ? 'err' : db.count >= catalog.length ? 'ok' : 'warn';

  return (
    <section className="card mt-6 overflow-hidden p-0" aria-labelledby="acct-title">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/30 px-5 py-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="text-blood" size={22} aria-hidden />
          <div>
            <h2 id="acct-title" className="display text-3xl leading-none">{t('acct.title')}</h2>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-mute">{t('acct.sub')}</p>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider ${isSiteAdmin ? 'bg-blood text-ink' : 'bg-white/10 text-white'}`}>{isSiteAdmin ? 'admin' : t('acct.player')}</span>
      </header>

      <div>
        <Row icon={UserRound} label={t('acct.identity')} state="ok">{handle ? `@${handle}` : `${google.name ? `${google.name} · ` : ''}${google.email}`}</Row>
        <Row icon={KeyRound} label={t('acct.provider')} state="ok">{handle ? t('acct.passwordProvider') : `Google OAuth 2.0 · ${t('acct.noPassword')}`}</Row>
        <Row icon={Lock} label="UID">
          <button type="button" onClick={copyUid} className="inline-flex max-w-full items-center gap-2 rounded-md bg-white/5 px-2 py-0.5 hover:bg-white/10" aria-label={t('acct.copyUid')}>
            <span className="truncate">{google.uid}</span>{copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} className="text-mute" />}
          </button>
        </Row>
        <Row icon={RefreshCw} label={t('acct.sync')} state={syncError ? 'err' : lastSync ? 'ok' : 'warn'}>{syncError ? `${t('acct.syncError')} · ${syncError}` : `${t('acct.lastSave')} ${ago(lastSync, t)}`}</Row>
        <Row icon={Server} label={t('acct.storage')} state="ok">Cloud Firestore · {PROJECT} · players/{google.uid.slice(0, 6)}…</Row>
        <Row icon={ShieldCheck} label={t('acct.rules')} state="ok">{t('acct.rulesValue')}</Row>
        {isSiteAdmin && (
          <Row icon={Database} label={t('acct.artistsDb')} state={dbState}>
            {db.loading ? t('acct.checking') : db.count == null ? t('acct.unreachable') : t('acct.artistsCount', { n: db.count, total: catalog.length })}
          </Row>
        )}
      </div>

      <footer className="flex flex-wrap gap-2 border-t border-white/10 bg-black/20 px-5 py-4">
        <button type="button" className="btn btn-ghost btn-sm" onClick={exportData}><Download size={14} />{t('acct.export')}</button>
        {isSiteAdmin && (
          <button type="button" className="btn btn-primary btn-sm" onClick={publish} disabled={publishing}>
            {publishing ? <Spinner className="size-4" /> : <Database size={14} />}{t('artists.publish')}
          </button>
        )}
      </footer>
    </section>
  );
}
