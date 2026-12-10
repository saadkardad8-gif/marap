import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Settings, MapPin, Calendar, Flame, Target, Gamepad2, Trophy, Percent, Star } from 'lucide-react';
import { useApi, useDocumentMeta } from '../lib/hooks.js';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { ACHIEVEMENT_ICONS, levelProgress } from '../lib/progression.js';
import { Avatar, EmptyState, ErrorState, Icon, PageLoader, Progress } from '../components/ui.jsx';
import { STATIC } from '../config.js';

export default function Profile() {
  const { username } = useParams();
  const { t, tx, fmt, fmtDate, ago } = useI18n();
  const { user: me } = useAuth();
  const { data, loading, error, reload } = useApi(`/users/${encodeURIComponent(username)}`, [me?.xp]);
  const games = useApi('/games').data?.games ?? [];
  useDocumentMeta(username);
  if (loading && !data) return <PageLoader />;
  if (error) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorState error={error} onRetry={reload} /></div>;
  const u = data.user;
  const lp = levelProgress(u.xp);
  const owned = new Map(u.achievements.map((a) => [a.key, a.unlockedAt]));
  const accuracy = u.stats.answered ? Math.round((u.stats.correct / u.stats.answered) * 100) : 0;
  const gameName = (slug) => (slug === 'daily' ? t('play.daily') : tx(games.find((g) => g.slug === slug)?.title) || slug);
  const stats = [
    [Gamepad2, t('profile.games'), fmt(u.stats.gamesPlayed)], [Percent, t('profile.accuracy'), `${accuracy}%`], [Flame, t('profile.bestStreak'), u.stats.bestAnswerStreak],
    [Target, t('profile.perfect'), u.stats.perfectRounds], [Star, t('profile.daily'), u.dailyStreak.count], STATIC ? [Trophy, 'XP', fmt(u.xp)] : [Trophy, t('profile.rank'), u.position ? `#${u.position}` : '—'],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <section className="card relative overflow-hidden p-6 sm:p-10">
        <div className="absolute inset-0" style={{ background: `radial-gradient(60% 100% at 0% 0%, hsl(${u.avatarHue} 80% 45% / .35), transparent)` }} />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <Avatar user={u} size={112} className="ring-4" />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="display text-5xl sm:text-6xl">{u.username}</h1>
              <span className="chip !bg-gold !text-black">{t(`rank.${u.rank}`)}</span>
              {u.role === 'admin' && <span className="chip !text-gold">Admin</span>}
            </div>
            {u.bio && <p className="mt-2 max-w-xl text-white/80">{u.bio}</p>}
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-mute">
              {u.city && <span className="flex items-center gap-1"><MapPin size={14} />{u.city}</span>}
              <span className="flex items-center gap-1"><Calendar size={14} />{t('profile.joined', { date: fmtDate(u.createdAt) })}</span>
              {u.favoriteArtist && <Link to={`/artists/${u.favoriteArtist.slug}`} className="font-bold text-gold hover:underline">♥ {u.favoriteArtist.name}</Link>}
            </div>
          </div>
          <div className="w-full sm:w-64">
            <div className="flex items-end justify-between"><span className="display text-5xl">{t('common.level')} {lp.level}</span><span className="font-extrabold text-gold">{fmt(u.xp)} XP</span></div>
            <Progress value={lp.progress} className="mt-2 !h-3" color="bg-gradient-to-r from-blood to-gold" />
            <p className="mt-1 text-xs text-mute">{t('profile.toNext', { n: fmt(lp.toNext), l: lp.level + 1 })}</p>
            {me?._id === u._id && <Link to="/settings" className="btn btn-ghost btn-sm mt-4 w-full"><Settings size={14} />{t('profile.edit')}</Link>}
          </div>
        </div>
      </section>

      <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-6">
        {stats.map(([I, l, v], i) => (
          <motion.div key={l} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .05 }} className="card p-5">
            <I size={18} className="text-neon" /><p className="display mt-3 text-4xl">{v}</p><p className="text-[11px] font-extrabold uppercase tracking-wider text-mute">{l}</p>
          </motion.div>
        ))}
      </section>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <section>
          <h2 className="display text-4xl">{t('profile.achievements')} <span className="text-mute">{owned.size}/{Object.keys(ACHIEVEMENT_ICONS).length}</span></h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {Object.entries(ACHIEVEMENT_ICONS).map(([k, icon]) => {
              const at = owned.get(k);
              return (
                <div key={k} className={`card flex items-center gap-3 p-4 ${at ? '!border-gold/40' : 'opacity-45 grayscale'}`} title={t(`ach.${k}.d`)}>
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${at ? 'bg-gold text-black shadow-[0_0_24px_-6px_rgba(245,179,1,.9)]' : 'bg-white/5'}`}><Icon name={icon} size={20} /></span>
                  <div className="min-w-0"><p className="truncate text-sm font-extrabold">{t(`ach.${k}`)}</p><p className="truncate text-xs text-mute">{t(`ach.${k}.d`)}</p></div>
                </div>
              );
            })}
          </div>
        </section>
        <section>
          <h2 className="display text-4xl">{t('profile.history')}</h2>
          {data.history.length === 0 ? <EmptyState icon="Gamepad2" title={t('profile.noHistory')} className="mt-4"><Link to="/games" className="btn btn-primary btn-sm">{t('common.playNow')}</Link></EmptyState> : (
            <ul className="mt-4 space-y-2">
              {data.history.map((h) => (
                <li key={h._id} className="card flex items-center gap-4 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-extrabold">{gameName(h.gameSlug)} {h.mode === 'challenge' && <span className="chip !py-0 !text-gold">{t('play.challenge')}</span>}</p>
                    <p className="text-xs text-mute">{t(`diff.${h.difficulty}`)} · {h.correct}/{h.total} · {ago(h.finishedAt)}</p>
                  </div>
                  <div className="text-end"><p className="display text-2xl">{fmt(h.score)}</p><p className="text-xs font-bold text-gold">+{h.xpEarned} XP</p></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
