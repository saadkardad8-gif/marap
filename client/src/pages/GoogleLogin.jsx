// Sign-in page for the GitHub Pages build: Google account through Firebase, in a 3D scene.
// The scene is plain JS: the card tilts toward the pointer and floating vinyls sit at different depths
// (parallax). Everything stays still with "reduce motion" and on touch screens.
import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Cloud, Lock, ShieldCheck, Smartphone } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { useDocumentMeta } from '../lib/hooks.js';
import { Spinner } from '../components/ui.jsx';
import { Logo } from '../components/Brand.jsx';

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
const VINYLS = [[8, 18, 140, 60, 14], [80, 12, 110, 90, 10], [70, 70, 170, 40, 18], [14, 72, 90, 110, 8], [46, 6, 70, 130, 12]];

export default function GoogleLogin() {
  const { t } = useI18n();
  const { google, googleBusy, googleEnabled, loginWithGoogle, syncError } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const scene = useRef(null);
  const [err, setErr] = useState(null);
  useDocumentMeta(t('login.title'));
  use3DScene(scene);

  useEffect(() => { if (google) nav(loc.state?.from || '/', { replace: true }); }, [google, nav, loc.state]);
  if (!googleEnabled) return <Navigate to="/" replace />;

  const go = async () => {
    setErr(null);
    try { await loginWithGoogle(); } catch (e) {
      setErr(e?.code === 'auth/unauthorized-domain' ? t('login.badDomain') : e?.code === 'auth/network-request-failed' ? t('login.offline') : ['auth/configuration-not-found', 'auth/operation-not-allowed'].includes(e?.code) ? t('login.notReady') : t('login.failed'));
    }
  };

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

          <button onClick={go} disabled={googleBusy} className="mt-8 flex w-full items-center justify-center gap-3 rounded-full bg-white px-5 py-3.5 font-bold text-[#1f1f1f] shadow-[0_12px_30px_-12px_rgba(255,255,255,.5)] transition hover:bg-white/90 disabled:opacity-60">
            {googleBusy ? <Spinner className="size-5" /> : <GoogleG />}{googleBusy ? t('login.connecting') : t('login.google')}
          </button>
          {(err || syncError) && <p className="mt-4 rounded-2xl border border-neon/30 bg-neon/10 px-4 py-3 text-center text-sm font-semibold" role="alert">{err || t('login.failed')}</p>}

          <ul className="mt-8 space-y-3 text-sm">
            <li className="flex items-center gap-3"><Cloud size={18} className="shrink-0 text-blood" />{t('login.perk1')}</li>
            <li className="flex items-center gap-3"><Smartphone size={18} className="shrink-0 text-blood" />{t('login.perk2')}</li>
            <li className="flex items-center gap-3"><ShieldCheck size={18} className="shrink-0 text-blood" />{t('login.perk3')}</li>
          </ul>
          <p className="mt-8 flex items-start gap-2 text-[11px] leading-relaxed text-mute"><Lock size={13} className="mt-0.5 shrink-0" />{t('login.privacy')}</p>
        </div>
      </div>
    </div>
  );
}
