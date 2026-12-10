import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Swords, Dices, Flame, Trophy, CalendarDays, Zap, Heart, MessageCircle, Users, Gamepad2, HelpCircle, Mic2 } from 'lucide-react';
import { useApi, useDocumentMeta } from '../lib/hooks.js';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { rankInfo } from '../lib/progression.js';
import { Crown, Crowd, Flag, Koutoubia, MoroccoStar } from '../components/Brand.jsx';
import { ArtistArt, Avatar, ErrorState, Marquee, Photo, Progress, Reveal, SectionHeader, Skeleton } from '../components/ui.jsx';
import GameCard from '../components/GameCard.jsx';
import { STATIC } from '../config.js';
import { dailyBattle, dailyMystery, games as allGames, moroccoDate } from '../lib/content.js';

const CATEGORIES = ['battles', 'pictures', 'quizzes', 'hardcore'];

// Three slanted panels across the right side of the hero (photos: Wikimedia Commons, credited on artist pages).
// Each panel is its own box so its photo is framed inside it; clip coordinates are local to that box.
const HERO_PANELS = [
  { slug: 'dizzy-dros', name: 'Dizzy DROS', pos: '72% 20%', left: '0%', width: '46%', clip: 'polygon(0 0, 100% 0, 74% 100%, 0 100%)', labelLeft: '10%' },
  { slug: 'elgrandetoto', name: 'ElGrandeToto', pos: '50% 25%', left: '34%', width: '42%', clip: 'polygon(28.6% 0, 100% 0, 71.4% 100%, 0 100%)', labelLeft: '14%' },
  { slug: 'muslim', name: 'Muslim', pos: '50% 35%', left: '64%', width: '36%', clip: 'polygon(33.3% 0, 100% 0, 100% 100%, 0 100%)', labelLeft: '28%' },
];

