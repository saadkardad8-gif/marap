import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Cloud, Menu, X, Trophy, Globe, LogOut, User, Settings, Shield, ChevronDown, Flame, Instagram, Youtube, Music2, Twitter, LayoutDashboard, UserPlus, Check } from 'lucide-react';
import { Logo, MoroccoStar } from './Brand.jsx';
import { Avatar } from './ui.jsx';
import { usernameFromEmail } from '../lib/accounts.js';
import { leaderboardEnabled } from '../lib/leaderboard.js';
import { InstallButton } from './AppInstall.jsx';
import AllGames from './AllGames.jsx';
import { useAuth } from '../lib/auth.jsx';
import { LANGS, useI18n } from '../lib/i18n.jsx';
import { levelFromXp } from '../lib/progression.js';
import { SOCIAL, STATIC } from '../config.js';

// Quick links next to "All games": the featured games (a dot marks the new ones). Labels are game titles
// (the same in every language) or translation keys.
const quick = [['/battle', 'Rapper Battle', true], ['/mystery', 'Mystery MC', true], ['/tier-list', 'Tier List', false], ['/daily', 'nav.daily', false]];
const links = STATIC
  ? [['/games', 'nav.games'], ['/daily', 'nav.daily'], ['/artists', 'nav.artists'], ...(leaderboardEnabled ? [['/leaderboard', 'nav.leaderboard']] : [])]
  : [['/games', 'nav.games'], ['/daily', 'nav.daily'], ['/artists', 'nav.artists'], ['/leaderboard', 'nav.leaderboard'], ['/community', 'nav.community']];

