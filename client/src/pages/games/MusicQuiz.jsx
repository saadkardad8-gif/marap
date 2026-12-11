// Music games built on real Deezer data (official 30 s previews, album titles, years and covers):
//   blind    — Blind test: hear 15 s of a track, name the artist or the title
//   released — Who released it?: an album cover, its title and year; name the artist
//   zoom     — Cover zoom: a cover zoomed way in that slowly opens; name the album
// Questions are drawn from what Deezer returns, so nothing about the music is invented.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, Flame, Headphones, Target, Volume2, X } from 'lucide-react';
import { useI18n } from '../../lib/i18n.jsx';
import { useDocumentMeta } from '../../lib/hooks.js';
import { artists, games, shuffle } from '../../lib/content.js';
import { artistAlbums, artistTracks, CLIP_SECONDS, usePreviewPlayer } from '../../lib/preview.js';
import { Icon, Spinner } from '../../components/ui.jsx';
import { Burst, Counter, GameHeader, ResultCard, useRecordResult } from '../../components/GameKit.jsx';
import { LETTERS } from '../Play.jsx';

const MODES = {
  blind: { slug: 'blind-test', rounds: 8, seconds: 20 },
  released: { slug: 'qui-l-a-sorti', rounds: 8, seconds: 15 },
  zoom: { slug: 'zoom-pochette', rounds: 8, seconds: 15 },
  first: { slug: 'sorti-en-premier', rounds: 8, seconds: 10 },
};
const FEEDBACK_MS = 1600;
const withDeezer = artists.filter((a) => a.deezerId);

/** Loads every artist's tracks or albums from Deezer (in parallel). */
async function loadLibrary(mode) {
  const lists = await Promise.all(withDeezer.map(async (a) => ({ artist: a, items: mode === 'blind' ? await artistTracks(a.deezerId) : await artistAlbums(a.deezerId) })));
  return lists.filter((l) => l.items.length > 0);
}

const pickN = (arr, n, exclude = []) => shuffle(arr.filter((x) => !exclude.includes(x))).slice(0, n);

/** Builds the round's questions from the library. Options are shuffled; `answer` is the right option's index. */
function buildQuestions(mode, lib, rounds) {
  const artistNames = lib.map((l) => l.artist.name);
  const all = lib.flatMap((l) => l.items.map((item) => ({ item, artist: l.artist })));
  const used = new Set();
  const out = [];
  if (mode === 'first') {
    // Two dated releases from different years; the answer is the older one.
    const dated = all.filter((x) => x.item.year);
    for (let tries = 0; tries < 300 && out.length < rounds; tries++) {
      const [p, q] = pickN(dated, 2);
      if (!p || !q || p.item.year === q.item.year) continue;
      const key = [p.item.id, q.item.id].sort().join('-');
      if (used.has(key) || out.some((o) => o.pair.some((x) => x.item.id === p.item.id || x.item.id === q.item.id))) continue;
      used.add(key);
      const older = p.item.year < q.item.year ? 0 : 1;
      const pair = [p, q];
      out.push({ kind: 'pair', pair, item: pair[older].item, artist: pair[older].artist, options: pair.map((x) => `${x.item.title} · ${x.artist.name}`), answer: older });
    }
    return out;
  }
  for (const { item, artist } of shuffle(all)) {
    if (out.length >= rounds) break;
    const key = `${artist.slug}-${item.title.toLowerCase()}`;
    if (used.has(key)) continue;
    used.add(key);
    // Spread rounds across artists: no more than two from the same one.
    if (out.filter((q) => q.artist.slug === artist.slug).length >= 2) continue;
    let kind = 'artist';
    let options;
    if (mode === 'blind' && out.length % 2 === 1) {
      // Every other blind-test round asks for the title, using the same artist's other tracks when possible.
      const own = lib.find((l) => l.artist.slug === artist.slug).items.map((x) => x.title).filter((x) => x !== item.title);
      const others = all.filter((x) => x.artist.slug !== artist.slug).map((x) => x.item.title);
      const distractors = [...pickN(own, 3), ...pickN(others, 3)].filter((x, i, arr) => arr.indexOf(x) === i).slice(0, 3);
      if (distractors.length === 3) { kind = 'title'; options = shuffle([item.title, ...distractors]); }
    }
    if (mode === 'zoom') {
      const others = all.filter((x) => x.item.title !== item.title).map((x) => `${x.item.title} · ${x.artist.name}`);
      const right = `${item.title} · ${artist.name}`;
      options = shuffle([right, ...pickN([...new Set(others)], 3)]);
      out.push({ kind: 'album', item, artist, options, answer: options.indexOf(right) });
      continue;
    }
    if (!options) {
      options = shuffle([artist.name, ...pickN(artistNames, 3, [artist.name])]);
    }
    const right = kind === 'title' ? item.title : artist.name;
    out.push({ kind, item, artist, options, answer: options.indexOf(right) });
  }
  return out;
}