function Hero({ games, stats }) {
  const { t, fmt, rtl } = useI18n();
  const { user } = useAuth();
  const nav = useNavigate();
  const word = t('hero.play');
  const xp = user?.xp ?? 0;
  const rank = rankInfo(xp);
  const surprise = () => games?.length && nav(`/play/${games[Math.floor(Math.random() * games.length)].slug}`);

  return (
    <section className="relative isolate -mt-16 overflow-hidden pt-16">
      {/* Stage: red night sky, Koutoubia, and a slanted collage of artist photos on the right */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_75%_35%,rgba(225,29,46,.5),transparent_70%),radial-gradient(50%_50%_at_10%_80%,rgba(122,6,18,.55),transparent_70%)]" />
        <Flag className="absolute -start-24 -top-6 w-[520px] rotate-[-6deg] opacity-25 blur-[2px] [mask-image:radial-gradient(70%_70%_at_40%_40%,#000,transparent)] sm:w-[720px]" />
        <Koutoubia className="absolute bottom-24 end-[38%] hidden h-[62%] opacity-40 lg:block drop-shadow-[0_0_60px_rgba(255,120,40,.45)] [mask-image:linear-gradient(to_bottom,#000_55%,transparent)]" />

        <div dir="ltr" className="absolute inset-y-0 end-0 w-full opacity-45 sm:w-[78%] lg:w-[58%] lg:opacity-100 [mask-image:linear-gradient(to_left,#000_75%,transparent)] rtl:[mask-image:linear-gradient(to_right,#000_75%,transparent)]">
          {HERO_PANELS.map((p, i) => (
            <motion.div key={p.slug} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
              className="absolute inset-y-0" style={{ left: p.left, width: p.width, clipPath: p.clip }}>
              <Photo src={`artists/${p.slug}.webp`} position={p.pos} fade={false} tint="soft" eager />
              <span className="display absolute bottom-[24%] hidden text-3xl text-white drop-shadow-[2px_2px_0_rgba(0,0,0,.75)] lg:block" style={{ left: p.labelLeft }}>{p.name}</span>
            </motion.div>
          ))}
          {/* gold seams along the panel edges (bottom 34%/64% → top 46%/76%) */}
          <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <g stroke="#f5b301" strokeWidth="0.45" vectorEffect="non-scaling-stroke" style={{ filter: 'drop-shadow(0 0 6px rgba(245,179,1,.8))' }}>
              <line x1="46" y1="0" x2="34" y2="100" strokeWidth="3" vectorEffect="non-scaling-stroke" />
              <line x1="76" y1="0" x2="64" y2="100" strokeWidth="3" vectorEffect="non-scaling-stroke" />
            </g>
          </svg>
        </div>
        <div className="animate-smoke absolute -inset-20 bg-[radial-gradient(40%_30%_at_30%_70%,rgba(255,255,255,.06),transparent),radial-gradient(35%_25%_at_80%_85%,rgba(255,80,90,.14),transparent)] blur-2xl" />

        {/* Darken behind the copy so it stays readable over the photos */}
        <div className="absolute inset-0 bg-gradient-to-r from-ink from-20% via-ink/70 via-40% to-transparent to-60% rtl:bg-gradient-to-l" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-ink to-transparent" />
        <Crowd className="absolute inset-x-0 bottom-0 h-40 w-full opacity-95" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-ink via-ink/80 to-transparent" />
      </div>

      <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-7xl items-center gap-10 px-4 pb-44 pt-10 sm:px-6 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="pill-count !bg-black/50 backdrop-blur">
            <span className="size-2 animate-pulse rounded-full bg-neon" />
            {t('hero.kicker', { games: games?.length ?? '…', questions: stats ? fmt(stats.questions) : '…' })}
          </motion.span>

          <h1 className="relative mt-14" aria-label={word}>
            <Crown className="absolute -top-9 start-1 w-14 -rotate-[14deg] drop-shadow-[0_0_14px_rgba(245,179,1,.55)] sm:-top-14 sm:w-20" color="#f5b301" />
            <span className="flex flex-wrap" aria-hidden="true" dir="auto">
              {/* Latin words animate letter by letter; Arabic stays whole so letters keep their joined shapes */}
              {(rtl ? [word] : [...word]).map((ch, i, arr) => (
                <motion.span key={i} initial={{ opacity: 0, y: 80, rotate: -8 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.1 + i * 0.08, type: 'spring', stiffness: 180, damping: 14 }}
                  className={`display text-[7.5rem] leading-[.85] sm:text-[11rem] lg:text-[13rem] ${arr.length > 1 && i === arr.length - 1 ? 'neon-text' : 'chrome'}`}>{ch}</motion.span>
              ))}
            </span>
          </h1>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .5 }} className="mt-4 max-w-xl text-lg font-medium text-white/85">{t('hero.sub')}</motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .65 }} className="mt-8 flex flex-wrap gap-3">
            <Link to="/games" className="btn btn-primary !px-7 !py-4 !text-base">{t('hero.cta')}<ArrowRight size={18} className="rtl:rotate-180" /></Link>
            <button onClick={surprise} className="btn btn-ghost !py-4 backdrop-blur"><Dices size={18} />{t('hero.surprise')}</button>
          </motion.div>

          {/* Compact Rap IQ card */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .8 }} className="mt-8 max-w-md">
            <div className="flex items-center gap-4 overflow-hidden rounded-2xl border border-gold/40 bg-black/60 p-4 backdrop-blur-xl">
              <span className="display grid h-16 min-w-16 place-items-center rounded-xl bg-gradient-to-b from-gold to-[#c98a00] px-3 text-4xl text-ink">{fmt(xp)}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-gold">{t('hero.iq')}</p>
                <p className="truncate font-extrabold">{t(`rank.${rank.key}`)}{rank.next && <span className="ms-2 text-xs font-semibold text-mute">{t('hero.next', { xp: fmt(rank.next.min) })}</span>}</p>
                <Progress value={rank.progress} className="mt-2" color="bg-gradient-to-r from-blood to-gold" />
                <p className="mt-2 flex items-center gap-1.5 text-xs font-bold"><Flame size={13} className="text-neon" />{t('hero.streak', { n: user?.dailyStreak?.count ?? 0 })}</p>
              </div>
            </div>
            <Link to={STATIC ? `/u/${user?.username ?? ''}` : '/leaderboard'} className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-white/85 hover:text-gold">
              <Trophy size={15} className="text-gold" />{t(STATIC ? 'hero.seeProfile' : 'hero.seeBoard')}<ArrowRight size={15} className="rtl:rotate-180" />
            </Link>
            {!user && !STATIC && <p className="mt-2 text-xs text-mute">{t('hero.guest')} · <Link to="/register" className="font-bold text-gold hover:underline">{t('nav.register')}</Link></p>}
          </motion.div>
        </div>

        {/* Right column stays empty: the photo collage shows through */}
        <div className="hidden lg:block" aria-hidden="true" />
      </div>
    </section>
  );
}

