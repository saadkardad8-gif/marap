import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { ArrowLeft, Check, Clock, Flame, Lock, RotateCcw, Share2, Trophy, X, Zap, Gamepad2, LogIn, Crown as CrownIcon } from 'lucide-react';
import { api } from '../lib/api.js';
import { useApi, useCountdown, useDocumentMeta } from '../lib/hooks.js';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { useToast } from '../lib/toast.jsx';
import { ACHIEVEMENT_ICONS } from '../lib/progression.js';
import { Icon, ErrorState, PageLoader, Spinner } from '../components/ui.jsx';
import { MoroccoStar } from '../components/Brand.jsx';
import { STATIC } from '../config.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function Counter({ value, className = '' }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v).toLocaleString());
  useEffect(() => { const c = animate(mv, value, { duration: 0.6, ease: 'easeOut' }); return c.stop; }, [value, mv]);
  return <motion.span className={className}>{rounded}</motion.span>;
}

function Burst({ show, color = '#f5b301' }) {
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

// ---------- Intro ----------
function Intro({ mode, game, challenge, onStart, starting, error }) {
  const { t, tx } = useI18n();
  const { user } = useAuth();
  const [difficulty, setDifficulty] = useState('medium');
  const count = mode === 'daily' ? 5 : game?.questionsPerRound;
  const secs = mode === 'daily' ? 20 : game?.timePerQuestion;
  const title = mode === 'daily' ? t('play.daily') : mode === 'challenge' ? tx(challenge?.title) : tx(game?.title);
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card relative mx-auto max-w-2xl overflow-hidden p-8 text-center sm:p-12">
      <div className="absolute inset-0 -z-0 opacity-60" style={{ background: `radial-gradient(80% 60% at 50% 0%, ${(game?.accent || '#e11d2e')}55, transparent)` }} />
      <MoroccoStar className="absolute -end-12 -top-12 w-56 opacity-10" color="#fff" width={2} />
      <div className="relative">
        <span className="mx-auto grid size-20 place-items-center rounded-3xl border border-white/15 bg-black/40" style={{ boxShadow: `0 0 50px -8px ${game?.accent || '#e11d2e'}` }}>
          {mode === 'daily' ? <Zap size={34} className="text-gold" /> : <Icon name={game?.icon} size={34} />}
        </span>
        {mode === 'challenge' && <p className="mt-5 text-xs font-extrabold uppercase tracking-widest text-gold">{t('play.challenge')}</p>}
        <h1 className="display mt-4 text-6xl sm:text-7xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-md text-mute">{mode === 'challenge' ? tx(challenge?.description) : mode === 'daily' ? t('home.daily.desc') : tx(game?.description)}</p>
        <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 text-sm font-semibold"><Clock size={15} className="text-neon" />{t('play.rules', { n: count ?? '…', s: secs ?? '…' })}</p>
        {mode === 'challenge' && challenge && (
          <div className="mt-3 flex justify-center gap-2"><span className="chip">{t('play.target', { n: challenge.targetScore })}</span><span className="chip text-gold">{t('play.bonus', { n: challenge.bonusXp })}</span><span className="chip">{t(`diff.${challenge.difficulty}`)}</span></div>
        )}

        {mode === 'normal' && (
          <div className="mt-8">
            <p className="label">{t('diff.pick')}</p>
            <div className="mx-auto mt-2 grid max-w-md grid-cols-4 gap-2" role="radiogroup">
              {['easy', 'medium', 'hard', 'mixed'].map((d) => (
                <button key={d} role="radio" aria-checked={difficulty === d} onClick={() => setDifficulty(d)}
                  className={`rounded-2xl border px-2 py-3 text-sm font-extrabold transition ${difficulty === d ? 'border-blood bg-blood/20 text-white shadow-[0_0_30px_-10px_rgba(255,42,61,.9)]' : 'border-line bg-coal text-mute hover:text-white'}`}>{t(`diff.${d}`)}</button>
              ))}
            </div>
          </div>
        )}

        {error && <p className="mt-6 rounded-2xl border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm font-semibold text-red-200" role="alert">{error}</p>}
        <button className="btn btn-primary mt-8 !px-12 !py-4 !text-lg" onClick={() => onStart(difficulty)} disabled={starting}>{starting ? <Spinner className="size-5" /> : null}{t('play.start')}</button>
        {!user && <p className="mt-5 text-xs text-mute">{t('play.guestNote')} <Link to="/register" className="font-bold text-gold hover:underline">{t('nav.register')}</Link></p>}
      </div>
    </motion.div>
  );
}

