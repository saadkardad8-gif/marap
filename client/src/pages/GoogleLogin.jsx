// Sign-in page for the GitHub Pages build: Google, Apple, Facebook or username + password through Firebase, in a 3D scene.
// The scene is plain JS: the card tilts toward the pointer and floating vinyls sit at different depths
// (parallax). Everything stays still with "reduce motion" and on touch screens.
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Cloud, Eye, EyeOff, KeyRound, Lock, ShieldCheck, Smartphone, UserRound } from 'lucide-react';
import { checkPassword, checkUsername, DEMO_ACCOUNTS, DEMO_PASSWORD } from '../lib/accounts.js';
import { useAuth } from '../lib/auth.jsx';
import { socialEnabled } from '../lib/firebase.js';
import { useI18n } from '../lib/i18n.jsx';
import { useDocumentMeta } from '../lib/hooks.js';
import { Spinner } from '../components/ui.jsx';
import { Logo } from '../components/Brand.jsx';

const AppleLogo = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="currentColor"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" /></svg>
);
const FacebookLogo = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true" fill="currentColor"><path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" /></svg>
);

const GoogleG = () => (
  <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

/** Pointer-driven 3D: writes CSS variables (--rx, --ry, --px, --py) that the scene reads. */
function use3DScene(ref) {
  useEffect(() => {
    const node = ref.current;
    const still = !window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!node || still) return undefined;
    let raf = 0;
    let target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    const frame = () => {
      cur.x += (target.x - cur.x) * 0.08;
      cur.y += (target.y - cur.y) * 0.08;
      node.style.setProperty('--rx', `${(-cur.y * 10).toFixed(2)}deg`);
      node.style.setProperty('--ry', `${(cur.x * 14).toFixed(2)}deg`);
      node.style.setProperty('--px', cur.x.toFixed(3));
      node.style.setProperty('--py', cur.y.toFixed(3));
      raf = Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) > 0.001 ? requestAnimationFrame(frame) : 0;
    };
    const onMove = (e) => {
      target = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 };
      if (!raf) raf = requestAnimationFrame(frame);
    };
    window.addEventListener('pointermove', onMove);
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, [ref]);
}

// Floating vinyls: [left %, top %, size px, depth (parallax strength), spin seconds]
const ERRORS = {
  'auth/invalid-credential': 'login.badCreds', 'auth/wrong-password': 'login.badCreds', 'auth/user-not-found': 'login.badCreds',
  'auth/invalid-login-credentials': 'login.badCreds', 'auth/email-already-in-use': 'login.taken', 'auth/too-many-requests': 'login.tooMany',
  'auth/weak-password': 'login.pw.weak', 'auth/unauthorized-domain': 'login.badDomain', 'auth/network-request-failed': 'login.offline',
  'auth/configuration-not-found': 'login.notReady', 'auth/operation-not-allowed': 'login.notReady',
};

/** 0-4 rough strength score for the meter shown while creating an account. */
function strength(p) {
  let n = 0;
  if (p.length >= 8) n++;
  if (p.length >= 12) n++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) n++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) n++;
  return n;
}