function Ticker({ games }) {
  const { t } = useI18n();
  const all = t('ticker', { games: games?.length ?? 5 });
  const items = STATIC ? all.slice(0, -1) : all; // last word is the leaderboard
  return (
    <div className="relative z-10 -mt-24 space-y-0">
      <div className="-rotate-2 scale-105 border-y-2 border-black bg-blood py-3 text-white shadow-[0_20px_60px_-20px_rgba(225,29,46,.8)]"><Marquee items={items} /></div>
      <div className="rotate-1 scale-105 border-y border-white/10 bg-ink py-2 text-white/50"><Marquee items={items} reverse /></div>
    </div>
  );
}

function DailyCard() {
  const { t, fmtDate } = useI18n();
  const daily = useApi('/play/daily');
  const d = daily.data;
  return (
    <div className="card relative flex h-full flex-col overflow-hidden !border-gold/40 p-7" style={{ background: 'linear-gradient(160deg,#ffcf3f,#e8a400 55%,#9a6a00)' }}>
      <MoroccoStar className="absolute -end-10 -top-10 w-64 opacity-25" color="#7a0612" width={3} />
      <div className="relative text-[#1a1200]">
        <span className="inline-flex items-center gap-2 rounded-full bg-black/85 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-gold"><CalendarDays size={13} />{t('home.today')}</span>
        <h3 className="display mt-5 text-5xl">{t('home.daily.title', { date: d ? fmtDate(d.date + 'T12:00:00', { weekday: 'long', day: 'numeric', month: 'long' }) : '…' })}</h3>
        <p className="mt-3 max-w-sm font-semibold">{t('home.daily.desc')}</p>
        <div className="mt-4 flex gap-2"><span className="rounded-full bg-black/15 px-3 py-1 text-xs font-extrabold">5 {t('common.questions')}</span><span className="rounded-full bg-black/15 px-3 py-1 text-xs font-extrabold">20{t('common.sec')}</span><span className="rounded-full bg-black/15 px-3 py-1 text-xs font-extrabold">+30 XP</span></div>
      </div>
      <div className="relative mt-auto pt-8">
        {daily.loading ? <Skeleton className="h-12 w-40 !bg-black/10" /> : d?.played ? (
          <p className="rounded-2xl bg-black/80 px-4 py-3 text-sm font-bold text-gold">{t('home.daily.done', d.result)}</p>
        ) : (
          <Link to="/daily" className="btn bg-black text-gold hover:bg-black/85">{t('common.playNow')}<ArrowRight size={16} className="rtl:rotate-180" /></Link>
        )}
      </div>
    </div>
  );
}

function Challenges() {
  const { t, tx, until } = useI18n();
  const { data, loading, error, reload } = useApi('/challenges');
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <div className="card flex h-full flex-col p-6">
      <div className="flex items-center justify-between">
        <div><h3 className="display text-3xl">{t('home.challenges')}</h3><p className="text-sm text-mute">{t('home.challenges.sub')}</p></div>
        <Zap className="text-gold" />
      </div>
      <div className="mt-5 space-y-3">
        {loading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}
        {data?.challenges.slice(0, 3).map((c) => (
          <Link key={c._id} to={c.live ? `/challenge/${c._id}` : '#'} aria-disabled={!c.live} className={`group flex items-center gap-4 rounded-2xl border border-line bg-coal p-4 transition hover:border-blood/60 ${!c.live && 'pointer-events-none opacity-60'}`}>
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-blood/15 text-neon"><Zap size={20} /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-extrabold">{tx(c.title)}</p>
              <p className="truncate text-xs text-mute">{tx(c.description)}</p>
              <div className="mt-1.5 flex gap-1.5"><span className="chip !py-0.5">{t(`diff.${c.difficulty}`)}</span><span className="chip !py-0.5 text-gold">+{c.bonusXp} XP</span><span className="chip !py-0.5">{c.live ? t('challenge.ends', { when: until(c.endsAt) }) : t('challenge.starts', { when: until(c.startsAt) })}</span></div>
            </div>
            <ArrowRight size={18} className="text-mute transition group-hover:translate-x-1 group-hover:text-white rtl:rotate-180" />
          </Link>
        ))}
        {data && data.challenges.length === 0 && <p className="text-sm text-mute">{t('common.empty')}</p>}
      </div>
    </div>
  );
}