function useClock(ms, running, onDone) {
  const [left, setLeft] = useState(ms);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    setLeft(ms);
    if (!running) return undefined;
    const start = Date.now();
    const id = setInterval(() => {
      const l = Math.max(0, ms - (Date.now() - start));
      setLeft(l);
      if (l <= 0) { clearInterval(id); done.current?.(); }
    }, 100);
    return () => clearInterval(id);
  }, [ms, running]);
  return left;
}

/** The visual for one question: a pulsing record (blind test), the cover (released), or the zooming cover. */
function Stage({ mode, q, ratio, revealed, playing, progress }) {
  const { t } = useI18n();
  if (mode === 'first') return null; // the two covers are the answer buttons
  if (mode === 'blind') {
    return (
      <div className="relative mx-auto mt-5 grid aspect-square w-48 place-items-center sm:w-56">
        <motion.div animate={{ rotate: playing ? 360 : 0 }} transition={{ repeat: playing ? Infinity : 0, duration: 3, ease: 'linear' }}
          className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,#111_0_2px,#1c1c1c_3px_5px)] shadow-[0_20px_60px_-20px_rgba(0,0,0,.9)]" />
        <div className="relative size-24 overflow-hidden rounded-full border-4 border-ink sm:size-28">
          {revealed && q.item.cover ? <img src={q.item.cover} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center bg-blood text-ink"><Headphones size={34} /></div>}
        </div>
        {playing && (
          <svg className="absolute -inset-2 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="48" fill="none" stroke="var(--color-blood)" strokeWidth="1.6" strokeDasharray={301.6} strokeDashoffset={301.6 * (1 - progress)} strokeLinecap="round" />
          </svg>
        )}
        <p className="absolute -bottom-8 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-mute"><Volume2 size={14} className={playing ? 'animate-pulse text-blood' : ''} />{playing ? t('music.playing') : t('music.replay')}</p>
      </div>
    );
  }
  const zoom = mode === 'zoom' && !revealed ? 1 + 4.5 * Math.max(0, ratio) : 1; // from ×5.5 down to ×1 as time runs out
  return (
    <div className="mx-auto mt-5 w-56 sm:w-64">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-white/10 bg-coal shadow-[0_30px_60px_-30px_rgba(0,0,0,.9)]">
        <img src={q.item.coverBig || q.item.cover} alt="" className="size-full object-cover transition-transform duration-200 ease-linear" style={{ transform: `scale(${zoom})`, transformOrigin: '38% 42%' }} />
      </div>
      {mode === 'released' && (
        <div className="mt-3 text-center">
          <p className="display text-3xl leading-none">{q.item.title}</p>
          <p className="mt-1 text-sm font-bold text-mute">{t(q.item.type === 'ep' ? 'music.ep' : 'music.album')}{q.item.year ? ` · ${q.item.year}` : ''}</p>
        </div>
      )}
    </div>
  );
}

function Playing({ mode, cfg, questions, onEnd }) {
  const { t } = useI18n();
  const [idx, setIdx] = useState(0);
  const [pick, setPick] = useState(null);
  const [stats, setStats] = useState({ score: 0, correct: 0, streak: 0, maxStreak: 0, fast: 0 });
  const shownAt = useRef(Date.now());
  const { play, stop, playing, progress } = usePreviewPlayer();
  const q = questions[idx];
  const ms = cfg.seconds * 1000;

  const listen = useCallback(() => { if (q?.item.preview) play(q.item.id, q.item.preview); }, [q, play]);
  useEffect(() => { shownAt.current = Date.now(); if (mode === 'blind') listen(); }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stop, [stop]);

  const answer = useCallback((choice) => {
    if (pick) return;
    const elapsed = Date.now() - shownAt.current;
    const correct = choice !== null && choice === q.answer;
    const s = { ...stats };
    let points = 0;
    if (correct) {
      s.streak += 1; s.maxStreak = Math.max(s.maxStreak, s.streak); s.correct += 1;
      if (elapsed < 3000) s.fast += 1;
      points = Math.round((100 + Math.max(0, 1 - elapsed / ms) * 100) * (1 + Math.min(s.streak - 1, 5) * 0.1));
      s.score += points;
    } else s.streak = 0;
    setStats(s);
    setPick({ choice, correct, points, timedOut: choice === null });
    setTimeout(() => {
      if (idx + 1 >= questions.length) { stop(); onEnd(s); return; }
      setIdx(idx + 1); setPick(null);
    }, FEEDBACK_MS);
  }, [pick, q, stats, ms, idx, questions.length, onEnd, stop]);

  const left = useClock(ms, !pick, () => answer(null));
  useEffect(() => {
    const onKey = (e) => {
      if (pick) return;
      if (e.key === ' ' && mode === 'blind') { e.preventDefault(); listen(); return; }
      const i = Number(e.key) - 1 >= 0 ? Number(e.key) - 1 : LETTERS.indexOf(e.key.toUpperCase());
      if (i >= 0 && i < q.options.length) answer(i);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pick, q, answer, listen, mode]);

  const ratio = left / ms;
  const prompt = mode === 'blind' ? t(q.kind === 'title' ? 'music.whichTitle' : 'music.whichArtist') : mode === 'zoom' ? t('music.whichCover') : mode === 'first' ? t('music.whichFirst') : t('music.whoReleased');

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center gap-3">
        <button onClick={() => { stop(); onEnd(stats); }} className="btn btn-ghost btn-sm"><X size={14} />{t('play.quit')}</button>
        <div className="flex flex-1 gap-1">{questions.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < idx ? 'bg-white/70' : i === idx ? 'bg-blood' : 'bg-white/10'}`} />)}</div>
        <span className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5 text-sm font-extrabold"><Flame size={15} className={stats.streak >= 2 ? 'text-blood' : 'text-mute'} />{stats.streak}</span>
        <span className="rounded-full bg-blood/20 px-3 py-1.5 text-sm font-extrabold"><Counter value={stats.score} /> <span className="text-xs text-white/60">{t('common.pts')}</span></span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={idx} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          className={`card relative overflow-hidden p-6 sm:p-9 ${pick && !pick.correct ? 'shake' : ''}`}>
          <div className="absolute inset-x-0 top-0 h-1.5 bg-white/5"><div className={`h-full ${ratio < .3 ? 'bg-neon' : 'bg-blood'}`} style={{ width: `${ratio * 100}%` }} /></div>
          <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-widest text-mute">
            <span>{t('play.q', { i: idx + 1, n: questions.length })}</span>
            <span className={`flex items-center gap-1 tabular-nums ${ratio < .3 ? 'text-neon' : ''}`}><Clock size={13} />{Math.ceil(left / 1000)}{t('common.sec')}</span>
          </div>
          <h2 className="mt-3 text-center text-2xl font-extrabold sm:text-3xl">{prompt}</h2>
          <Stage mode={mode} q={q} ratio={ratio} revealed={!!pick} playing={playing === q.item.id} progress={progress} />
          {mode === 'blind' && !pick && (
            <div className="mt-10 flex justify-center"><button onClick={listen} className="btn btn-ghost btn-sm"><Headphones size={14} />{t('music.listenAgain')}</button></div>
          )}

          {q.kind === 'pair' ? (
            <div className="relative mt-6 grid grid-cols-2 gap-3 sm:gap-5">
              {q.pair.map(({ item, artist }, i) => {
                const isCorrect = pick && i === q.answer;
                const isWrong = pick && pick.choice === i && !pick.correct;
                return (
                  <motion.button key={item.id} whileTap={!pick ? { scale: .97 } : {}} whileHover={!pick ? { y: -4 } : {}} disabled={!!pick} onClick={() => answer(i)}
                    className={`overflow-hidden rounded-2xl border-2 bg-coal text-start transition ${isCorrect ? 'border-mint' : isWrong ? 'border-neon' : pick ? 'border-line opacity-60' : 'border-line hover:border-blood'}`}>
                    <div className="relative aspect-square">
                      <img src={item.coverBig || item.cover} alt="" className="size-full object-cover" />
                      <span className={`display absolute start-2 top-2 grid size-9 place-items-center rounded-xl text-xl ${isCorrect ? 'bg-mint text-black' : isWrong ? 'bg-neon' : 'bg-black/60 text-white backdrop-blur'}`}>{isCorrect ? <Check size={18} /> : isWrong ? <X size={18} /> : LETTERS[i]}</span>
                      {pick && <motion.span initial={{ scale: .5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`display absolute bottom-2 end-2 rounded-xl px-3 py-1 text-3xl ${isCorrect ? 'bg-mint text-black' : 'bg-black/75 text-white'}`}>{item.year}</motion.span>}
                    </div>
                    <div className="p-3"><p className="display truncate text-xl leading-none sm:text-2xl">{item.title}</p><p className="mt-1 truncate text-sm font-bold text-mute">{artist.name}</p></div>
                  </motion.button>
                );
              })}
              <span className="display pointer-events-none absolute left-1/2 top-[38%] grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-ink bg-blood text-2xl text-ink shadow-xl">VS</span>
            </div>
          ) : (
          <div className={`grid gap-3 sm:grid-cols-2 ${mode === 'blind' && !pick ? 'mt-5' : 'mt-10'}`}>
            {q.options.map((o, i) => {
              const isCorrect = pick && i === q.answer;
              const isWrong = pick && pick.choice === i && !pick.correct;
              return (
                <motion.button key={o} whileTap={!pick ? { scale: .97 } : {}} disabled={!!pick} onClick={() => answer(i)}
                  className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-4 text-start font-bold transition ${isCorrect ? 'border-mint bg-mint/15' : isWrong ? 'border-neon bg-neon/15' : pick ? 'border-line bg-coal opacity-50' : 'border-line bg-coal hover:border-white/40'}`}>
                  <span className={`display grid size-9 shrink-0 place-items-center rounded-xl text-xl ${isCorrect ? 'bg-mint text-black' : isWrong ? 'bg-neon' : 'bg-white/10'}`}>{isCorrect ? <Check size={18} /> : isWrong ? <X size={18} /> : LETTERS[i]}</span>
                  <span className="flex-1">{o}</span>
                </motion.button>
              );
            })}
          </div>
          )}
          <AnimatePresence>
            {pick && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span className={`display text-4xl ${pick.correct ? 'text-mint' : 'text-neon'}`}>{pick.correct ? t('play.correct') : pick.timedOut ? t('play.timeUp') : t('play.wrong')}</span>
                {pick.correct && <span className="display text-4xl text-blood">+{pick.points}</span>}
                <p className="w-full text-sm text-mute">
                  {q.item.title} · <span className="font-bold text-white">{q.artist.name}</span>{q.item.year ? ` · ${q.item.year}` : ''} ·{' '}
                  <a href={q.item.link} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Deezer</a>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
          {pick?.correct && <Burst show color="#22c55e" />}
        </motion.div>
      </AnimatePresence>
      <p className="mt-4 text-center text-[11px] text-mute">{t('music.credit')} <a href="https://www.deezer.com" target="_blank" rel="noopener noreferrer" className="font-bold underline">Deezer</a>{mode === 'blind' ? ` · ${t('music.keys')}` : ''}</p>
    </div>
  );
}

