import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Crown } from '../components/Brand.jsx';
import { useApi, useDocumentMeta } from '../lib/hooks.js';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { Avatar, EmptyState, ErrorState, Skeleton } from '../components/ui.jsx';

export default function Leaderboard() {
  const { t, fmt } = useI18n();
  const { user, google } = useAuth();
  const isMe = (p) => user?._id === p._id || (google && p.uid === google.uid);
  useDocumentMeta(t('board.title'), t('board.sub'));
  const [period, setPeriod] = useState('all');
  const path = `/leaderboard?period=${period}&limit=50`;
  const { data, loading, error, reload, setData } = useApi(path);
  const [updatedAt, setUpdatedAt] = useState(() => Date.now());
  const [, tick] = useState(0);

  // Live ranking: refreshes quietly every 20 s while the tab is visible, when it comes back into
  // view, and right after this player's own progress is saved to the cloud.
  useEffect(() => {
    if (!data?.cloud) return undefined;
    let alive = true;
    const refresh = () => {
      if (document.hidden) return;
      api(path).then((d) => { if (alive) { setData(d); setUpdatedAt(Date.now()); } }).catch(() => {});
    };
    const id = setInterval(refresh, 20000);
    const clock = setInterval(() => tick((n) => n + 1), 5000);
    const onVisible = () => { if (!document.hidden) refresh(); };
    const onSynced = () => setTimeout(refresh, 800);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('marap:synced', onSynced);
    return () => { alive = false; clearInterval(id); clearInterval(clock); document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('marap:synced', onSynced); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, Boolean(data?.cloud)]);
  useEffect(() => { if (data) setUpdatedAt(Date.now()); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  const secondsAgo = Math.max(0, Math.round((Date.now() - updatedAt) / 1000));
  const players = data?.players ?? [];
  const podium = players.slice(0, 3);
  const rest = players.slice(3);
  const order = [1, 0, 2];
  const heights = ['h-44', 'h-32', 'h-24'];
  const colors = ['from-gold to-amber-700', 'from-zinc-200 to-zinc-500', 'from-amber-600 to-amber-900'];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="text-center">
        <Crown className="mx-auto w-20" color="#f5b301" />
        <h1 className="display mt-2 text-6xl sm:text-8xl"><span className="chrome">{t('board.title')}</span></h1>
        <p className="mt-2 text-mute">{t('board.sub')}</p>
        {data?.cloud && <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-emerald-300"><span className="size-1.5 rounded-full bg-emerald-400" />{t('board.live', { n: players.length })} · {t('board.updated', { n: secondsAgo })}</p>}
        {data?.cloud && !google && <p className="mt-3 text-sm text-mute"><Link to="/login" className="font-bold text-blood hover:underline">{t('board.joinCta')}</Link></p>}
        <div className="mt-6 inline-flex rounded-full border border-line bg-panel p-1" role="tablist">
          {['all', 'week'].map((p) => (
            <button key={p} role="tab" aria-selected={period === p} onClick={() => setPeriod(p)} className={`rounded-full px-5 py-2 text-sm font-extrabold transition ${period === p ? 'bg-blood text-ink' : 'text-mute hover:text-white'}`}>{t(`board.${p}`)}</button>
          ))}
        </div>
      </div>

      {error && <ErrorState error={error} onRetry={reload} className="mt-10" />}
      {loading && !data && <div className="mt-10 space-y-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16" />)}</div>}
      {data && players.length === 0 && <EmptyState icon="Trophy" title={t('board.empty')} className="mt-10"><Link to="/games" className="btn btn-primary">{t('common.playNow')}</Link></EmptyState>}

      {podium.length > 0 && (
        <div className="mt-12 grid grid-cols-3 items-end gap-3 sm:gap-6">
          {order.filter((i) => podium[i]).map((i) => {
            const p = podium[i];
            return (
              <motion.div key={p._id} layout initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .12, type: 'spring' }} className="flex flex-col items-center text-center">
                <Link to={`/u/${p.username}`} className="group flex flex-col items-center">
                  {i === 0 && <Crown className="mb-1 w-10" color="#f5b301" />}
                  <Avatar user={p} size={i === 0 ? 88 : 68} className="ring-4 ring-black transition group-hover:scale-105" />
                  <p className="mt-2 max-w-full truncate font-extrabold">{p.username}</p>
                  <p className="text-xs text-mute">{p.city}</p>
                </Link>
                <div className={`mt-3 flex w-full flex-col items-center justify-start rounded-t-3xl bg-gradient-to-b pt-3 ${heights[i]} ${colors[i]}`}>
                  <span className="display text-5xl text-black/80">{i + 1}</span>
                  <span className="text-xs font-extrabold text-black/70">{fmt(p.periodXp)} XP</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {rest.length > 0 && (
        <div className="card mt-2 divide-y divide-white/5 overflow-hidden">
          <div className="grid grid-cols-[3rem_1fr_auto] gap-3 px-5 py-3 text-xs font-extrabold uppercase tracking-widest text-mute"><span>#</span><span>{t('board.player')}</span><span>XP</span></div>
          {rest.map((p, i) => (
            <motion.div key={p._id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 10) * .03 }}>
              <Link to={`/u/${p.username}`} className={`grid grid-cols-[3rem_1fr_auto] items-center gap-3 px-5 py-3.5 hover:bg-white/[.03] ${isMe(p) ? 'bg-blood/10' : ''}`}>
                <span className="display text-2xl text-mute">{p.position}</span>
                <span className="flex min-w-0 items-center gap-3"><Avatar user={p} size={36} /><span className="min-w-0"><span className="block truncate font-extrabold">{p.username} {isMe(p) && <span className="chip !py-0">{t('board.you')}</span>}</span><span className="text-xs text-mute">{t(`rank.${p.rank}`)} · {t('common.level')} {p.level}</span></span></span>
                <span className="display text-2xl">{fmt(p.periodXp)}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
