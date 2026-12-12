// Mystery MC: guess today's rapper. Each guess is compared with the answer on city, era, style and solo/group.
// Everyone gets the same rapper on a given day (Morocco time); a practice mode picks a random one.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Lightbulb, Search, Shuffle } from 'lucide-react';
import { useI18n } from '../../lib/i18n.jsx';
import { useDocumentMeta } from '../../lib/hooks.js';
import { artists as allArtists, dailyMystery, games, isGroup, moroccoDate } from '../../lib/content.js';

const artists = allArtists.filter((a) => !a.roster); // Mystery MC compares city, era and styles
import { ArtistArt } from '../../components/ui.jsx';
import { GameHeader, ResultCard, useRecordResult } from '../../components/GameKit.jsx';

const MAX = 8;
const KEY = 'marap_mystery';
const ERA = { pioneer: 0, golden: 1, 'new-wave': 2 };

const loadDaily = (date) => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s?.date === date ? s : null; } catch { return null; } };

/** One comparison per attribute: 'hit' (same), 'near' (partly), 'miss'; era also gives a direction. */
function compare(guess, target) {
  const shared = guess.styles.filter((s) => target.styles.includes(s)).length;
  return {
    city: guess.city && guess.city === target.city ? 'hit' : 'miss',
    era: guess.generation === target.generation ? 'hit' : 'miss',
    eraDir: ERA[target.generation] > ERA[guess.generation] ? 'up' : 'down',
    style: shared === 0 ? 'miss' : shared === target.styles.length && shared === guess.styles.length ? 'hit' : 'near',
    kind: isGroup(guess) === isGroup(target) ? 'hit' : 'miss',
  };
}
const CELL = { hit: 'border-mint/60 bg-mint/20 text-white', near: 'border-gold/60 bg-gold/20 text-white', miss: 'border-white/10 bg-white/5 text-mute' };
const EMOJI = { hit: '🟩', near: '🟨', miss: '⬛' };

function GuessRow({ guess, target, index }) {
  const { t } = useI18n();
  const c = compare(guess, target);
  const win = guess.slug === target.slug;
  const cells = [
    [t('mystery.city'), guess.city || '—', c.city],
    [t('mystery.era'), t(`era.${guess.generation}`), c.era, c.era === 'miss' && (c.eraDir === 'up' ? <ArrowUp size={14} /> : <ArrowDown size={14} />)],
    [t('mystery.style'), guess.styles.slice(0, 2).join(', '), c.style],
    [t('mystery.kind'), t(isGroup(guess) ? 'mystery.group' : 'mystery.solo'), c.kind],
  ];
  return (
    <motion.li initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index === 0 ? 0 : 0 }}
      className={`grid grid-cols-[3.25rem_1fr] gap-3 rounded-2xl border p-2.5 sm:grid-cols-[4rem_10rem_repeat(4,1fr)] sm:items-stretch ${win ? 'border-mint/60 bg-mint/10' : 'border-line bg-panel'}`}>
      <div className="size-13 overflow-hidden rounded-xl sm:size-16"><ArtistArt artist={guess} fade={false} /></div>
      <div className="flex flex-col justify-center"><p className="display text-2xl leading-none">{guess.name}</p>{win && <p className="mt-1 text-xs font-extrabold uppercase text-mint">{t('mystery.found')}</p>}</div>
      <div className="col-span-2 grid grid-cols-4 gap-2 sm:col-span-4">
        {cells.map(([label, value, state, extra], i) => (
          <motion.div key={label} initial={{ rotateX: 90 }} animate={{ rotateX: 0 }} transition={{ delay: 0.1 + i * 0.12 }}
            className={`flex min-h-14 flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center ${CELL[state]}`}>
            <span className="text-[9px] font-extrabold uppercase tracking-wider opacity-70">{label}</span>
            <span className="flex items-center gap-1 text-xs font-bold leading-tight">{extra}{value}</span>
          </motion.div>
        ))}
      </div>
    </motion.li>
  );
}

