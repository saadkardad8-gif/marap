// Full-screen "All games" panel opened from the navbar: search, category tabs with counts, Surprise me.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Dices, Search, X } from 'lucide-react';
import { useApi } from '../lib/hooks.js';
import { useI18n } from '../lib/i18n.jsx';
import GameCard from './GameCard.jsx';
import { SectionHeader } from './ui.jsx';

const CATS = ['battles', 'pictures', 'quizzes', 'hardcore'];
const catOf = (g) => g.category || 'quizzes';

export default function AllGames({ open, onClose }) {
  const { t, tx } = useI18n();
  const nav = useNavigate();
  const { data } = useApi('/games');
  const games = data?.games ?? [];
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('all');
  const input = useRef(null);

  // Lock page scroll and close with Escape while open.
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    setTimeout(() => input.current?.focus(), 150);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open, onClose]);

  const term = q.trim().toLowerCase();
  const matches = useMemo(() => games.filter((g) => !term
    || [tx(g.title), tx(g.description), ...(g.tags ?? []).map(tx), t(`cat.${catOf(g)}`)].some((s) => s?.toLowerCase().includes(term))), [games, term, tx, t]);
  const counts = Object.fromEntries(CATS.map((c) => [c, matches.filter((g) => catOf(g) === c).length]));
  const shownCats = CATS.filter((c) => (tab === 'all' || tab === c) && counts[c] > 0);

  const go = (g) => { if (g.soon) return; onClose(); nav(g.path || `/play/${g.slug}`); };
  const surprise = () => { const pool = (matches.length ? matches : games).filter((g) => !g.soon); if (pool.length) go(pool[Math.floor(Math.random() * pool.length)]); };

  return (
    <AnimatePresence>
      {open && (
        <motion.div role="dialog" aria-modal="true" aria-label={t('nav.allGames')}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[75] overflow-y-auto overscroll-contain bg-ink/[.97] backdrop-blur-sm">
          <motion.div initial={{ y: -20 }} animate={{ y: 0 }} exit={{ y: -20 }} className="sticky top-0 z-10 border-b border-white/5 bg-ink/95 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
              <div className="me-2">
                <p className="display text-4xl leading-none sm:text-5xl">{t('allGames.all')} <span className="text-blood">{t('allGames.games')}</span></p>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-mute"><span className="size-2 rounded-full bg-blood" />{t('allGames.count', { n: games.length })}</p>
              </div>
              <label className="relative order-3 w-full flex-1 sm:order-none sm:w-auto">
                <Search size={18} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-mute" />
                <input ref={input} className="input !rounded-full !py-3 !ps-11" placeholder={t('allGames.search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('allGames.search')} />
              </label>
              <button onClick={surprise} className="btn btn-primary"><Dices size={18} /><span className="hidden sm:inline">{t('hero.surprise')}</span></button>
              <button onClick={onClose} className="grid size-11 place-items-center rounded-full border border-white/15 hover:bg-white/10" aria-label={t('common.close')}><X size={20} /></button>
            </div>
            <div className="no-scrollbar mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-4 sm:px-6">
              {['all', ...CATS].map((c) => {
                const n = c === 'all' ? matches.length : counts[c];
                return (
                  <button key={c} onClick={() => setTab(c)} aria-pressed={tab === c}
                    className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition ${tab === c ? 'border-blood bg-blood text-ink' : 'border-line bg-panel text-white/80 hover:text-white'}`}>
                    {c === 'all' ? t('allGames.everything') : t(`cat.${c}`)}
                    <span className={`grid min-w-6 place-items-center rounded-full px-1.5 text-xs ${tab === c ? 'bg-ink text-blood' : 'bg-white/10'}`}>{n}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          <div className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
            {shownCats.length === 0 && <p className="py-20 text-center text-lg text-mute">{t('allGames.none', { q })}</p>}
            {shownCats.map((c) => (
              <section key={c} className="mb-12">
                <SectionHeader index={`0${CATS.indexOf(c) + 1}`} title={t(`cat.${c}`)} right={<span className="text-xs font-extrabold uppercase tracking-widest text-mute">{t('cat.count', { n: counts[c] })}</span>} />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onClickCapture={(e) => { if (e.target.closest('a')) onClose(); }}>
                  {matches.filter((g) => catOf(g) === c).map((g) => <GameCard key={g._id} game={g} />)}
                </div>
              </section>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
