// Rapper Battle: an 8-artist knockout bracket. The player picks a winner in each duel until one champion is left.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Headphones, MapPin, Pause, Play, Trophy } from 'lucide-react';
import { useI18n } from '../../lib/i18n.jsx';
import { useDocumentMeta } from '../../lib/hooks.js';
import { artists, games, shuffle } from '../../lib/content.js';
import { CLIP_SECONDS, topTrack, usePreviewPlayer } from '../../lib/preview.js';
import { ArtistArt } from '../../components/ui.jsx';
import { GameHeader, ResultCard, useRecordResult } from '../../components/GameKit.jsx';

const CHAMPS_KEY = 'marap_battle_champions';
const ROUND_KEYS = ['battle.quarter', 'battle.semi', 'battle.final'];
const readChamps = () => { try { return JSON.parse(localStorage.getItem(CHAMPS_KEY)) || {}; } catch { return {}; } };

/** Play/stop button for one artist's 15-second extract, with a progress ring and the track title. */
function ClipButton({ track, isPlaying, progress, onToggle }) {
  const { t } = useI18n();
  if (track === undefined) return <span className="inline-flex h-11 items-center gap-2 rounded-full bg-black/60 px-4 text-xs font-bold text-white/70 backdrop-blur"><span className="size-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />{t('battle.loadingClip')}</span>;
  if (!track) return <span className="inline-flex h-11 items-center rounded-full bg-black/60 px-4 text-xs font-bold text-white/60 backdrop-blur">{t('battle.noClip')}</span>;
  const r = 19, c = 2 * Math.PI * r;
  return (
    <button onClick={(e) => { e.stopPropagation(); onToggle(); }} aria-pressed={isPlaying}
      aria-label={isPlaying ? t('battle.stopClip') : t('battle.playClip', { title: track.title })}
      className="group/clip relative z-10 inline-flex max-w-full items-center gap-2.5 rounded-full bg-black/70 py-1 pe-4 ps-1 text-start backdrop-blur transition hover:bg-black/85">
      <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-blood text-ink">
        {isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" className="ms-0.5" />}
        {isPlaying && (
          <svg className="absolute -inset-1 size-12 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
            <circle cx="22" cy="22" r={r} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray={c} strokeDashoffset={c * (1 - progress)} strokeLinecap="round" />
          </svg>
        )}
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] font-extrabold uppercase tracking-widest text-blood">{isPlaying ? `${Math.ceil(CLIP_SECONDS * (1 - progress))}s` : t('battle.listen')}</span>
        <span className="block truncate text-sm font-bold">{track.title}</span>
      </span>
    </button>
  );
}

function Fighter({ artist, side, onPick, state, track, isPlaying, progress, onToggle }) {
  const { t } = useI18n();
  return (
    <motion.div
      initial={{ opacity: 0, x: side === 'left' ? -80 : 80 }}
      animate={{ opacity: state === 'lost' ? 0.25 : 1, x: 0, scale: state === 'won' ? 1.04 : state === 'lost' ? 0.94 : 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 22 }}
      whileHover={state === 'idle' ? { y: -6 } : {}}
      className={`card card-hover group relative aspect-[3/4] w-full overflow-hidden sm:aspect-[4/5] ${isPlaying ? '!border-blood shadow-[0_0_50px_-12px_rgba(255,204,0,.8)]' : ''} ${state === 'won' ? '!border-gold shadow-[0_0_60px_-10px_rgba(245,179,1,.8)]' : ''}`}>
      <ArtistArt artist={artist} />
      {isPlaying && <div className="pointer-events-none absolute inset-0 animate-pulse bg-blood/10" />}
      {/* The whole card picks the winner; the listen button sits above it */}
      <button onClick={onPick} disabled={state !== 'idle'} className="absolute inset-0 cursor-pointer" aria-label={t('battle.pick', { name: artist.name })} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 sm:p-5">
        <p className="display text-3xl leading-none sm:text-6xl">{artist.name}</p>
        <p className="mt-2 hidden items-center gap-1.5 text-sm font-bold text-white/75 sm:flex">{artist.city && <><MapPin size={14} />{artist.city} · </>}{t(`era.${artist.generation}`)}</p>
        <div className="pointer-events-auto mt-3"><ClipButton track={track} isPlaying={isPlaying} progress={progress} onToggle={onToggle} /></div>
      </div>
      {state === 'won' && <span className="absolute end-4 top-4 grid size-14 place-items-center rounded-full bg-gold text-ink shadow-xl"><Crown size={28} /></span>}
      {state === 'idle' && <span className="btn btn-primary btn-sm pointer-events-none absolute end-4 top-4 opacity-0 transition group-hover:opacity-100">{t('battle.choose')}</span>}
    </motion.div>
  );
}