export default function Mystery() {
  const { t, tx, fmtDate } = useI18n();
  const game = games.find((g) => g.slug === 'mystery-mc');
  useDocumentMeta(tx(game.title), tx(game.description));
  const today = moroccoDate();
  const { record, reset } = useRecordResult();
  const [practice, setPractice] = useState(false);
  const [target, setTarget] = useState(() => dailyMystery(today));
  const [guesses, setGuesses] = useState(() => (loadDaily(today)?.guesses ?? []).map((s) => artists.find((a) => a.slug === s)).filter(Boolean));
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(null);
  const inputRef = useRef(null);

  const won = guesses.some((g) => g.slug === target.slug);
  const lost = !won && guesses.length >= MAX;
  const over = won || lost;
  const wrong = guesses.filter((g) => g.slug !== target.slug).length;

  // Persist the daily game so a reload keeps the board (practice rounds aren't saved).
  useEffect(() => {
    if (!practice) localStorage.setItem(KEY, JSON.stringify({ date: today, guesses: guesses.map((g) => g.slug), done: over, won }));
  }, [guesses, practice, today, over, won]);

  // Score once when a round ends; the daily one can only be scored once per day.
  const scoredRef = useRef(loadDaily(today)?.done ?? false);
  useEffect(() => {
    if (!over || scoredRef.current) return;
    scoredRef.current = true;
    const xp = won ? Math.max(30, 100 - (guesses.length - 1) * 10) : 10;
    record({ gameSlug: 'mystery-mc', score: won ? (MAX - guesses.length + 1) * 100 : 0, correct: won ? 1 : 0, total: 1, xp: practice ? Math.round(xp / 2) : xp, detail: won ? t('history.mysteryWin', { name: target.name, n: guesses.length }) : t('history.mysteryLose', { name: target.name }) }).then(setSaved);
  }, [over, won, guesses.length, practice, record]);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    return artists.filter((a) => !guesses.includes(a) && (!q || a.name.toLowerCase().includes(q))).slice(0, 8);
  }, [query, guesses]);

  const guess = (a) => { if (over) return; setGuesses((g) => [a, ...g]); setQuery(''); setOpen(false); inputRef.current?.focus(); };
  const newPractice = () => {
    reset(); setSaved(null); scoredRef.current = false;
    const pool = artists.filter((a) => a.slug !== target.slug);
    setTarget(pool[Math.floor(Math.random() * pool.length)]); setGuesses([]); setPractice(true);
  };
  const hints = [wrong >= 3 && target.clues?.[0], wrong >= 5 && target.clues?.[1]].filter(Boolean);
  const grid = [...guesses].reverse().map((g) => { const c = compare(g, target); return g.slug === target.slug ? '🟩🟩🟩🟩' : [c.city, c.era, c.style, c.kind].map((s) => EMOJI[s]).join(''); }).join('\n');

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <GameHeader title={tx(game.title)} sub={practice ? t('mystery.practiceSub') : t('mystery.sub', { date: fmtDate(`${today}T12:00:00`, { weekday: 'long', day: 'numeric', month: 'long' }) })} accent={game.accent}
        right={<span className="pill-count"><span className="text-blood">{Math.max(0, MAX - guesses.length)}</span>{t('mystery.left')}</span>} />

      <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
        <div>
          {!over && (
            <div className="relative">
              <Search size={18} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-mute" />
              <input ref={inputRef} className="input !rounded-2xl !py-4 !ps-11 !text-lg" placeholder={t('mystery.placeholder')} value={query}
                onChange={(e) => { setQuery(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
                onKeyDown={(e) => { if (e.key === 'Enter' && options[0]) guess(options[0]); }}
                role="combobox" aria-expanded={open} aria-controls="mystery-options" aria-autocomplete="list" />
              <AnimatePresence>
                {open && options.length > 0 && (
                  <motion.ul id="mystery-options" role="listbox" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                    className="card absolute inset-x-0 top-full z-20 mt-2 max-h-80 overflow-auto p-2">
                    {options.map((a) => (
                      <li key={a.slug} role="option" aria-selected="false">
                        <button onMouseDown={(e) => e.preventDefault()} onClick={() => guess(a)} className="flex w-full items-center gap-3 rounded-xl p-2 text-start hover:bg-white/5">
                          <span className="size-10 overflow-hidden rounded-lg"><ArtistArt artist={a} fade={false} /></span>
                          <span className="font-bold">{a.name}</span>
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          )}

          {over && (
            <ResultCard kicker={practice ? t('mystery.practice') : t('mystery.today')} headline={won ? t('mystery.win', { n: guesses.length }) : t('mystery.lose')}
              celebrate={won} result={saved} onAgain={newPractice} shareText={`${tx(game.title)} ${practice ? '' : today} ${won ? guesses.length : 'X'}/${MAX}\n${grid}`}>
              <div className="mx-auto mt-6 aspect-square w-48 overflow-hidden rounded-[2rem] border-4 border-gold sm:w-60"><ArtistArt artist={target} big color fade={false} /></div>
              <p className="display mt-4 text-5xl">{target.name}</p>
              <Link to={`/artists/${target.slug}`} className="mt-2 inline-block text-sm font-bold text-gold hover:underline">{t('battle.seeArtist')} →</Link>
              {!practice && <p className="mt-4 text-sm text-mute">{t('mystery.comeBack')}</p>}
            </ResultCard>
          )}

          <ol className="mt-6 space-y-2.5" aria-live="polite">
            {guesses.map((g, i) => <GuessRow key={g.slug} guess={g} target={target} index={i} />)}
          </ol>
          {guesses.length === 0 && !over && <p className="mt-10 text-center text-mute">{t('mystery.empty')}</p>}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <p className="label">{t('mystery.how')}</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-center gap-2"><span className="size-4 rounded border border-mint/60 bg-mint/30" />{t('mystery.legendHit')}</li>
              <li className="flex items-center gap-2"><span className="size-4 rounded border border-gold/60 bg-gold/30" />{t('mystery.legendNear')}</li>
              <li className="flex items-center gap-2"><span className="size-4 rounded border border-white/10 bg-white/5" />{t('mystery.legendMiss')}</li>
              <li className="flex items-center gap-2"><ArrowUp size={15} className="text-gold" />{t('mystery.legendEra')}</li>
            </ul>
          </div>
          {hints.length > 0 && !over && (
            <div className="card border-gold/40 p-5">
              <p className="label flex items-center gap-1.5 !text-gold"><Lightbulb size={14} />{t('mystery.hint')}</p>
              <ul className="mt-2 space-y-1.5 text-sm font-semibold">{hints.map((h) => <li key={h}>{h}</li>)}</ul>
            </div>
          )}
          {!over && wrong < 3 && <p className="px-1 text-xs text-mute">{t('mystery.hintSoon', { n: 3 - wrong })}</p>}
          {over && !practice && <button onClick={newPractice} className="btn btn-ghost w-full"><Shuffle size={16} />{t('mystery.practiceCta')}</button>}
        </aside>
      </div>
    </div>
  );
}

