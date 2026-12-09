import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Clock, ListOrdered } from 'lucide-react';
import { Icon } from './ui.jsx';
import { useI18n } from '../lib/i18n.jsx';

/** Poster-style game card. Big art area, rank badge, chips, play button. */
export default function GameCard({ game, rank, size = 'md' }) {
  const { t, tx } = useI18n();
  const accent = game.accent || '#e11d2e';
  return (
    <motion.div whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="h-full">
      <Link to={`/play/${game.slug}`} className="card card-hover group flex h-full flex-col overflow-hidden" aria-label={`${tx(game.title)} — ${t('common.play')}`}>
        <div className={`relative overflow-hidden ${size === 'lg' ? 'h-52' : 'h-40'}`} style={{ background: `radial-gradient(120% 120% at 20% 0%, ${accent}cc, #120b10 70%)` }}>
          <div className="zellige absolute inset-0" />
          <div className="absolute -bottom-10 -end-6 opacity-25 transition duration-500 group-hover:scale-110 group-hover:opacity-40">
            <Icon name={game.icon} size={size === 'lg' ? 190 : 150} strokeWidth={1.2} />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="grid size-16 place-items-center rounded-2xl border border-white/20 bg-black/30 backdrop-blur-sm transition group-hover:rotate-[-6deg] group-hover:scale-110" style={{ boxShadow: `0 0 40px -6px ${accent}` }}>
              <Icon name={game.icon} size={30} />
            </span>
          </div>
          {rank && <span className="display absolute start-4 top-3 text-4xl text-white/90 drop-shadow">#{rank}</span>}
          <span className="chip absolute end-3 top-3 !bg-black/40 backdrop-blur">{t(`type.${game.type}`)}</span>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h3 className="display text-3xl">{tx(game.title)}</h3>
          <p className="mt-2 flex-1 text-sm text-mute">{tx(game.description)}</p>
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <span className="chip"><ListOrdered size={12} />{game.questionsPerRound}</span>
              <span className="chip"><Clock size={12} />{game.timePerQuestion}{t('common.sec')}</span>
            </div>
            <span className="grid size-10 place-items-center rounded-full bg-blood text-white shadow-[0_0_24px_-4px_rgba(255,42,61,.8)] transition group-hover:scale-110"><Play size={16} fill="currentColor" className="rtl:rotate-180" /></span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