// ---------- Question views ----------
function Clues({ q, elapsedRatio, answered }) {
  const { t, tx } = useI18n();
  const n = q.clues.length;
  return (
    <div className="mt-6 space-y-2.5">
      {q.clues.map((c, i) => {
        const visible = answered || i === 0 || elapsedRatio >= i / n;
        return (
          <motion.div key={i} layout className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${visible ? 'border-white/10 bg-white/[.05]' : 'border-dashed border-white/10 bg-transparent'}`}>
            <span className={`display grid size-8 shrink-0 place-items-center rounded-lg text-lg ${visible ? 'bg-blood text-white' : 'bg-white/5 text-mute'}`}>{i + 1}</span>
            <AnimatePresence mode="wait">
              {visible
                ? <motion.span key="v" initial={{ opacity: 0, x: -10, filter: 'blur(6px)' }} animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }} className="font-semibold">{tx(c)}</motion.span>
                : <motion.span key="h" className="flex items-center gap-2 text-sm text-mute"><Lock size={14} />{t('play.clue', { i: i + 1 })}</motion.span>}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

function Bar({ q, filled }) {
  const { tx } = useI18n();
  const [before, after] = tx(q.clues[0]).split('___');
  return (
    <blockquote dir="ltr" className="relative mt-6 rounded-3xl border border-white/10 bg-black/40 px-6 py-8 text-center">
      <span className="font-tag absolute -top-4 start-5 rotate-[-4deg] rounded-md bg-gold px-2 py-0.5 text-sm text-black">bars</span>
      <p className="font-tag text-2xl leading-relaxed sm:text-3xl">
        «{before}
        <span className={`mx-1 inline-block min-w-24 border-b-4 px-2 align-baseline transition ${filled ? 'border-mint text-mint' : 'border-neon text-transparent'}`}>{filled || '____'}</span>
        {after}»
      </p>
    </blockquote>
  );
}

function ProfileCard({ q }) {
  const { tx } = useI18n();
  return (
    <div className="mt-6 grid grid-cols-[auto_1fr] items-center gap-5 rounded-3xl border border-white/10 bg-black/40 p-5">
      <div className="relative grid size-24 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-ember to-black">
        <svg viewBox="0 0 64 64" className="w-16 fill-black/80"><circle cx="32" cy="24" r="12" /><path d="M8 64c2-16 12-22 24-22s22 6 24 22z" /></svg>
        <span className="display absolute text-5xl text-neon">?</span>
      </div>
      <div className="space-y-1.5">{q.clues.map((c, i) => <p key={i} className="font-semibold">{tx(c)}</p>)}</div>
    </div>
  );
}

function QuestionBody({ q, elapsedRatio, result }) {
  const { tx } = useI18n();
  if (q.type === 'complete-lyrics') return <Bar q={q} filled={result ? tx(q.options[result.correctIndex]) : null} />;
  if (q.type === 'clues') return <Clues q={q} elapsedRatio={elapsedRatio} answered={!!result} />;
  if (q.type === 'guess-rapper' && q.clues.length) return <ProfileCard q={q} />;
  if (!q.clues.length) return null;
  return <div className="mt-5 flex flex-wrap gap-2">{q.clues.map((c, i) => <span key={i} className="chip !text-sm">{tx(c)}</span>)}</div>;
}

// ---------- Playing ----------
function Playing({ run, onFinish, onQuit }) {
  const { t, tx } = useI18n();
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [picked, setPicked] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const lock = useRef(false);
  const q = run.questions[idx];
  const total = run.questions.length;
  const ms = run.timePerQuestion * 1000;
  const left = useCountdown(ms, !result && !busy, () => submit(null));

  const submit = useCallback(async (choice) => {
    if (lock.current) return;
    lock.current = true;
    setPicked(choice);
    setBusy(true);
    try {
      const r = await api(`/play/sessions/${run.sessionId}/answer`, { method: 'POST', body: { questionId: q.id, choice } });
      setResult(r);
      setScore(r.score);
      setStreak(r.streak);
      setTimeout(() => {
        if (r.remaining === 0) onFinish();
        else { setIdx((i) => i + 1); setPicked(null); setResult(null); lock.current = false; }
      }, run.feedbackDelayMs);
    } catch (e) {
      setErr(e.message);
      lock.current = false;
    } finally { setBusy(false); }
  }, [q, run, onFinish]);

  // Keyboard: 1-4 / A-D to answer
  useEffect(() => {
    const onKey = (e) => {
      if (result || busy) return;
      const n = Number(e.key) - 1;
      const l = LETTERS.indexOf(e.key.toUpperCase());
      const i = n >= 0 && n < q.options.length ? n : l >= 0 && l < q.options.length ? l : -1;
      if (i >= 0) submit(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, result, busy, submit]);

  if (err) return <ErrorState error={{ message: err }} onRetry={() => { setErr(null); onQuit(); }} />;
  const ratio = left / ms;
  const wrong = result && !result.correct;

  return (
    <div className="mx-auto max-w-3xl">
      {/* HUD */}
      <div className="mb-4 flex items-center gap-3">
        <button onClick={onQuit} className="btn btn-ghost btn-sm" aria-label={t('play.quit')}><X size={14} /><span className="hidden sm:inline">{t('play.quit')}</span></button>
        <div className="flex flex-1 gap-1" aria-label={t('play.q', { i: idx + 1, n: total })}>
          {run.questions.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition ${i < idx ? 'bg-white/70' : i === idx ? 'bg-neon' : 'bg-white/10'}`} />)}
        </div>
        <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5 text-sm font-extrabold"><Flame size={15} className={streak >= 2 ? 'text-neon' : 'text-mute'} />{streak}</span>
        <span className="rounded-full bg-blood/20 px-3 py-1.5 text-sm font-extrabold text-white"><Counter value={score} /> <span className="text-xs text-white/60">{t('common.pts')}</span></span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={idx} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className={`card relative overflow-hidden p-6 sm:p-9 ${wrong ? 'shake' : ''}`}>
          {/* Timer */}
          <div className="absolute inset-x-0 top-0 h-1.5 bg-white/5">
            <div className={`h-full transition-colors ${ratio < .3 ? 'bg-neon' : 'bg-gold'}`} style={{ width: `${ratio * 100}%` }} />
          </div>
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-widest text-mute">
            <span>{t('play.q', { i: idx + 1, n: total })} · {t(`diff.${q.difficulty}`)}</span>
            <span className={`flex items-center gap-1 tabular-nums ${ratio < .3 ? 'text-neon' : ''}`}><Clock size={13} />{Math.ceil(left / 1000)}{t('common.sec')}</span>
          </div>
          <h2 className="mt-4 text-2xl font-extrabold leading-snug sm:text-3xl">{tx(q.prompt)}</h2>
          <QuestionBody q={q} elapsedRatio={1 - ratio} result={result} />

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {q.options.map((o, i) => {
              const isCorrect = result && i === result.correctIndex;
              const isWrongPick = result && picked === i && !result.correct;
              return (
                <motion.button key={i} whileHover={!result ? { scale: 1.02 } : {}} whileTap={!result ? { scale: .97 } : {}} disabled={!!result || busy} onClick={() => submit(i)}
                  className={`group relative flex items-center gap-3 rounded-2xl border-2 px-4 py-4 text-start text-base font-bold transition
                    ${isCorrect ? 'border-mint bg-mint/15 text-white' : isWrongPick ? 'border-neon bg-neon/15' : result ? 'border-line bg-coal opacity-50' : picked === i ? 'border-gold bg-gold/10' : 'border-line bg-coal hover:border-white/40'}`}>
                  <span className={`display grid size-9 shrink-0 place-items-center rounded-xl text-xl ${isCorrect ? 'bg-mint text-black' : isWrongPick ? 'bg-neon' : 'bg-white/10'}`}>
                    {isCorrect ? <Check size={18} /> : isWrongPick ? <X size={18} /> : LETTERS[i]}
                  </span>
                  <span className="flex-1">{tx(o)}</span>
                  {busy && picked === i && <Spinner className="size-4" />}
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <span className={`display text-4xl ${result.correct ? 'text-mint' : 'text-neon'}`}>{result.correct ? t('play.correct') : result.timedOut ? t('play.timeUp') : t('play.wrong')}</span>
                {result.correct && <motion.span initial={{ scale: .4, y: 10 }} animate={{ scale: 1, y: 0 }} className="display text-4xl text-gold">+{result.points}</motion.span>}
                {result.explanation && tx(result.explanation) && <p className="w-full text-sm text-mute">{tx(result.explanation)}</p>}
              </motion.div>
            )}
          </AnimatePresence>
          {result?.correct && <Burst show color="#22c55e" />}
        </motion.div>
      </AnimatePresence>
      <p className="mt-4 hidden text-center text-xs text-mute sm:block">1–{q.options.length} / A–{LETTERS[q.options.length - 1]}</p>
    </div>
  );
}

// ---------- Results ----------
function Results({ res, onAgain, mode }) {
  const { t, tx, fmt } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const ratio = res.correct / res.total;
  const grade = ratio === 1 ? 'perfect' : ratio >= .7 ? 'great' : ratio >= .4 ? 'ok' : 'low';
  const share = async () => {
    const text = `MARAP · ${res.score} pts (${res.correct}/${res.total}) 🇲🇦🎤`;
    try {
      if (navigator.share) await navigator.share({ title: 'MARAP', text, url: location.origin });
      else { await navigator.clipboard.writeText(`${text} ${location.origin}`); toast(t('result.copied')); }
    } catch { /* share sheet dismissed */ }
  };
  return (
    <div className="mx-auto max-w-3xl">
      <motion.div initial={{ opacity: 0, scale: .95 }} animate={{ opacity: 1, scale: 1 }} className="card relative overflow-hidden p-8 text-center sm:p-12">
        <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_0%,rgba(225,29,46,.35),transparent)]" />
        <Burst show={ratio >= .7} />
        <div className="relative">
          <p className="text-xs font-extrabold uppercase tracking-widest text-mute">{t('result.title')}</p>
          <h1 className="display mt-2 text-6xl sm:text-8xl">{t(`result.${grade}`)}</h1>
          <p className="display mt-6 text-8xl text-gold sm:text-9xl"><Counter value={res.score} /></p>
          <p className="text-sm font-bold uppercase tracking-widest text-mute">{t('common.pts')}</p>

          <div className="mt-8 grid grid-cols-3 gap-3">
            {[[t('result.correct'), `${res.correct}/${res.total}`, Check], [t('result.streak'), res.maxStreak, Flame], [t('result.xp'), `+${res.xpEarned}`, Zap]].map(([l, v, I]) => (
              <div key={l} className="rounded-2xl border border-white/10 bg-black/30 p-4"><I size={18} className="mx-auto text-neon" /><p className="display mt-2 text-3xl">{v}</p><p className="text-[11px] font-bold uppercase text-mute">{l}</p></div>
            ))}
          </div>

          {mode === 'challenge' && <p className={`mt-6 rounded-2xl px-4 py-3 text-sm font-bold ${res.challengeMet ? 'bg-mint/15 text-mint' : 'bg-white/5 text-mute'}`}>{t(res.challengeMet ? 'result.challengeMet' : 'result.challengeMissed')}</p>}
          {res.progress?.leveledUp && (
            <motion.p initial={{ scale: .8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: .6 }} className="mt-6 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2 font-extrabold text-black"><CrownIcon size={18} />{t('result.levelUp', { n: res.progress.level })}</motion.p>
          )}
          {res.progress?.unlocked?.length > 0 && (
            <div className="mt-6">
              <p className="label">{t('result.unlocked')}</p>
              <div className="flex flex-wrap justify-center gap-2">
                {res.progress.unlocked.map((k, i) => (
                  <motion.span key={k} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: .8 + i * .15 }} className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/10 px-4 py-2 text-sm font-bold text-gold">
                    <Icon name={ACHIEVEMENT_ICONS[k]} size={16} />{t(`ach.${k}`)}
                  </motion.span>
                ))}
              </div>
            </div>
          )}
          {!user && <Link to="/register" className="btn btn-gold mt-8"><LogIn size={16} />{t('result.saveCta')}</Link>}

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {mode !== 'daily' && <button onClick={onAgain} className="btn btn-primary"><RotateCcw size={16} />{t('result.again')}</button>}
            <Link to="/games" className="btn btn-ghost"><Gamepad2 size={16} />{t('result.other')}</Link>
            <Link to={STATIC ? `/u/${user?.username ?? ''}` : '/leaderboard'} className="btn btn-ghost"><Trophy size={16} />{t(STATIC ? 'nav.profile' : 'nav.leaderboard')}</Link>
            <button onClick={share} className="btn btn-ghost"><Share2 size={16} />{t('result.share')}</button>
          </div>
        </div>
      </motion.div>

      <h2 className="display mt-12 text-4xl">{t('result.review')}</h2>
      <ol className="mt-4 space-y-2">
        {res.review.map((r, i) => (
          <li key={i} className="card flex items-center gap-4 p-4">
            <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${r.correct ? 'bg-mint/20 text-mint' : 'bg-neon/15 text-neon'}`}>{r.correct ? <Check size={16} /> : <X size={16} />}</span>
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{tx(r.prompt)}</p><p className="text-sm text-mute">→ <span className="font-bold text-white">{tx(r.answer)}</span></p></div>
            <span className="text-end text-sm font-extrabold text-gold">{r.points ? `+${fmt(r.points)}` : '0'}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------- Page ----------
export default function Play({ mode = 'normal' }) {
  const { slug, id } = useParams();
  const { t, tx } = useI18n();
  const { refresh } = useAuth();
  const nav = useNavigate();
  const gameReq = useApi(mode === 'normal' ? `/games/${slug}` : null);
  const chReq = useApi(mode === 'challenge' ? '/challenges' : null);
  const challenge = chReq.data?.challenges.find((c) => c._id === id);
  const chGame = useApi(challenge ? `/games/${challenge.gameSlug}` : null);
  const game = gameReq.data?.game || chGame.data?.game;

  const [phase, setPhase] = useState('intro');
  const [run, setRun] = useState(null);
  const [res, setRes] = useState(null);
  const [startErr, setStartErr] = useState(null);
  const [starting, setStarting] = useState(false);
  useDocumentMeta(mode === 'daily' ? t('play.daily') : tx(game?.title) || t('nav.games'));

  const start = async (difficulty) => {
    setStarting(true); setStartErr(null);
    try {
      const r = mode === 'daily' ? await api('/play/daily/start', { method: 'POST' })
        : await api('/play/start', { method: 'POST', body: mode === 'challenge' ? { challengeId: id } : { gameSlug: slug, difficulty } });
      setRun(r); setPhase('playing');
    } catch (e) { setStartErr(e.message); } finally { setStarting(false); }
  };

  const finish = useCallback(async () => {
    setPhase('finishing');
    try {
      const r = await api(`/play/sessions/${run.sessionId}/finish`, { method: 'POST' });
      setRes(r); setPhase('results'); refresh();
    } catch (e) { setStartErr(e.message); setPhase('intro'); }
  }, [run, refresh]);

  const quit = async () => {
    if (run && phase === 'playing') await api(`/play/sessions/${run.sessionId}/finish`, { method: 'POST' }).catch(() => {});
    refresh();
    nav(mode === 'normal' ? '/games' : '/');
  };

  const loadErr = gameReq.error || chReq.error || (mode === 'challenge' && chReq.data && !challenge && { message: 'This challenge is over or does not exist.' });
  const loading = (mode === 'normal' && gameReq.loading) || (mode === 'challenge' && (chReq.loading || chGame.loading));

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {phase === 'intro' && <Link to={mode === 'normal' ? '/games' : '/'} className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-mute hover:text-white"><ArrowLeft size={16} className="rtl:rotate-180" />{t('common.back')}</Link>}
      {loadErr ? <ErrorState error={loadErr} onRetry={() => nav('/games')} /> : loading ? <PageLoader /> : (
        <>
          {phase === 'intro' && <Intro mode={mode} game={game} challenge={challenge} onStart={start} starting={starting} error={startErr} />}
          {phase === 'playing' && run && <Playing run={run} onFinish={finish} onQuit={quit} />}
          {phase === 'finishing' && <div className="flex flex-col items-center gap-3 py-24 text-mute"><Spinner className="size-8 text-neon" />{t('play.loadingQ')}</div>}
          {phase === 'results' && res && <Results res={res} mode={mode} onAgain={() => { setRes(null); setRun(null); setPhase('intro'); }} />}
        </>
      )}
    </div>
  );
}
