import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap, ArrowRight } from 'lucide-react';
import { useApi, useDocumentMeta } from '../lib/hooks.js';
import { useI18n } from '../lib/i18n.jsx';
import { ErrorState, Reveal, SectionHeader, Skeleton, EmptyState } from '../components/ui.jsx';
import GameCard from '../components/GameCard.jsx';

export default function Games() {
  const { t } = useI18n();
  useDocumentMeta(t('games.title'), t('games.sub'));
  const { data, loading, error, reload } = useApi('/games');
  const [type, setType] = useState('all');
  const games = data?.games ?? [];
  const order = ['battles', 'pictures', 'quizzes', 'hardcore'];
  const types = useMemo(() => ['all', ...order.filter((c) => games.some((g) => (g.category || 'quizzes') === c))], [games]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = type === 'all' ? games : games.filter((g) => (g.category || 'quizzes') === type);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="mb-10">
        <h1 className="display text-7xl sm:text-9xl"><span className="chrome">{t('games.title')}</span></h1>
        <p className="mt-3 max-w-xl text-lg text-mute">{t('games.sub')}</p>
      </header>

      <Link to="/daily" className="card card-hover group mb-12 flex flex-col items-start gap-4 overflow-hidden p-6 sm:flex-row sm:items-center" style={{ background: 'linear-gradient(100deg,#2a1d00,#16141a 60%)' }}>
        <span className="grid size-14 place-items-center rounded-2xl bg-gold text-black"><Zap /></span>
        <div className="flex-1"><p className="display text-3xl text-gold">{t('play.daily')}</p><p className="text-sm text-mute">{t('home.daily.desc')}</p></div>
        <span className="btn btn-gold">{t('common.playNow')}<ArrowRight size={16} className="rtl:rotate-180" /></span>
      </Link>

      <SectionHeader index="01" title={t('nav.games')} right={<span className="pill-count">{t('games.count', { n: shown.length })}</span>} />
      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto">
        {types.map((ty) => (
          <button key={ty} onClick={() => setType(ty)} className={`rounded-full border px-4 py-2 text-sm font-bold whitespace-nowrap transition ${type === ty ? 'border-blood bg-blood text-white' : 'border-line bg-panel text-mute hover:text-white'}`}>
            {ty === 'all' ? t('common.all') : t(`cat.${ty}`)}
          </button>
        ))}
      </div>
      {error && <ErrorState error={error} onRetry={reload} />}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {loading && [0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-96" />)}
        {shown.map((g, i) => <Reveal key={g._id} delay={i * 0.05}><GameCard game={g} size="lg" /></Reveal>)}
      </div>
      {data && shown.length === 0 && <EmptyState />}
    </div>
  );
}
