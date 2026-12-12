// Building blocks shared by every game screen: header, confetti, counters, result card, and score saving.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { ArrowLeft, Crown as CrownIcon, Gamepad2, RotateCcw, Share2, Trophy } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { useToast } from '../lib/toast.jsx';
import { ACHIEVEMENT_ICONS } from '../lib/progression.js';
import { STATIC } from '../config.js';
import { Icon } from './ui.jsx';

export function Counter({ value, className = '' }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v).toLocaleString());
  useEffect(() => { const c = animate(mv, value, { duration: 0.6, ease: 'easeOut' }); return c.stop; }, [value, mv]);
  return <motion.span className={className}>{rounded}</motion.span>;
}

export function Burst({ show, color = '#f5b301' }) {
  const parts = useMemo(() => Array.from({ length: 28 }, (_, i) => ({ a: (i / 28) * Math.PI * 2, d: 120 + Math.random() * 160, s: 6 + Math.random() * 8, c: [color, '#e11d2e', '#22c55e', '#fff'][i % 4] })), [color]);
  if (!show) return null;
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      {parts.map((p, i) => (
        <motion.span key={i} className="absolute rounded-sm" style={{ width: p.s, height: p.s, background: p.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: Math.cos(p.a) * p.d, y: Math.sin(p.a) * p.d + 60, opacity: 0, rotate: 360 }} transition={{ duration: 1.3, ease: 'easeOut' }} />
      ))}
    </div>
  );
}

/** Page frame for a game: back link, big title, optional subtitle and right-hand slot. */
export function GameHeader({ title, sub, right, accent = '#e11d2e' }) {
  const { t } = useI18n();
  return (
    <header className="relative mb-8">
      <div className="pointer-events-none absolute -inset-x-20 -top-24 h-64 opacity-60" style={{ background: `radial-gradient(50% 60% at 30% 40%, ${accent}40, transparent 70%)` }} />
      <Link to="/games" className="relative mb-3 inline-flex items-center gap-2 text-sm font-bold text-mute hover:text-white"><ArrowLeft size={16} className="rtl:rotate-180" />{t('nav.games')}</Link>
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display chrome text-6xl sm:text-8xl">{title}</h1>
          {sub && <p className="mt-2 max-w-xl text-mute">{sub}</p>}
        </div>
        {right}
      </div>
    </header>
  );
}

/**
 * Saves a finished client-run game to the player's profile (XP, stats, achievements, history).
 * On the server build there is no endpoint for these games yet, so it simply returns null.
 */
export function useRecordResult() {
  const { refresh } = useAuth();
  const sent = useRef(false);
  const record = useCallback(async (body) => {
    if (sent.current || !STATIC) return null;
    sent.current = true;
    try { const r = await api('/play/extra', { method: 'POST', body }); refresh(); return r; } catch { return null; }
  }, [refresh]);
  const reset = useCallback(() => { sent.current = false; }, []);
  return { record, reset };
}

/** Shares text with the system share sheet, or copies it. */
export function useShare() {
  const { t } = useI18n();
  const toast = useToast();
  return useCallback(async (text) => {
    const url = `${location.origin}${import.meta.env.BASE_URL}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Bladi Bars', text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); toast(t('result.copied')); }
    } catch { /* share sheet dismissed */ }
  }, [t, toast]);
}

/** End-of-game card: headline, big number, stat tiles, XP/level/achievements, replay and share. */
export function ResultCard({ kicker, headline, value, unit, stats = [], result, onAgain, shareText, celebrate = false, children }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const share = useShare();
  const [shown, setShown] = useState(false);
  useEffect(() => { const id = setTimeout(() => setShown(true), 50); return () => clearTimeout(id); }, []);
  const progress = result?.progress;
  return (
    <motion.div initial={{ opacity: 0, scale: .95 }} animate={{ opacity: 1, scale: 1 }} className="card relative mx-auto max-w-3xl overflow-hidden p-8 text-center sm:p-12">
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_0%,rgba(255,204,0,.35),transparent)]" />
      <Burst show={celebrate && shown} />
      <div className="relative">
        {kicker && <p className="text-xs font-extrabold uppercase tracking-widest text-mute">{kicker}</p>}
        <h2 className="display mt-2 text-5xl sm:text-7xl">{headline}</h2>
        {value !== undefined && (
          <>
            <p className="display mt-6 text-8xl text-gold sm:text-9xl">{typeof value === 'number' ? <Counter value={value} /> : value}</p>
            {unit && <p className="text-sm font-bold uppercase tracking-widest text-mute">{unit}</p>}
          </>
        )}
        {children}
        {(stats.length > 0 || result?.xpEarned) && (
          <div className={`mt-8 grid gap-3 ${stats.length + (result?.xpEarned ? 1 : 0) >= 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {stats.map(([label, v, I]) => (
              <div key={label} className="rounded-2xl border border-white/10 bg-black/30 p-4">{I && <I size={18} className="mx-auto text-neon" />}<p className="display mt-2 text-3xl">{v}</p><p className="text-[11px] font-bold uppercase text-mute">{label}</p></div>
            ))}
            {result?.xpEarned > 0 && <div className="rounded-2xl border border-gold/30 bg-gold/10 p-4"><p className="display mt-2 text-3xl text-gold">+{result.xpEarned}</p><p className="text-[11px] font-bold uppercase text-mute">{t('result.xp')}</p></div>}
          </div>
        )}
        {progress?.leveledUp && (
          <motion.p initial={{ scale: .8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: .6 }} className="mt-6 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2 font-extrabold text-black"><CrownIcon size={18} />{t('result.levelUp', { n: progress.level })}</motion.p>
        )}
        {progress?.unlocked?.length > 0 && (
          <div className="mt-6">
            <p className="label">{t('result.unlocked')}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {progress.unlocked.map((k, i) => (
                <motion.span key={k} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: .8 + i * .15 }} className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/10 px-4 py-2 text-sm font-bold text-gold">
                  <Icon name={ACHIEVEMENT_ICONS[k]} size={16} />{t(`ach.${k}`)}
                </motion.span>
              ))}
            </div>
          </div>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {onAgain && <button onClick={onAgain} className="btn btn-primary"><RotateCcw size={16} />{t('result.again')}</button>}
          <Link to="/games" className="btn btn-ghost"><Gamepad2 size={16} />{t('result.other')}</Link>
          {STATIC && <Link to={`/u/${user?.username ?? ''}`} className="btn btn-ghost"><Trophy size={16} />{t('nav.profile')}</Link>}
          {shareText && <button onClick={() => share(shareText)} className="btn btn-ghost"><Share2 size={16} />{t('result.share')}</button>}
        </div>
      </div>
    </motion.div>
  );
}
