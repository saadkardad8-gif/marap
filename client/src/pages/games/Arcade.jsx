// Fast question modes that run entirely in the browser:
// True or False, Guess the Year, and the hardcore modes Survival, 60 Seconds and Perfect 10.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, Flame, Heart, Target, X, Zap } from 'lucide-react';
import { useI18n } from '../../lib/i18n.jsx';
import { useDocumentMeta } from '../../lib/hooks.js';
import { arcadePool, games, trueFalsePool, yearPool } from '../../lib/content.js';
import { Icon } from '../../components/ui.jsx';
import { Burst, Counter, GameHeader, ResultCard, useRecordResult } from '../../components/GameKit.jsx';
import { LETTERS, QuestionBody } from '../Play.jsx';

/**
 * lives: null = no lives; seconds: per-question timer (null = none); total: global timer for 60 Seconds.
 * rounds: fixed length (null = endless until lives or time run out).
 */
const MODES = {
  'true-false': { slug: 'vrai-ou-faux', rounds: 12, seconds: 6, lives: null, pool: () => trueFalsePool() },
  year: { slug: 'devine-annee', rounds: 6, seconds: 15, lives: null, pool: () => yearPool() },
  survival: { slug: 'survie', rounds: null, seconds: 12, lives: 3, pool: null },
  sixty: { slug: '60-secondes', rounds: null, seconds: null, total: 60, penalty: 5, lives: null, pool: () => arcadePool(['easy', 'medium']) },
  perfect: { slug: 'perfect-10', rounds: 10, seconds: 12, lives: 1, pool: () => [...arcadePool(['hard']), ...arcadePool(['medium'])].slice(0, 10) },
};
const FEEDBACK_MS = 900;

/** Survival gets harder every five correct answers: easy → medium → hard. */
function survivalQueue() {
  return { easy: arcadePool(['easy']), medium: arcadePool(['medium']), hard: arcadePool(['hard']) };
}
const survivalLevel = (correct) => (correct < 5 ? 'easy' : correct < 10 ? 'medium' : 'hard');

// Timers tick on wall-clock time with setInterval (not animation frames), so the clock keeps
// running in a background tab instead of freezing.
const TICK = 100;

function useTimer(ms, running, onDone) {
  const [left, setLeft] = useState(ms ?? 0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!ms) return undefined;
    setLeft(ms);
    if (!running) return undefined;
    const start = Date.now();
    const id = setInterval(() => {
      const l = Math.max(0, ms - (Date.now() - start));
      setLeft(l);
      if (l <= 0) { clearInterval(id); done.current?.(); }
    }, TICK);
    return () => clearInterval(id);
  }, [ms, running]);
  return left;
}