export default function Battle() {
  const { t, tx } = useI18n();
  const game = games.find((g) => g.slug === 'rapper-battle');
  useDocumentMeta(tx(game.title), tx(game.description));
  const { record, reset } = useRecordResult();
  const [rounds, setRounds] = useState(() => [shuffle(artists).slice(0, 8)]); // each entry: the artists still in, in bracket order
  const [winners, setWinners] = useState([]);
  const [duel, setDuel] = useState(0);
  const [picked, setPicked] = useState(null);
  const [champion, setChampion] = useState(null);
  const [saved, setSaved] = useState(null);
  const [champs, setChamps] = useState(readChamps);

  const current = rounds[rounds.length - 1];
  const pair = [current[duel * 2], current[duel * 2 + 1]];
  const totalDuels = current.length / 2;

  // 15-second extracts of each rapper's top track (fetched from Deezer per duel).
  const { play, stop, playing, progress } = usePreviewPlayer();
  const [tracks, setTracks] = useState({}); // slug -> track | null (undefined while loading)
  const [a, b] = pair;
  useEffect(() => {
    let alive = true;
    [a, b].forEach((artist) => {
      if (!artist || artist.slug in tracks) return;
      topTrack(artist.deezerId).then((tr) => { if (alive) setTracks((m) => ({ ...m, [artist.slug]: tr })); });
    });
    return () => { alive = false; };
  }, [a, b]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stop, [duel, rounds.length, stop]); // silence when the duel changes
  const toggle = (artist) => (playing === artist.slug ? stop() : play(artist.slug, tracks[artist.slug]?.preview));
  const playBoth = () => play(a.slug, tracks[a.slug]?.preview, () => play(b.slug, tracks[b.slug]?.preview));
  const bothReady = tracks[a?.slug] && tracks[b?.slug];

  const pick = useCallback((i) => {
    if (picked !== null) return;
    stop();
    setPicked(i);
    const win = pair[i];
    setTimeout(async () => {
      const w = [...winners, win];
      setPicked(null);
      if (duel + 1 < totalDuels) { setWinners(w); setDuel(duel + 1); return; }
      if (w.length === 1) {
        setChampion(win);
        const next = { ...readChamps(), [win.slug]: (readChamps()[win.slug] || 0) + 1 };
        localStorage.setItem(CHAMPS_KEY, JSON.stringify(next));
        setChamps(next);
        setSaved(await record({ gameSlug: 'rapper-battle', score: 0, correct: 0, total: 0, xp: 25 }));
        return;
      }
      setRounds([...rounds, w]); setWinners([]); setDuel(0);
    }, 900);
  }, [picked, pair, winners, duel, totalDuels, rounds, record, stop]);

  const restart = () => {
    reset(); setSaved(null); setChampion(null); setWinners([]); setDuel(0);
    setRounds([shuffle(artists).slice(0, 8)]);
  };

  const topChamps = Object.entries(champs).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([slug, n]) => ({ artist: artists.find((a) => a.slug === slug), n })).filter((x) => x.artist);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <GameHeader title={tx(game.title)} sub={tx(game.description)} accent={game.accent}
        right={!champion && (
          <div className="flex items-center gap-2">
            {ROUND_KEYS.map((k, i) => (
              <span key={k} className={`rounded-full border px-3 py-1.5 text-xs font-extrabold uppercase ${i === rounds.length - 1 ? 'border-blood bg-blood text-ink' : i < rounds.length - 1 ? 'border-white/20 text-white/60' : 'border-line text-mute'}`}>{t(k)}</span>
            ))}
          </div>
        )} />

      {!champion ? (
        <>
          <p className="mb-5 text-center text-sm font-extrabold uppercase tracking-widest text-mute">{t(ROUND_KEYS[rounds.length - 1])} · {t('battle.duel', { i: duel + 1, n: totalDuels })}</p>
          <AnimatePresence mode="wait">
            <motion.div key={`${rounds.length}-${duel}`} exit={{ opacity: 0, scale: .97 }} className="relative mx-auto grid max-w-3xl grid-cols-2 gap-3 sm:gap-6">
              {pair.map((artist, i) => (
                <Fighter key={artist.slug} artist={artist} side={i === 0 ? 'left' : 'right'} onPick={() => pick(i)}
                  state={picked === null ? 'idle' : picked === i ? 'won' : 'lost'}
                  track={tracks[artist.slug]} isPlaying={playing === artist.slug} progress={playing === artist.slug ? progress : 0} onToggle={() => toggle(artist)} />
              ))}
              <motion.span initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: -8 }} transition={{ delay: .25, type: 'spring' }}
                className="display pointer-events-none absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-ink bg-gold text-3xl text-ink shadow-2xl sm:size-24 sm:text-5xl">VS</motion.span>
            </motion.div>
          </AnimatePresence>
          <div className="mt-6 flex flex-col items-center gap-3">
            <button onClick={playing ? stop : playBoth} disabled={!bothReady && !playing} className="btn btn-primary">
              {playing ? <><Pause size={16} fill="currentColor" />{t('battle.stopClip')}</> : <><Headphones size={18} />{t('battle.listenBoth', { n: CLIP_SECONDS })}</>}
            </button>
            <p className="text-center text-sm text-mute">{t('battle.hint')}</p>
            <p className="text-center text-[11px] text-mute/80">
              {t('battle.credit')} <a href="https://www.deezer.com" target="_blank" rel="noopener noreferrer" className="font-bold underline hover:text-white">Deezer</a>
              {[a, b].map((x) => tracks[x?.slug]?.link && <span key={x.slug}> · <a href={tracks[x.slug].link} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">{x.name}</a></span>)}
            </p>
          </div>
        </>
      ) : (
        <ResultCard kicker={t('battle.champion')} headline={champion.name} celebrate result={saved} onAgain={restart}
          shareText={t('battle.share', { name: champion.name })}>
          <div className="relative mx-auto mt-6 aspect-square w-56 overflow-hidden rounded-[2rem] border-4 border-gold shadow-[0_0_80px_-10px_rgba(245,179,1,.7)] sm:w-72">
            <ArtistArt artist={champion} big color fade={false} />
            <span className="absolute left-1/2 top-2 -translate-x-1/2 text-gold drop-shadow-xl"><Crown size={44} fill="currentColor" /></span>
          </div>
          <Link to={`/artists/${champion.slug}`} className="mt-4 inline-block text-sm font-bold text-gold hover:underline">{t('battle.seeArtist')} →</Link>
        </ResultCard>
      )}

      {topChamps.length > 0 && (
        <section className="mx-auto mt-12 max-w-3xl">
          <h2 className="display flex items-center gap-2 text-3xl"><Trophy className="text-gold" />{t('battle.yourChamps')}</h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {topChamps.map(({ artist, n }, i) => (
              <li key={artist.slug} className="card flex items-center gap-3 overflow-hidden p-3">
                <span className="display w-6 text-2xl text-gold">{i + 1}</span>
                <div className="size-12 overflow-hidden rounded-xl"><ArtistArt artist={artist} fade={false} /></div>
                <div className="min-w-0"><p className="truncate font-extrabold">{artist.name}</p><p className="text-xs text-mute">{t('battle.wins', { n })}</p></div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
