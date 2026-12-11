import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Settings, MapPin, Calendar, ChevronRight, Flame, Target, Gamepad2, Trophy, Percent, Star } from 'lucide-react';
import { useApi, useDocumentMeta } from '../lib/hooks.js';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { ACHIEVEMENT_ICONS, levelProgress } from '../lib/progression.js';
import { Avatar, EmptyState, ErrorState, Icon, PageLoader, Progress } from '../components/ui.jsx';
import { STATIC } from '../config.js';
import Tilt from '../components/Tilt.jsx';

/** Where each achievement is easiest to earn. */
const ACHIEVEMENT_GAME = {
  'first-blood': '/play/shkoun-hada', 'perfect-round': '/play/rap-iq', 'on-fire': '/arcade/survival', speedster: '/arcade/true-false',
  marathon: '/games', encyclopedia: '/play/rap-iq', 'xp-1000': '/music/blind', 'xp-5000': '/games', 'daily-3': '/daily', 'daily-7': '/daily', challenger: '/',
};

export default function Profile() {
  const { username } = useParams();
  const { t, tx, fmt, fmtDate, ago } = useI18n();
  const { user: me } = useAuth();
  const { data, loading, error, reload } = useApi(`/users/${encodeURIComponent(username)}`, [me?.xp]);
  const games = useApi('/games').data?.games ?? [];
  useDocumentMeta(username);
  if (loading && !data) return <PageLoader />;
  if (error?.status === 404) return <div className="mx-auto max-w-3xl px-4 py-16"><EmptyState icon="Ghost" title={t('profile.notFound', { name: username })}><Link to="/leaderboard" className="btn btn-primary btn-sm">{t('nav.leaderboard')}</Link></EmptyState></div>;
  if (error) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorState error={error} onRetry={reload} /></div>;
  const u = data.user;
  const lp = levelProgress(u.xp);
  const owned = new Map(u.achievements.map((a) => [a.key, a.unlockedAt]));
  const accuracy = u.stats.answered ? Math.round((u.stats.correct / u.stats.answered) * 100) : 0;
  const gameName = (slug) => (slug === 'daily' ? t('play.daily') : tx(games.find((g) => g.slug === slug)?.title) || slug);
  const stats = [
    [Gamepad2, t('profile.games'), fmt(u.stats.gamesPlayed)], [Percent, t('profile.accuracy'), `${accuracy}%`], [Flame, t('profile.bestStreak'), u.stats.bestAnswerStreak],
    [Target, t('profile.perfect'), u.stats.perfectRounds], [Star, t('profile.daily'), u.dailyStreak.count], STATIC && !u.position ? [Trophy, 'XP', fmt(u.xp)] : [Trophy, t('profile.rank'), u.position ? `#${u.position}` : '—'],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <Tilt as="section" max={3} scale={1.005} className="card relative overflow-hidden p-6 sm:p-10">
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
      </Tilt>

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
              // Each badge links to the game where it is easiest to earn.
              return (
                <Link key={k} to={ACHIEVEMENT_GAME[k] || '/games'} className={`card card-hover group flex items-center gap-3 p-4 ${at ? '!border-gold/40' : 'opacity-60 grayscale hover:opacity-100 hover:grayscale-0'}`}
                  title={at ? `${t(`ach.${k}.d`)} · ${fmtDate(at)}` : `${t(`ach.${k}.d`)} · ${t('history.earnIt')}`}>
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${at ? 'bg-gold text-black shadow-[0_0_24px_-6px_rgba(245,179,1,.9)]' : 'bg-white/5'}`}><Icon name={icon} size={20} /></span>
                  <div className="min-w-0"><p className="truncate text-sm font-extrabold">{t(`ach.${k}`)}</p><p className="truncate text-xs text-mute">{at ? t(`ach.${k}.d`) : t('history.earnIt')}</p></div>
                </Link>
              );
            })}
          </div>
        </section>
        <section>
          <h2 className="display text-4xl">{t('profile.history')}</h2>
          {data.history.length === 0 ? <EmptyState icon="Gamepad2" title={t('profile.noHistory')} className="mt-4"><Link to="/games" className="btn btn-primary btn-sm">{t('common.playNow')}</Link></EmptyState> : (
            <ul className="mt-4 space-y-2">
              {data.history.map((h) => {
                const game = games.find((g) => g.slug === h.gameSlug);
                const to = h.gameSlug === 'daily' ? '/daily' : game?.path || `/play/${h.gameSlug}`;
                const scored = h.total > 0 && !h.detail;
                // One readable line: the game's own summary, or right answers (+ level for the quiz engine).
                const summary = h.detail || (scored
                  ? [game && !game.path && h.difficulty !== 'mixed' ? t(`diff.${h.difficulty}`) : null, t('history.right', { n: h.correct, total: h.total })].filter(Boolean).join(' · ')
                  : t('history.done'));
                return (
                  <li key={h._id}>
                    <Link to={to} className="card card-hover group flex items-center gap-4 p-4" aria-label={`${gameName(h.gameSlug)} · ${t('result.again')}`}>
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-black/30 text-blood transition group-hover:bg-blood group-hover:text-ink">
                        <Icon name={h.gameSlug === 'daily' ? 'Zap' : game?.icon || 'Gamepad2'} size={20} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-extrabold">{gameName(h.gameSlug)} {h.mode === 'challenge' && <span className="chip !py-0 !text-gold">{t('play.challenge')}</span>}</p>
                        <p className="truncate text-xs text-mute">{summary} · {ago(h.finishedAt)}</p>
                      </div>
                      <div className="text-end">
                        {h.score > 0 ? <><p className="display text-2xl">{fmt(h.score)}</p><p className="text-xs font-bold text-gold">+{h.xpEarned} XP</p></> : <p className="display text-2xl text-gold">+{h.xpEarned} XP</p>}
                      </div>
                      <span className="hidden items-center gap-1 text-xs font-extrabold uppercase text-blood opacity-0 transition group-hover:opacity-100 sm:flex">{t('result.again')}<ChevronRight size={14} className="rtl:rotate-180" /></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