function Playing({ mode, cfg, onEnd }) {
  const { t, tx } = useI18n();
  const queue = useRef(null);
  if (!queue.current) queue.current = cfg.pool ? cfg.pool() : survivalQueue();
  const next = useCallback((correctSoFar) => {
    if (cfg.pool) return queue.current.shift() ?? null;
    const lvl = survivalLevel(correctSoFar);
    const from = queue.current[lvl].length ? queue.current[lvl] : queue.current.hard.length ? queue.current.hard : queue.current.medium;
    return from.shift() ?? null;
  }, [cfg]);

  const [q, setQ] = useState(() => next(0));
  const [n, setN] = useState(1);
  const [stats, setStats] = useState({ score: 0, correct: 0, answered: 0, streak: 0, maxStreak: 0, fast: 0, lives: cfg.lives });
  const [pick, setPick] = useState(null); // { choice, correct, timedOut, points }
  const [deadline, setDeadline] = useState(() => (cfg.total ? Date.now() + cfg.total * 1000 : null));
  const [clock, setClock] = useState(cfg.total ? cfg.total * 1000 : 0);
  const shownAt = useRef(Date.now());
  const ended = useRef(false);
  const statsRef = useRef(stats);
  statsRef.current = stats;

  const finish = useCallback((s) => { if (!ended.current) { ended.current = true; onEnd(s); } }, [onEnd]);

  // 60 Seconds: one global clock; penalties move the deadline closer.
  useEffect(() => {
    if (!deadline) return undefined;
    const tick = () => {
      const l = Math.max(0, deadline - Date.now());
      setClock(l);
      if (l <= 0) finish(statsRef.current);
      return l;
    };
    if (tick() <= 0) return undefined;
    const id = setInterval(() => { if (tick() <= 0) clearInterval(id); }, TICK);
    return () => clearInterval(id);
  }, [deadline, finish]);

  const perMs = cfg.seconds ? cfg.seconds * 1000 : null;
  const answer = useCallback((choice) => {
    if (pick || !q || ended.current) return;
    const elapsed = Date.now() - shownAt.current;
    const timedOut = choice === null;
    const correct = !timedOut && choice === q.answerIndex;
    const speed = perMs ? Math.max(0, 1 - elapsed / perMs) : 0.5;
    const s = { ...stats, answered: stats.answered + 1 };
    let points = 0;
    if (correct) {
      s.streak += 1; s.maxStreak = Math.max(s.maxStreak, s.streak); s.correct += 1;
      if (elapsed < 3000) s.fast += 1;
      points = Math.round((100 + speed * 50) * (1 + Math.min(s.streak - 1, 5) * 0.1));
      s.score += points;
    } else {
      s.streak = 0;
      if (s.lives !== null) s.lives -= 1;
      if (cfg.penalty && deadline) setDeadline((d) => d - cfg.penalty * 1000);
    }
    setStats(s);
    setPick({ choice, correct, timedOut, points });
    setTimeout(() => {
      const out = s.lives !== null && s.lives <= 0;
      const done = cfg.rounds && n >= cfg.rounds;
      const nq = out || done ? null : next(s.correct);
      if (!nq) return finish(s);
      setQ(nq); setN((x) => x + 1); setPick(null); shownAt.current = Date.now();
    }, correct ? FEEDBACK_MS : FEEDBACK_MS + 500);
  }, [pick, q, stats, perMs, cfg, deadline, n, next, finish]);

  const left = useTimer(perMs, !pick && !!q, () => answer(null));

  useEffect(() => {
    const onKey = (e) => {
      if (pick || !q) return;
      const k = e.key.toUpperCase();
      let i = Number(e.key) - 1;
      if (!(i >= 0 && i < q.options.length)) i = LETTERS.indexOf(k);
      if (q.type === 'true-false') { if (k === 'V' || k === 'T') i = 0; if (k === 'F') i = 1; }
      if (i >= 0 && i < q.options.length) answer(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, pick, answer]);

  if (!q) return null;
  const ratio = perMs ? left / perMs : clock / (cfg.total * 1000);
  const tf = q.type === 'true-false';

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button onClick={() => finish(stats)} className="btn btn-ghost btn-sm"><X size={14} />{t('play.quit')}</button>
        <span className="rounded-full bg-white/5 px-3 py-1.5 text-sm font-extrabold">{cfg.rounds ? t('play.q', { i: n, n: cfg.rounds }) : `#${n}`}</span>
        {stats.lives !== null && (
          <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5" aria-label={t('arcade.lives', { n: stats.lives })}>
            {Array.from({ length: cfg.lives }, (_, i) => <Heart key={i} size={15} className={i < stats.lives ? 'fill-neon text-neon' : 'text-white/20'} />)}
          </span>
        )}
        {cfg.total && <span className={`display rounded-full px-3 py-1 text-2xl tabular-nums ${clock < 10000 ? 'bg-neon/20 text-neon' : 'bg-white/5'}`}>{Math.ceil(clock / 1000)}s</span>}
        {mode === 'survival' && <span className="chip !text-gold">{t(`diff.${survivalLevel(stats.correct)}`)}</span>}
        <span className="ms-auto flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5 text-sm font-extrabold"><Flame size={15} className={stats.streak >= 2 ? 'text-neon' : 'text-mute'} />{stats.streak}</span>
        <span className="rounded-full bg-blood/20 px-3 py-1.5 text-sm font-extrabold"><Counter value={stats.score} /> <span className="text-xs text-white/60">{t('common.pts')}</span></span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={n} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className={`card relative overflow-hidden p-6 sm:p-9 ${pick && !pick.correct ? 'shake' : ''}`}>
          <div className="absolute inset-x-0 top-0 h-1.5 bg-white/5"><div className={`h-full ${ratio < .3 ? 'bg-neon' : 'bg-gold'}`} style={{ width: `${Math.max(0, ratio) * 100}%` }} /></div>
          {perMs && <p className={`flex items-center justify-end gap-1 text-xs font-extrabold tabular-nums ${ratio < .3 ? 'text-neon' : 'text-mute'}`}><Clock size={13} />{Math.ceil(left / 1000)}{t('common.sec')}</p>}
          <h2 className="mt-2 text-2xl font-extrabold leading-snug sm:text-3xl">{tx(q.prompt)}</h2>
          {q.statement ? (
            <div className="mt-5 rounded-3xl border border-white/10 bg-black/40 px-6 py-7 text-center">
              {q.clues?.[0] && <p className="font-tag mb-3 text-lg text-white/70" dir="ltr">«{tx(q.clues[0])}»</p>}
              <p className="display text-4xl leading-tight sm:text-5xl">{tx(q.statement)}</p>
            </div>
          ) : <QuestionBody q={q} elapsedRatio={perMs ? 1 - ratio : 1} result={pick ? { correctIndex: q.answerIndex } : null} />}

          <div className={`mt-7 grid gap-3 ${tf ? 'grid-cols-2' : 'sm:grid-cols-2'}`}>
            {q.options.map((o, i) => {
              const isCorrect = pick && i === q.answerIndex;
              const isWrong = pick && pick.choice === i && !pick.correct;
              const base = tf ? (i === 0 ? 'hover:border-mint' : 'hover:border-neon') : 'hover:border-white/40';
              return (
                <motion.button key={i} whileTap={!pick ? { scale: .97 } : {}} disabled={!!pick} onClick={() => answer(i)}
                  className={`flex items-center gap-3 rounded-2xl border-2 px-4 font-bold transition ${tf ? 'display justify-center py-6 text-3xl' : 'py-4 text-start text-base'}
                    ${isCorrect ? 'border-mint bg-mint/15' : isWrong ? 'border-neon bg-neon/15' : pick ? 'border-line bg-coal opacity-50' : `border-line bg-coal ${base}`}`}>
                  {tf ? (i === 0 ? <Check size={26} className="text-mint" /> : <X size={26} className="text-neon" />) : (
                    <span className={`display grid size-9 shrink-0 place-items-center rounded-xl text-xl ${isCorrect ? 'bg-mint text-black' : isWrong ? 'bg-neon' : 'bg-white/10'}`}>{isCorrect ? <Check size={18} /> : isWrong ? <X size={18} /> : LETTERS[i]}</span>
                  )}
                  <span className={tf ? '' : 'flex-1'}>{tx(o)}</span>
                </motion.button>
              );
            })}
          </div>
          <AnimatePresence>
            {pick && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span className={`display text-4xl ${pick.correct ? 'text-mint' : 'text-neon'}`}>{pick.correct ? t('play.correct') : pick.timedOut ? t('play.timeUp') : t('play.wrong')}</span>
                {pick.correct && <span className="display text-4xl text-gold">+{pick.points}</span>}
                {tf && !pick.correct && q.answer && <p className="w-full text-sm text-mute">→ <span className="font-bold text-white">{tx(q.answer)}</span></p>}
                {!pick.correct && cfg.penalty && <p className="w-full text-sm font-bold text-neon">{t('arcade.penalty', { n: cfg.penalty })}</p>}
              </motion.div>
            )}
          </AnimatePresence>
          {pick?.correct && <Burst show color="#22c55e" />}
        </motion.div>
      </AnimatePresence>
      <p className="mt-4 hidden text-center text-xs text-mute sm:block">{tf ? t('arcade.tfKeys') : `1–${q.options.length} / A–${LETTERS[q.options.length - 1]}`}</p>
    </div>
  );
}