function MusicGame({ mode }) {
  const { t, tx } = useI18n();
  const cfg = MODES[mode];
  const game = useMemo(() => games.find((g) => g.slug === cfg?.slug), [cfg]);
  useDocumentMeta(game ? tx(game.title) : 'MARAP', game ? tx(game.description) : undefined);
  const [phase, setPhase] = useState('intro');
  const [questions, setQuestions] = useState(null);
  const [error, setError] = useState(null);
  const [final, setFinal] = useState(null);
  const [saved, setSaved] = useState(null);
  const [round, setRound] = useState(0);
  const { record, reset } = useRecordResult();

  const start = async () => {
    reset(); setSaved(null); setFinal(null); setError(null); setPhase('loading');
    window.scrollTo({ top: 0 });
    const lib = await loadLibrary(mode);
    const qs = buildQuestions(mode, lib, cfg.rounds);
    if (qs.length < 4) { setError(t('music.offline')); setPhase('intro'); return; }
    setQuestions(qs); setRound((r) => r + 1); setPhase('play');
  };
  const onEnd = useCallback(async (s) => {
    setFinal(s); setPhase('done');
    setSaved(await record({ gameSlug: cfg.slug, score: s.score, correct: s.correct, total: questions?.length ?? cfg.rounds, maxStreak: s.maxStreak, fast: s.fast }));
  }, [cfg, record, questions]);

  if (!cfg || !game) return <Navigate to="/games" replace />;
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {phase !== 'play' && <GameHeader title={tx(game.title)} sub={tx(game.description)} accent={game.accent} />}
      {(phase === 'intro' || phase === 'loading') && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card relative mx-auto max-w-2xl overflow-hidden p-8 text-center sm:p-12">
          <div className="absolute inset-0 opacity-50" style={{ background: `radial-gradient(80% 60% at 50% 0%, ${game.accent}55, transparent)` }} />
          <div className="relative">
            <span className="mx-auto grid size-20 place-items-center rounded-3xl border border-white/15 bg-black/40" style={{ boxShadow: `0 0 50px -8px ${game.accent}` }}><Icon name={game.icon} size={34} /></span>
            <p className="mx-auto mt-6 max-w-md text-lg font-semibold">{t(`music.rules.${mode}`, { n: cfg.rounds, s: cfg.seconds, clip: CLIP_SECONDS })}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">{game.tags?.map((tg, i) => <span key={i} className="chip !text-sm">{tx(tg)}</span>)}</div>
            {error && <p className="mt-6 rounded-2xl border border-neon/30 bg-neon/10 px-4 py-3 text-sm font-semibold" role="alert">{error}</p>}
            <button className="btn btn-primary mt-8 !px-12 !py-4 !text-lg" onClick={start} disabled={phase === 'loading'}>
              {phase === 'loading' ? <><Spinner className="size-5" />{t('music.loading')}</> : t('play.start')}
            </button>
            {mode === 'blind' && <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-mute"><Volume2 size={14} />{t('music.soundOn')}</p>}
          </div>
        </motion.div>
      )}
      {phase === 'play' && questions && <Playing key={round} mode={mode} cfg={cfg} questions={questions} onEnd={onEnd} />}
      {phase === 'done' && final && (
        <ResultCard kicker={tx(game.title)} headline={t(final.correct >= questions.length * 0.7 ? 'result.great' : final.correct > 0 ? 'result.ok' : 'result.low')}
          value={final.score} unit={t('common.pts')} celebrate={final.correct >= questions.length * 0.7}
          stats={[[t('result.correct'), `${final.correct}/${questions.length}`, Target], [t('result.streak'), final.maxStreak, Flame]]}
          result={saved} onAgain={start} shareText={t('arcade.share', { game: tx(game.title), score: final.score, n: final.correct })} />
      )}
    </div>
  );
}

/** Remount per mode so switching games never keeps the previous run. */
export default function MusicQuiz() {
  const { mode } = useParams();
  return <MusicGame key={mode} mode={mode} />;
}