function Artists() {
  const { t, tx } = useI18n();
  const { data, loading, error, reload } = useApi('/artists?featured=true');
  return (
    <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
      <SectionHeader index="05" title={t('home.artists')} sub={t('home.artists.sub')} right={<Link to="/artists" className="pill-count hover:border-blood">{t('common.seeAll')} <ArrowRight size={14} className="rtl:rotate-180" /></Link>} />
      {error && <ErrorState error={error} onRetry={reload} />}
      <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-4">
        {loading && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-80 min-w-[260px]" />)}
        {data?.artists.map((a, i) => (
          <Reveal key={a._id} delay={i * 0.06} className="min-w-[260px] snap-start">
            <Link to={`/artists/${a.slug}`} className="card card-hover group block overflow-hidden">
              <div className="relative h-80 overflow-hidden"><ArtistArt artist={a} />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />
                <div className="absolute inset-x-4 bottom-3"><h3 className="display text-4xl">{a.name}</h3><p className="text-xs font-bold text-white/70">{a.city} · {t(`era.${a.generation}`)}</p></div>
              </div>
              <div className="flex flex-wrap gap-1.5 p-4">{a.styles.map((s) => <span key={s} className="chip">{s}</span>)}</div>
              <p className="line-clamp-2 px-4 pb-5 text-sm text-mute">{tx(a.bio)}</p>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Board() {
  const { t, fmt } = useI18n();
  const { user } = useAuth();
  const { data, loading } = useApi('/leaderboard?limit=5');
  const stats = useApi('/stats').data;
  const medals = ['text-gold', 'text-zinc-300', 'text-amber-600'];
  return (
    <section className="mx-auto mt-24 grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <SectionHeader index="06" title={t('home.board')} sub={t('home.board.sub')} right={<Link to="/leaderboard" className="pill-count hover:border-blood">{t('common.seeAll')} <ArrowRight size={14} className="rtl:rotate-180" /></Link>} />
        <div className="card divide-y divide-white/5 overflow-hidden">
          {loading && [0, 1, 2, 3, 4].map((i) => <div key={i} className="p-4"><Skeleton className="h-10" /></div>)}
          {data?.players.length === 0 && (
            <div className="zellige flex flex-col items-center gap-3 px-6 py-14 text-center">
              <Trophy className="size-10 text-gold" />
              <p className="display text-3xl">{t('board.emptyAll')}</p>
              <p className="max-w-sm text-sm text-mute">{t('board.emptyAllSub')}</p>
              <Link to="/games" className="btn btn-primary btn-sm mt-2">{t('common.playNow')}</Link>
            </div>
          )}
          {data?.players.map((p, i) => (
            <Link to={`/u/${p.username}`} key={p._id} className={`flex items-center gap-4 px-5 py-4 transition hover:bg-white/[.03] ${user?._id === p._id ? 'bg-blood/10' : ''}`}>
              <span className={`display w-8 text-3xl ${medals[i] || 'text-mute'}`}>{i + 1}</span>
              <Avatar user={p} size={42} />
              <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{p.username}</p><p className="text-xs text-mute">{p.city} · {t(`rank.${p.rank}`)}</p></div>
              <span className="text-end"><span className="display block text-2xl">{fmt(p.xp)}</span><span className="text-[10px] font-bold uppercase text-mute">XP · {t('common.level')} {p.level}</span></span>
            </Link>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 self-end">
        {[[Users, 'players', stats?.players], [Gamepad2, 'played', stats?.played], [HelpCircle, 'questions', stats?.questions], [Mic2, 'artists', stats?.artists]].map(([I, k, v], i) => (
          <Reveal key={k} delay={i * 0.08} className="card zellige p-6">
            <I className="text-neon" />
            <p className="display mt-4 text-5xl">{v === undefined ? '…' : fmt(v)}</p>
            <p className="text-xs font-extrabold uppercase tracking-widest text-mute">{t(`home.stats.${k}`)}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Community() {
  const { t, ago } = useI18n();
  const { data, loading } = useApi('/posts?limit=3');
  return (
    <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
      <SectionHeader index="07" title={t('home.community')} sub={t('home.community.sub')} right={<Link to="/community" className="pill-count hover:border-blood"><MessageCircle size={14} />{t('common.seeAll')}</Link>} />
      <div className="grid gap-4 md:grid-cols-3">
        {loading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-40" />)}
        {data?.posts.length === 0 && (
          <Link to="/community" className="card card-hover zellige flex flex-col items-center gap-3 p-10 text-center md:col-span-3">
            <MessageCircle className="size-9 text-neon" /><p className="display text-3xl">{t('community.empty')}</p>
            <span className="btn btn-ghost btn-sm">{t('nav.community')} →</span>
          </Link>
        )}
        {data?.posts.map((p, i) => (
          <Reveal key={p._id} delay={i * 0.07} className="card p-5">
            <div className="flex items-center gap-3"><Avatar user={p.user} size={36} /><div><Link to={`/u/${p.user.username}`} className="font-extrabold hover:text-neon">{p.user.username}</Link><p className="text-xs text-mute">{ago(p.createdAt)}</p></div></div>
            <p className="mt-4 text-[15px] leading-relaxed">{p.body}</p>
            <p className="mt-4 flex items-center gap-1.5 text-xs font-bold text-mute"><Heart size={13} />{p.likes}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/** Mystery MC teaser: silhouette until solved, then the rapper's photo. */
function MysteryCard() {
  const { t, tx } = useI18n();
  const target = dailyMystery();
  const state = (() => { try { const s = JSON.parse(localStorage.getItem('marap_mystery')); return s?.date === moroccoDate() ? s : null; } catch { return null; } })();
  const solved = state?.done;
  return (
    <Link to="/mystery" className="card card-hover group relative flex h-full min-h-80 flex-col overflow-hidden p-7">
      <div className="absolute inset-0">
        {solved ? <ArtistArt artist={target} /> : <div className="absolute inset-0 bg-[radial-gradient(80%_70%_at_70%_20%,rgba(168,85,247,.45),transparent_70%)]" />}
        {!solved && <span className="display absolute -bottom-10 end-2 text-[16rem] leading-none text-white/10 transition duration-700 group-hover:scale-110 group-hover:text-white/20">?</span>}
      </div>
      <div className="relative">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#a855f7] px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-white">Mystery MC · {t('type.mystery')}</span>
        <h3 className="display mt-5 text-5xl">{t('home.mysteryToday')}</h3>
        <p className="mt-3 max-w-xs font-semibold text-white/80">{tx(allGames.find((g) => g.slug === 'mystery-mc').description)}</p>
      </div>
      <div className="relative mt-auto pt-8">
        {solved ? <p className="rounded-2xl bg-black/70 px-4 py-3 text-sm font-bold text-gold backdrop-blur">{t('home.mysteryDone')}</p>
          : <span className="btn btn-primary">{t('home.mysteryCta')}<ArrowRight size={16} className="rtl:rotate-180" /></span>}
      </div>
    </Link>
  );
}

/** Today's battle: one click to pick a side; the choice is kept on this device for the day. */
function TodayBattle() {
  const { t } = useI18n();
  const today = moroccoDate();
  const pair = dailyBattle(today);
  const key = 'marap_today_battle';
  const [vote, setVote] = useState(() => { try { const s = JSON.parse(localStorage.getItem(key)); return s?.date === today ? s.slug : null; } catch { return null; } });
  const choose = (slug) => { setVote(slug); localStorage.setItem(key, JSON.stringify({ date: today, slug })); };
  const picked = pair.find((a) => a.slug === vote);
  return (
    <div className="card relative flex h-full min-h-80 flex-col overflow-hidden">
      <div className="relative z-10 p-6 pb-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-blood px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-white"><Swords size={13} />{t('home.todayBattle')}</span>
        <p className="mt-2 text-sm text-mute">{t('home.todayBattleSub')}</p>
      </div>
      <div className="relative grid flex-1 grid-cols-2">
        {pair.map((a) => (
          <button key={a.slug} onClick={() => choose(a.slug)} disabled={!!vote} aria-pressed={vote === a.slug}
            className={`group relative min-h-48 overflow-hidden transition ${vote && vote !== a.slug ? 'opacity-30' : ''}`}>
            <ArtistArt artist={a} />
            <span className="display absolute inset-x-3 bottom-3 text-start text-2xl leading-none sm:text-3xl">{a.name}</span>
            {vote === a.slug && <span className="absolute end-3 top-3 grid size-10 place-items-center rounded-full bg-gold text-ink"><Check size={20} /></span>}
          </button>
        ))}
        <span className="display pointer-events-none absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-ink bg-gold text-2xl text-ink">VS</span>
      </div>
      <div className="relative flex items-center justify-between gap-3 p-4">
        <p className="text-sm font-bold">{picked ? t('home.voted', { name: picked.name }) : ' '}</p>
        <Link to="/battle" className="text-sm font-extrabold text-gold hover:underline">{t('home.battleCta')} →</Link>
      </div>
    </div>
  );
}

/** One numbered section per category, like a record's tracklist. */
function Category({ index, cat, games }) {
  const { t } = useI18n();
  if (!games.length) return null;
  return (
    <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
      <SectionHeader index={index} title={t(`cat.${cat}`)} right={<span className="pill-count"><span className="text-neon">{games.length}</span>{t('cat.count', { n: '' }).trim()}</span>} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((g, i) => <Reveal key={g._id} delay={i * 0.05}><GameCard game={g} /></Reveal>)}
      </div>
    </section>
  );
}

function CantChoose({ games }) {
  const { t } = useI18n();
  const nav = useNavigate();
  const go = () => { if (!games?.length) return; const g = games[Math.floor(Math.random() * games.length)]; nav(g.path || `/play/${g.slug}`); };
  return (
    <section className="mt-24 overflow-hidden">
      <div className="-rotate-1 border-y-2 border-black bg-gold py-3 text-black"><Marquee items={[t('home.cantChoose'), t('hero.surprise'), t('common.playNow')]} /></div>
      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-16 text-center">
        <h2 className="display text-6xl sm:text-8xl">{t('home.cantChoose')}</h2>
        <motion.button whileHover={{ scale: 1.05, rotate: -2 }} whileTap={{ scale: .95 }} onClick={go} className="btn btn-primary mt-8 !px-10 !py-5 !text-lg"><Dices size={22} />{t('home.pick')}</motion.button>
      </div>
    </section>
  );
}

export default function Home() {
  const { t } = useI18n();
  useDocumentMeta(null, t('hero.sub'));
  const games = useApi('/games');
  const stats = useApi('/stats');
  const list = games.data?.games;
  const featured = list?.filter((g) => g.featured) ?? [];

  return (
    <>
      <Hero games={list} stats={stats.data} />
      <Ticker games={list} />

      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <SectionHeader index={null} title={<span className="flex items-center gap-3"><span className="text-gold">★</span>{t('home.top')}</span>} right={<span className="pill-count"><span className="text-neon">{featured.length || '…'}</span>{t('home.mustPlays', { n: '' }).trim()}</span>} />
        {games.error && <ErrorState error={games.error} onRetry={games.reload} />}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {games.loading && [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-80" />)}
          {featured.map((g, i) => <Reveal key={g._id} delay={i * 0.06}><GameCard game={g} rank={i + 1} /></Reveal>)}
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <SectionHeader index="00" title={t('home.today')} />
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <Reveal><DailyCard /></Reveal>
          <Reveal delay={0.08}><MysteryCard /></Reveal>
          <Reveal delay={0.16} className="md:col-span-2 lg:col-span-1"><TodayBattle /></Reveal>
        </div>
      </section>

      {CATEGORIES.map((cat, i) => <Category key={cat} index={`0${i + 1}`} cat={cat} games={(list ?? []).filter((g) => (g.category || 'quizzes') === cat)} />)}

      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <Challenges />
      </section>

      <Artists />
      {/* The Pages build has no shared leaderboard or community wall */}
      {!STATIC && <Board />}
      {!STATIC && <Community />}
      <CantChoose games={list} />
    </>
  );
}
