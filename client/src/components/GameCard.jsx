import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Clock, ListOrdered, Lock } from 'lucide-react';
import { Icon, Photo } from './ui.jsx';
import Tilt from './Tilt.jsx';
import { useI18n } from '../lib/i18n.jsx';

/** Photo cover for a game: one artist, or two split by a diagonal with a "?" badge. */
function Cover({ game, tall }) {
  const covers = game.covers ?? [];
  const accent = game.accent || '#e11d2e';
  if (covers.length === 0) {
    return (
      <div className="absolute inset-0" style={{ background: `radial-gradient(120% 120% at 20% 0%, ${accent}cc, #120b10 70%)` }}>
        <div className="zellige absolute inset-0" />
        <div className="absolute -bottom-10 -end-6 opacity-25"><Icon name={game.icon} size={tall ? 190 : 150} strokeWidth={1.2} /></div>
      </div>
    );
  }
  const badge = game.badge && (
    <span className={`display absolute left-1/2 top-1/2 grid min-w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-ink bg-gold px-3 text-ink shadow-xl transition duration-500 group-hover:scale-110 ${game.badge.length > 2 ? 'h-12 text-2xl' : 'h-14 text-3xl'}`}>{game.badge}</span>
  );
  if (covers.length === 1) return <div className="absolute inset-0"><Photo src={`artists/${covers[0]}.webp`} />{badge}</div>;
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 [clip-path:polygon(0_0,62%_0,38%_100%,0_100%)]"><Photo src={`artists/${covers[0]}.webp`} /></div>
      <div className="absolute inset-0 [clip-path:polygon(62%_0,100%_0,100%_100%,38%_100%)]"><Photo src={`artists/${covers[1]}.webp`} /></div>
      <div className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 rotate-[13deg] bg-gold shadow-[0_0_18px_rgba(245,179,1,.8)]" />
      {badge}
    </div>
  );
}

/** Poster-style game card: photo cover, rank, type chip, play button. */
export default function GameCard({ game, rank, size = 'md' }) {
  const { t, tx } = useI18n();
  const accent = game.accent || '#e11d2e';
  const tall = size === 'lg';
  const hero = size === 'hero'; // the #1 card on the home page: full width, big cover
  if (game.soon) {
    return (
      <div className="card relative flex h-full flex-col overflow-hidden" aria-disabled="true">
        <div className={`relative overflow-hidden ${tall ? 'h-64' : 'h-52'}`}>
          <Cover game={game} tall={tall} />
          <div className="absolute inset-0 bg-black/60" />
          <span className="chip absolute end-3 top-3 !border-gold/40 !bg-black/60 !text-gold backdrop-blur"><Lock size={11} />{t('login.soon')}</span>
          <div className="absolute inset-0 grid place-items-center">
            <span className="grid justify-items-center gap-2">
              <span className="grid size-14 place-items-center rounded-full bg-gold text-ink shadow-[0_0_30px_-4px_rgba(245,179,1,.8)]"><Lock size={24} /></span>
              <span className="display text-2xl uppercase text-white">{t('login.soon')}</span>
            </span>
          </div>
        </div>
        <div className="flex flex-1 flex-col p-5 pt-3">
          <h3 className="display text-3xl leading-none">{tx(game.title)}</h3>
          <p className="mt-2 flex-1 text-sm text-mute">{tx(game.description)}</p>
        </div>
      </div>
    );
  }
  return (
    <motion.div whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="h-full">
      <Tilt className="h-full rounded-[1.25rem]" max={hero ? 4 : 9}>
      <Link to={game.path || `/play/${game.slug}`} className="card card-hover group flex h-full flex-col overflow-hidden" aria-label={`${tx(game.title)} — ${t('common.play')}`}>
        <div className={`relative overflow-hidden ${hero ? 'h-72 sm:h-[26rem]' : tall ? 'h-64' : 'h-52'}`}>
          <Cover game={game} tall={tall} />
          {rank && <span className="display absolute start-4 top-3 rounded-full border border-blood/60 bg-black/50 px-3 py-0.5 text-2xl text-blood backdrop-blur">#{rank}</span>}
          {game.path
            ? <span className="absolute end-3 top-3 rounded-full bg-blood px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-ink shadow-lg">{t('common.new')}</span>
            : <span className="chip absolute end-3 top-3 !border-white/15 !bg-black/50 backdrop-blur">{t(`type.${game.type}`)}</span>}
          <span className="absolute bottom-3 start-4 grid size-11 place-items-center rounded-xl border border-white/20 bg-black/45 backdrop-blur-sm transition group-hover:rotate-[-6deg] group-hover:scale-110" style={{ boxShadow: `0 0 30px -6px ${accent}` }}>
            <Icon name={game.icon} size={20} />
          </span>
        </div>
        <div className="flex flex-1 flex-col p-5 pt-3">
          <h3 className={`display leading-none ${hero ? 'text-5xl text-blood sm:text-6xl' : 'text-3xl'}`}>{tx(game.title)}</h3>
          <p className="mt-2 flex-1 text-sm text-mute">{tx(game.description)}</p>
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {game.tags?.length ? game.tags.map((tg, i) => <span key={i} className="chip">{tx(tg)}</span>) : (
                <>
                  <span className="chip"><ListOrdered size={12} />{game.questionsPerRound}</span>
                  <span className="chip"><Clock size={12} />{game.timePerQuestion}{t('common.sec')}</span>
                </>
              )}
            </div>
            <span className="grid size-10 place-items-center rounded-full bg-blood text-ink shadow-[0_0_24px_-4px_rgba(255,204,0,.8)] transition group-hover:scale-110"><Play size={16} fill="currentColor" className="rtl:rotate-180" /></span>
          </div>
        </div>
      </Link>
      </Tilt>
    </motion.div>
  );
}