function ArcadeGame({ mode }) {

  const { t, tx } = useI18n();
  const cfg = MODES[mode];
  const game = useMemo(() => games.find((g) => g.slug === cfg?.slug), [cfg]);
  useDocumentMeta(game ? tx(game.title) : 'Bladi Bars', game ? tx(game.description) : undefined);
  const [phase, setPhase] = useState('intro');
  const [final, setFinal] = useState(null);
  const [saved, setSaved] = useState(null);
  const [round, setRound] = useState(0);
  const { record, reset } = useRecordResult();

  const onEnd = useCallback(async (s) => {
    setFinal(s); setPhase('done');
    const total = cfg.rounds ?? s.answered;
    setSaved(await record({ gameSlug: cfg.slug, score: s.score, correct: s.correct, total, maxStreak: s.maxStreak, fast: s.fast, difficulty: mode === 'perfect' ? 'hard' : 'mixed' }));
  }, [cfg, mode, record]);

  if (!cfg || !game) return <Navigate to="/games" replace />;
  const start = () => { reset(); setSaved(null); setFinal(null); setRound((r) => r + 1); setPhase('play'); window.scrollTo({ top: 0 }); };
  const rules = t(`arcade.rules.${mode}`);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {phase !== 'play' && <GameHeader title={tx(game.title)} sub={tx(game.description)} accent={game.accent} />}
      {phase === 'intro' && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card relative mx-auto max-w-2xl overflow-hidden p-8 text-center sm:p-12">
          <div className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(80% 60% at 50% 0%, ${game.accent}55, transparent)` }} />
          <div className="relative">
            <span className="mx-auto grid size-20 place-items-center rounded-3xl border border-white/15 bg-black/40" style={{ boxShadow: `0 0 50px -8px ${game.accent}` }}><Icon name={game.icon} size={34} /></span>
            <p className="mx-auto mt-6 max-w-md text-lg font-semibold">{rules}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">{game.tags?.map((tg, i) => <span key={i} className="chip !text-sm">{tx(tg)}</span>)}</div>
            <button className="btn btn-primary mt-8 !px-12 !py-4 !text-lg" onClick={start}>{t('play.start')}</button>
          </div>
        </motion.div>
      )}
      {phase === 'play' && <Playing key={round} mode={mode} cfg={cfg} onEnd={onEnd} />}
      {phase === 'done' && final && (
        <ResultCard
          kicker={tx(game.title)}
          headline={t(mode === 'perfect' ? (final.correct >= 10 ? 'arcade.perfectWin' : 'arcade.perfectLose') : final.correct >= Math.max(1, (cfg.rounds ?? 10) * 0.7) ? 'result.great' : final.correct > 0 ? 'result.ok' : 'result.low')}
          value={final.score} unit={t('common.pts')} celebrate={final.correct >= 5}
          stats={[[t('result.correct'), cfg.rounds ? `${final.correct}/${cfg.rounds}` : final.correct, Target], [t('result.streak'), final.maxStreak, Flame], ...(mode === 'sixty' ? [[t('arcade.answered'), final.answered, Zap]] : [])]}
          result={saved} onAgain={start}
          shareText={t('arcade.share', { game: tx(game.title), score: final.score, n: final.correct })}
        />
      )}
    </div>
  );
}

/** Remount on mode change so /arcade/year → /arcade/perfect never keeps the previous run's state. */
export default function Arcade() {
  const { mode } = useParams();
  return <ArcadeGame key={mode} mode={mode} />;
}