/** Thin yellow bar under the header that fills as the page scrolls. */
function ScrollProgress() {
  const bar = useRef(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={bar} className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-blood will-change-transform rtl:origin-right" style={{ transform: 'scaleX(0)' }} aria-hidden="true" />;
}

function LangSwitch({ compact = false }) {
  const { lang, setLang } = useI18n();
  return (
    <div className="flex items-center gap-0.5 rounded-full border border-line bg-coal p-1" role="group" aria-label="Language">
      {!compact && <Globe size={14} className="mx-1.5 text-mute" />}
      {LANGS.map((l) => (
        <button key={l.code} onClick={() => setLang(l.code)} aria-pressed={lang === l.code}
          className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${lang === l.code ? 'bg-blood text-ink' : 'text-mute hover:text-white'}`}>{l.short}</button>
      ))}
    </div>
  );
}

function UserMenu() {
  const { user, logout, isAdmin, google, googleEnabled, isSiteAdmin, accounts, activeSlot, switchAccount, addAccount, canAddAccount } = useAuth();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const nav = useNavigate();
  useEffect(() => {
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const item = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-white/5';
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full border border-line bg-coal py-1 pe-3 ps-1 hover:border-blood/60" aria-expanded={open} aria-haspopup="menu">
        <Avatar user={user?.photo || !google?.photo ? user : { ...user, photo: google.photo }} size={30} />
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-xs font-extrabold">{user.username}</span>
          <span className="block text-[10px] font-bold text-gold">{t('common.level')} {levelFromXp(user.xp)} · {user.xp} XP</span>
        </span>
        <ChevronDown size={14} className="text-mute" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="card absolute end-0 top-12 z-50 w-56 p-2" onClick={() => setOpen(false)}>
            <Link to={`/u/${user.username}`} className={item}><User size={15} />{t('nav.profile')}</Link>
            {isSiteAdmin && <Link to="/admin" className={`${item} text-blood`}><LayoutDashboard size={15} />{t('adm.title')}</Link>}
            <Link to="/settings" className={item}><Settings size={15} />{t('nav.settings')}</Link>
            {isAdmin && <Link to="/admin" className={`${item} text-gold`}><Shield size={15} />{t('nav.admin')}</Link>}
            {google && <p className="flex items-center gap-2 px-3 pb-1 pt-2 text-[11px] text-mute"><Cloud size={13} className="text-mint" /><span className="truncate">{t('login.synced', { email: usernameFromEmail(google.email) ? `@${usernameFromEmail(google.email)}` : google.email })}</span></p>}
            {STATIC && googleEnabled && google && (
              <div className="mt-1 border-t border-line pt-1" aria-label={t('acct.accounts')}>
                <p className="px-3 pb-1 pt-1.5 text-[10px] font-extrabold uppercase tracking-wider text-mute">{t('acct.accounts')}</p>
                {accounts.map((a) => {
                  const current = a.slot === activeSlot;
                  return (
                    <button key={a.slot} type="button" disabled={current} onClick={() => switchAccount(a.slot)} title={current ? t('acct.current') : t('acct.switchTo')}
                      className={`${item} ${current ? 'cursor-default' : ''}`}>
                      {a.photo ? <img src={a.photo} alt="" referrerPolicy="no-referrer" className="size-5 shrink-0 rounded-full object-cover" /> : <span className="grid size-5 shrink-0 place-items-center rounded-full bg-gold/20 text-[10px] font-extrabold text-gold">{(a.name || a.email || '?').slice(0, 1).toUpperCase()}</span>}
                      <span className="min-w-0 flex-1 truncate text-start">{usernameFromEmail(a.email) ? `@${usernameFromEmail(a.email)}` : (a.name || a.email)}</span>
                      {current && <Check size={14} className="shrink-0 text-mint" />}
                    </button>
                  );
                })}
                <button type="button" disabled={!canAddAccount} onClick={() => addAccount()} title={canAddAccount ? undefined : t('acct.full')} className={`${item} text-gold disabled:opacity-50`}><UserPlus size={15} />{t('acct.add')}</button>
              </div>
            )}
            {STATIC && googleEnabled && !google && <Link to="/login" className={`${item} text-blood`}><Cloud size={15} />{t('login.saveCta')}</Link>}
            {(!STATIC || google) && <button className={`${item} text-red-300`} onClick={async () => { await logout(); nav('/'); }}><LogOut size={15} />{t('nav.logout')}</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Navbar() {
  const { user, ready, google, googleEnabled } = useAuth();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loc = useLocation();
  useEffect(() => { setOpen(false); setAll(false); }, [loc.pathname]);
  const closeAll = useCallback(() => setAll(false), []);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const linkCls = ({ isActive }) => `relative rounded-full px-3.5 py-2 text-sm font-bold transition ${isActive ? 'text-white' : 'text-mute hover:text-white'}`;
  return (
    <>
    <header className={`sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition ${scrolled ? 'bg-ink/90 backdrop-blur-xl' : 'bg-transparent'}`}>
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="me-1 pt-2" aria-label="Bladi Bars home"><Logo /></Link>
        <span className="hidden h-7 w-px bg-white/10 lg:block" />
        <button onClick={() => setAll(true)} className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[.06] px-4 py-2 text-sm font-bold hover:bg-white/10 sm:flex" aria-haspopup="dialog">
          {t('nav.allGames')}<ChevronDown size={15} />
        </button>
        <div className="hidden items-center xl:flex">
          {quick.map(([to, label, isNew]) => (
            <NavLink key={to} to={to} className={linkCls}>
              {({ isActive }) => (<>{label.includes('.') ? t(label) : label}{isNew && <span className="absolute end-1 top-1.5 size-1.5 rounded-full bg-blood" />}{isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-white/[.07]" />}</>)}
            </NavLink>
          ))}
          <NavLink to="/artists" className={linkCls}>{t('nav.artists')}</NavLink>
        </div>
        <div className="ms-auto flex items-center gap-2">
          {(!STATIC || leaderboardEnabled) && <Link to="/leaderboard" className="hidden flex-col items-center px-2 text-[9px] font-extrabold uppercase tracking-wider text-gold md:flex"><Trophy size={18} />{t('nav.leaderboard')}</Link>}
          <InstallButton className="hidden sm:inline-flex" />
          {STATIC && googleEnabled && !google && <Link to="/login" className="btn btn-primary btn-sm">{t('nav.login')}</Link>}
          <div className="hidden md:block"><LangSwitch compact /></div>
          {!ready ? <span className="h-9 w-24 animate-pulse rounded-full bg-white/5" /> : user ? <UserMenu /> : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm hidden sm:inline-flex">{t('nav.login')}</Link>
              <Link to="/register" className="btn btn-primary btn-sm">{t('nav.register')}</Link>
            </>
          )}
          <button className="rounded-full p-2 hover:bg-white/10 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label={t('nav.menu')} aria-expanded={open}>{open ? <X /> : <Menu />}</button>
        </div>
      </nav>
      <ScrollProgress />
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-b border-white/5 bg-ink/95 backdrop-blur-xl lg:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4">
              <button onClick={() => { setOpen(false); setAll(true); }} className="display flex items-center gap-2 rounded-xl px-3 py-2 text-start text-3xl text-blood">{t('nav.allGames')}<ChevronDown size={22} /></button>
              {[...quick.map(([to, label]) => [to, label]), ...links.filter(([to]) => to !== '/games' && to !== '/daily')].map(([to, key], i) => (
                <motion.div key={to} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.04 }}>
                  <NavLink to={to} className={({ isActive }) => `display block rounded-xl px-3 py-2 text-3xl ${isActive ? 'text-blood' : ''}`}>{key.includes('.') ? t(key) : key}</NavLink>
                </motion.div>
              ))}
              <InstallButton full className="mt-3" />
              <div className="mt-3 flex items-center justify-between">
                <LangSwitch />
                {!user && <Link to="/login" className="btn btn-ghost btn-sm">{t('nav.login')}</Link>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
    {/* Outside the header: its backdrop blur would otherwise trap this fixed panel */}
    <AllGames open={all} onClose={closeAll} />
    </>
  );
}

const socialIcon = { Instagram, YouTube: Youtube, TikTok: Music2, X: Twitter };

function Footer() {
  const { t } = useI18n();
  const col = 'mb-3 text-xs font-extrabold uppercase tracking-widest text-mute';
  const a = 'block py-1 text-sm font-semibold text-white/80 hover:text-neon';
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-white/5 bg-coal/70">
      <MoroccoStar className="pointer-events-none absolute -end-20 -top-24 w-96 opacity-[.07]" color="#e11d2e" width={2} />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo size="lg" />
          <p className="mt-4 max-w-xs text-sm text-mute">{t('footer.tag')}</p>
          <div className="mt-5 flex gap-2">
            {SOCIAL.map((s) => { const I = socialIcon[s.name]; return (
              <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name} className="grid size-10 place-items-center rounded-full border border-line bg-panel transition hover:border-blood hover:text-neon"><I size={17} /></a>
            ); })}
          </div>
        </div>
        <div><p className={col}>{t('footer.play')}</p>
          <Link to="/games" className={a}>{t('nav.games')}</Link><Link to="/daily" className={a}>{t('nav.daily')}</Link>{(!STATIC || leaderboardEnabled) && <Link to="/leaderboard" className={a}>{t('nav.leaderboard')}</Link>}</div>
        <div><p className={col}>{t('footer.explore')}</p>
          <Link to="/artists" className={a}>{t('nav.artists')}</Link>{STATIC ? <Link to="/settings" className={a}>{t('nav.settings')}</Link> : <><Link to="/community" className={a}>{t('nav.community')}</Link><Link to="/register" className={a}>{t('nav.register')}</Link></>}</div>
        <div><p className={col}>{t('settings.language')}</p><LangSwitch /></div>
      </div>
      <div className="border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-mute sm:px-6 md:flex-row md:justify-between">
          <span>© {new Date().getFullYear()} Bladi Bars · {t('footer.rights')}<br />{t('footer.photos')}</span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link to="/privacy" className="font-semibold hover:text-neon">{t('legal.privacy')}</Link>
            <Link to="/data-deletion" className="font-semibold hover:text-neon">{t('legal.deletion')}</Link>
            <span className="flex items-center gap-1.5"><Flame size={12} className="text-neon" />{t('footer.disclaimer')}</span>
          </span>
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-full focus:bg-blood focus:px-4 focus:py-2">Skip to content</a>
      <Navbar />
      <main id="main" className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}