/** Username + password form: sign in, create an account, or try a demo account. */
function PasswordForm({ busy, onError }) {
  const { t } = useI18n();
  const { loginWithPassword } = useAuth();
  const [mode, setMode] = useState('in');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [fieldErr, setFieldErr] = useState({});

  const submit = async (e, creds) => {
    e?.preventDefault();
    onError(null);
    const u = creds?.username ?? username;
    const p = creds?.password ?? password;
    const create = !creds && mode === 'up';
    const fe = {};
    if (create) {
      const cu = checkUsername(u); if (cu) fe.username = t(`login.user.${cu}`);
      const cp = checkPassword(p); if (cp) fe.password = t(`login.pw.${cp}`);
    } else {
      if (!u.trim()) fe.username = t('login.required');
      if (!p) fe.password = t('login.required');
    }
    setFieldErr(fe);
    if (Object.keys(fe).length) return;
    try { await loginWithPassword(u.trim(), p, { create }); }
    catch (err) { onError(t(ERRORS[err?.code] || 'login.failed')); }
  };

  const score = strength(password);
  return (
    <div className="mt-6">
      <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-mute"><span className="h-px flex-1 bg-white/10" />{t('login.or')}<span className="h-px flex-1 bg-white/10" /></div>
      <div className="mt-5 grid grid-cols-2 rounded-full bg-black/40 p-1 text-sm font-bold" role="tablist">
        {['in', 'up'].map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setFieldErr({}); onError(null); }}
            className={`rounded-full py-2 transition ${mode === m ? 'bg-blood text-ink' : 'text-mute hover:text-white'}`}>{t(m === 'in' ? 'login.tabIn' : 'login.tabUp')}</button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
        <label className="block">
          <span className="sr-only">{t('login.username')}</span>
          <span className="relative block">
            <UserRound size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute" />
            <input className="input pl-11" placeholder={t('login.username')} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={24}
              value={username} onChange={(e) => setUsername(e.target.value)} aria-invalid={!!fieldErr.username} />
          </span>
          {fieldErr.username && <span className="mt-1 block text-xs text-neon">{fieldErr.username}</span>}
        </label>
        <label className="block">
          <span className="sr-only">{t('login.password')}</span>
          <span className="relative block">
            <KeyRound size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute" />
            <input className="input px-11" type={show ? 'text' : 'password'} placeholder={t('login.password')} maxLength={128}
              autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!fieldErr.password} />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-mute hover:text-white" aria-label={t(show ? 'login.hide' : 'login.show')}>
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
          {fieldErr.password && <span className="mt-1 block text-xs text-neon">{fieldErr.password}</span>}
        </label>
        {mode === 'up' && (
          <div aria-live="polite">
            <div className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < score ? (score >= 3 ? 'bg-emerald-400' : 'bg-blood') : 'bg-white/10'}`} />)}</div>
            <p className="mt-1 text-[11px] text-mute">{t('login.pwRule')}</p>
          </div>
        )}
        <button className="btn btn-primary w-full justify-center" disabled={busy}>{busy && <Spinner className="size-4" />}{t(mode === 'up' ? 'login.create' : 'login.signIn')}</button>
      </form>

      <div className="mt-6 rounded-2xl border border-dashed border-white/15 p-4">
        <p className="text-[11px] font-bold uppercase tracking-widest text-mute">{t('login.demoTitle')}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((d) => (
            <button key={d.username} type="button" disabled={busy} onClick={() => submit(null, { username: d.username, password: DEMO_PASSWORD })}
              className="rounded-full bg-white/5 px-3 py-1.5 font-mono text-xs hover:bg-blood hover:text-ink disabled:opacity-50">{d.username}</button>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-mute">{t('login.demoHint')}</p>
      </div>
    </div>
  );
}

const VINYLS = [[8, 18, 140, 60, 14], [80, 12, 110, 90, 10], [70, 70, 170, 40, 18], [14, 72, 90, 110, 8], [46, 6, 70, 130, 12]];

export default function GoogleLogin() {
  const { t } = useI18n();
  const { google, googleBusy, googleEnabled, loginWithSocial, syncError, switchAccount } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const scene = useRef(null);
  const [err, setErr] = useState(null);
  const [revoked] = useState(() => { const r = sessionStorage.getItem('marap_revoked') === '1'; sessionStorage.removeItem('marap_revoked'); return r; });
  const adding = new URLSearchParams(loc.search).get('add') === '1';
  const [on, setOn] = useState({ apple: false, facebook: false });
  useEffect(() => { socialEnabled('apple').then((v) => setOn((o) => ({ ...o, apple: v }))); socialEnabled('facebook').then((v) => setOn((o) => ({ ...o, facebook: v }))); }, []);
  useDocumentMeta(t('login.title'));
  use3DScene(scene);

  useEffect(() => { if (google) { sessionStorage.removeItem('marap_adding_from'); nav(loc.state?.from || '/', { replace: true }); } }, [google, nav, loc.state]);
  if (!googleEnabled) return <Navigate to="/" replace />;

  const go = async (kind = 'google') => {
    setErr(null);
    try { await loginWithSocial(kind); } catch (e) {
      const c = e?.code;
      setErr(c === 'auth/unauthorized-domain' ? t('login.badDomain') : c === 'auth/network-request-failed' ? t('login.offline')
        : c === 'auth/account-exists-with-different-credential' ? t('login.exists')
        : kind !== 'google' && ['auth/configuration-not-found', 'auth/operation-not-allowed'].includes(c) ? t('login.providerOff')
        : ['auth/configuration-not-found', 'auth/operation-not-allowed'].includes(c) ? t('login.notReady') : t('login.failed'));
    }
  };
  const cancelAdd = () => { const back = sessionStorage.getItem('marap_adding_from') || '0'; sessionStorage.removeItem('marap_adding_from'); switchAccount(back); };

  return (
    <div ref={scene} className="relative isolate grid min-h-[calc(100svh-4rem)] place-items-center overflow-hidden px-4 py-16 [perspective:1100px]"
      style={{ '--rx': '0deg', '--ry': '0deg', '--px': 0, '--py': 0 }}>
      {/* depth layers */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_40%,rgba(255,204,0,.14),transparent_70%)]" />
      {VINYLS.map(([l, tp, size, depth, spin], i) => (
        <div key={i} aria-hidden="true" className="pointer-events-none absolute -z-10"
          style={{ left: `${l}%`, top: `${tp}%`, width: size, height: size, transform: `translate3d(calc(var(--px) * ${-depth}px), calc(var(--py) * ${-depth}px), 0)` }}>
          <div className="size-full animate-spin rounded-full bg-[repeating-radial-gradient(circle,#111_0_2px,#1d1d1d_3px_5px)] opacity-70 shadow-[0_30px_60px_-20px_rgba(0,0,0,.9)]" style={{ animationDuration: `${spin}s` }}>
            <div className="absolute inset-[35%] rounded-full bg-blood" />
          </div>
        </div>
      ))}

      {/* the card */}
      <div className="w-full max-w-md [transform-style:preserve-3d] transition-transform duration-75" style={{ transform: 'rotateX(var(--rx)) rotateY(var(--ry))' }}>
        <div className="card relative overflow-hidden p-8 sm:p-10">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blood via-gold to-atlas" />
          <div className="flex justify-center"><Logo size="lg" /></div>
          <h1 className="display mt-6 text-center text-5xl leading-none sm:text-6xl">{t('login.title')}</h1>
          <p className="mx-auto mt-3 max-w-xs text-center text-mute">{t('login.sub')}</p>
          {revoked && <p className="mt-5 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-center text-sm font-semibold" role="status">{t('login.revoked')}</p>}

          {adding && (
            <div className="mt-5 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3 text-center text-sm" role="status">
              <p className="font-extrabold text-gold">{t('login.addTitle')}</p>
              <p className="mt-1 text-mute">{t('login.addHint')}</p>
              <button type="button" onClick={cancelAdd} className="mt-2 text-xs font-bold underline">{t('login.cancelAdd')}</button>
            </div>
          )}
          <button onClick={() => go('google')} disabled={googleBusy} className="mt-8 flex w-full items-center justify-center gap-3 rounded-full bg-white px-5 py-3.5 font-bold text-[#1f1f1f] shadow-[0_12px_30px_-12px_rgba(255,255,255,.5)] transition hover:bg-white/90 disabled:opacity-60">
            {googleBusy ? <Spinner className="size-5" /> : <GoogleG />}{googleBusy ? t('login.connecting') : t('login.google')}
          </button>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button onClick={() => go('apple')} disabled={googleBusy || !on.apple} title={on.apple ? undefined : t('login.providerOff')}
              className="relative flex items-center justify-center gap-2.5 rounded-full border border-white/20 bg-black px-4 py-3 text-sm font-bold text-white transition hover:border-white/50 disabled:cursor-not-allowed disabled:opacity-50">
              <AppleLogo />Apple{!on.apple && <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-extrabold uppercase">{t('login.soon')}</span>}
            </button>
            <button onClick={() => go('facebook')} disabled={googleBusy || !on.facebook} title={on.facebook ? undefined : t('login.providerOff')}
              className="relative flex items-center justify-center gap-2.5 rounded-full bg-[#1877F2] px-4 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
              <FacebookLogo />Facebook{!on.facebook && <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-extrabold uppercase">{t('login.soon')}</span>}
            </button>
          </div>
          <PasswordForm busy={googleBusy} onError={setErr} />
          {(err || syncError) && <p className="mt-4 rounded-2xl border border-neon/30 bg-neon/10 px-4 py-3 text-center text-sm font-semibold" role="alert">{err || t('login.failed')}</p>}

          <ul className="mt-8 space-y-3 text-sm">
            <li className="flex items-center gap-3"><Cloud size={18} className="shrink-0 text-blood" />{t('login.perk1')}</li>
            <li className="flex items-center gap-3"><Smartphone size={18} className="shrink-0 text-blood" />{t('login.perk2')}</li>
            <li className="flex items-center gap-3"><ShieldCheck size={18} className="shrink-0 text-blood" />{t('login.perk3')}</li>
          </ul>
          <p className="mt-8 flex items-start gap-2 text-[11px] leading-relaxed text-mute"><Lock size={13} className="mt-0.5 shrink-0" />{t('login.privacy')} <Link to="/privacy" className="font-bold underline">{t('legal.privacy')}</Link> · <Link to="/data-deletion" className="font-bold underline">{t('legal.deletion')}</Link></p>
        </div>
      </div>
    </div>
  );
}
