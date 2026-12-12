// Album Battle: eight real albums from the scene (Deezer covers, titles, years), head to head until one GOAT is left.
// Each cover can play 15 seconds of the album's most played track.
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Headphones, Pause, Play, Trophy } from 'lucide-react';
import { useI18n } from '../../lib/i18n.jsx';
import { useDocumentMeta } from '../../lib/hooks.js';
import { artists, games, shuffle } from '../../lib/content.js';
import { albumBestTrack, artistAlbums, CLIP_SECONDS, usePreviewPlayer } from '../../lib/preview.js';
import { Spinner } from '../../components/ui.jsx';
import { GameHeader, ResultCard, useRecordResult } from '../../components/GameKit.jsx';

const ROUND_KEYS = ['battle.quarter', 'battle.semi', 'battle.final'];
const goatsKey = (kind) => (kind === 'ep' ? 'marap_ep_goats' : 'marap_album_goats');
const readGoats = (kind) => { try { return JSON.parse(localStorage.getItem(goatsKey(kind))) || []; } catch { return []; } };

/** Eight albums, at most one per artist first, then filled with others. */
async function drawField(kind) {
  const lists = await Promise.all(artists.filter((a) => a.deezerId).map(async (artist) => (await artistAlbums(artist.deezerId)).filter((al) => kind !== 'ep' || al.type === 'ep').map((al) => ({ ...al, artist }))));
  const byArtist = shuffle(lists.filter((l) => l.length));
  const first = byArtist.map((l) => shuffle(l)[0]);
  const rest = shuffle(byArtist.flatMap((l) => l).filter((al) => !first.includes(al)));
  return shuffle([...first, ...rest].slice(0, 8));
}

function AlbumCard({ album, side, state, onPick, clip, isPlaying, progress, onToggle }) {
  const { t } = useI18n();
  return (
    <motion.div initial={{ opacity: 0, x: side === 'left' ? -80 : 80 }}
      animate={{ opacity: state === 'lost' ? 0.25 : 1, x: 0, scale: state === 'won' ? 1.04 : state === 'lost' ? 0.94 : 1 }}
      transition={{ type: 'spring', stiffness: 220, damping: 22 }} whileHover={state === 'idle' ? { y: -6 } : {}}
      className={`card card-hover group relative overflow-hidden ${isPlaying ? '!border-blood' : ''} ${state === 'won' ? '!border-gold' : ''}`}>
      <div className="relative aspect-square overflow-hidden bg-coal">
        <img src={album.coverBig || album.cover} alt={album.title} className="size-full object-cover transition duration-700 group-hover:scale-105" />
        {state === 'won' && <span className="absolute end-3 top-3 grid size-12 place-items-center rounded-full bg-gold text-ink shadow-xl"><Crown size={24} /></span>}
      </div>
      <button onClick={onPick} disabled={state !== 'idle'} className="absolute inset-0 cursor-pointer" aria-label={t('battle.pick', { name: album.title })} />
      <div className="relative p-3 sm:p-4">
        <p className="display truncate text-2xl leading-none sm:text-3xl">{album.title}</p>
        <p className="mt-1 truncate text-sm font-bold text-mute">{album.artist.name}{album.year ? ` · ${album.year}` : ''}</p>
        {clip !== null && (
          <button onClick={(e) => { e.stopPropagation(); onToggle(); }} disabled={!clip} aria-pressed={isPlaying}
            className="relative z-10 mt-3 inline-flex max-w-full items-center gap-2 rounded-full bg-white/[.07] py-1 pe-3 ps-1 text-start text-sm font-bold hover:bg-white/15 disabled:opacity-50">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blood text-ink">{isPlaying ? <Pause size={14} fill="currentColor" /> : clip === undefined ? <Spinner className="size-3.5" /> : <Play size={14} fill="currentColor" className="ms-0.5" />}</span>
            <span className="truncate">{isPlaying ? `${Math.ceil(CLIP_SECONDS * (1 - progress))}s · ${clip.title}` : clip ? clip.title : t('battle.loadingClip')}</span>
          </button>
        )}
      </div>
    </motion.div>
  );
}

/** Album Battle, and EP / Mixtape Battle (same engine, EPs only). */
export default function AlbumBattle({ kind = 'album' }) {
  const { t, tx } = useI18n();
  const game = games.find((g) => g.slug === (kind === 'ep' ? 'ep-battle' : 'album-battle'));
  useDocumentMeta(tx(game.title), tx(game.description));
  const { record, reset } = useRecordResult();
  const { play, stop, playing, progress } = usePreviewPlayer();
  const [rounds, setRounds] = useState(null);
  const [error, setError] = useState(false);
  const [winners, setWinners] = useState([]);
  const [duel, setDuel] = useState(0);
  const [picked, setPicked] = useState(null);
  const [goat, setGoat] = useState(null);
  const [saved, setSaved] = useState(null);
  const [clips, setClips] = useState({}); // albumId -> track | null
  const [goats, setGoats] = useState(() => readGoats(kind));

  const load = useCallback(async () => {
    setError(false); setRounds(null);
    const field = await drawField(kind);
    if (field.length < 8) { setError(true); return; }
    setRounds([field]);
  }, [kind]);
  useEffect(() => { load(); }, [load]);

  const current = rounds?.[rounds.length - 1];
  const pair = current ? [current[duel * 2], current[duel * 2 + 1]] : [];
  const roundKey = ROUND_KEYS[(rounds?.length ?? 1) - 1];

  useEffect(() => {
    pair.forEach((al) => {
      if (!al || al.id in clips) return;
      albumBestTrack(al.id).then((tr) => setClips((m) => ({ ...m, [al.id]: tr })));
    });
  }, [pair[0]?.id, pair[1]?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stop, [duel, rounds?.length, stop]);

  const pick = (i) => {
    if (picked !== null) return;
    stop(); setPicked(i);
    const win = pair[i];
    setTimeout(async () => {
      const w = [...winners, win];
      setPicked(null);
      if (duel + 1 < current.length / 2) { setWinners(w); setDuel(duel + 1); return; }
      if (w.length === 1) {
        setGoat(win);
        const next = [{ title: win.title, artist: win.artist.name, cover: win.cover, link: win.link, at: Date.now() }, ...readGoats(kind)].slice(0, 6);
        localStorage.setItem(goatsKey(kind), JSON.stringify(next)); setGoats(next);
        setSaved(await record({ gameSlug: kind === 'ep' ? 'ep-battle' : 'album-battle', score: 0, correct: 0, total: 0, xp: 25, detail: t('history.goat', { title: win.title, artist: win.artist.name }) }));
        const tr = clips[win.id];
        if (tr) play(win.id, tr.preview);
        return;
      }
      setRounds([...rounds, w]); setWinners([]); setDuel(0);
    }, 900);
  };
  const restart = () => { stop(); reset(); setSaved(null); setGoat(null); setWinners([]); setDuel(0); load(); };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <GameHeader title={tx(game.title)} sub={tx(game.description)} accent={game.accent}
        right={rounds && !goat && (
          <div className="flex items-center gap-2">{ROUND_KEYS.map((k, i) => <span key={k} className={`rounded-full border px-3 py-1.5 text-xs font-extrabold uppercase ${i === rounds.length - 1 ? 'border-blood bg-blood text-ink' : i < rounds.length - 1 ? 'border-white/20 text-white/60' : 'border-line text-mute'}`}>{t(k)}</span>)}</div>
        )} />

      {error && <div className="card mx-auto max-w-xl p-8 text-center"><p className="font-semibold">{t('music.offline')}</p><button className="btn btn-primary mt-5" onClick={load}>{t('common.retry')}</button></div>}
      {!error && !rounds && <div className="grid place-items-center py-24 text-mute"><Spinner className="size-8" /><p className="mt-3 text-sm">{t('music.loading')}</p></div>}

      {rounds && !goat && (
        <>
          <p className="mb-5 text-center text-sm font-extrabold uppercase tracking-widest text-mute">{t(roundKey)} · {t('battle.duel', { i: duel + 1, n: current.length / 2 })}</p>
          <AnimatePresence mode="wait">
            <motion.div key={`${rounds.length}-${duel}`} exit={{ opacity: 0, scale: .97 }} className="relative mx-auto grid max-w-3xl grid-cols-2 gap-3 sm:gap-6">
              {pair.map((al, i) => (
                <AlbumCard key={al.id} album={al} side={i ? 'right' : 'left'} state={picked === null ? 'idle' : picked === i ? 'won' : 'lost'} onPick={() => pick(i)}
                  clip={clips[al.id]} isPlaying={playing === al.id} progress={playing === al.id ? progress : 0}
                  onToggle={() => (playing === al.id ? stop() : clips[al.id] && play(al.id, clips[al.id].preview))} />
              ))}
              <span className="display pointer-events-none absolute left-1/2 top-[38%] grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-ink bg-gold text-3xl text-ink shadow-2xl sm:size-20 sm:text-4xl">VS</span>
            </motion.div>
          </AnimatePresence>
          <div className="mt-6 flex flex-col items-center gap-2">
            <button className="btn btn-ghost btn-sm" disabled={!clips[pair[0]?.id] || !clips[pair[1]?.id]}
              onClick={() => (playing ? stop() : play(pair[0].id, clips[pair[0].id].preview, () => play(pair[1].id, clips[pair[1].id].preview)))}>
              {playing ? <Pause size={14} /> : <Headphones size={14} />}{playing ? t('battle.stopClip') : t('battle.listenBoth', { n: CLIP_SECONDS })}
            </button>
            <p className="text-center text-sm text-mute">{t('albumBattle.hint')}</p>
            <p className="text-center text-[11px] text-mute">{t('music.credit')} <a href="https://www.deezer.com" target="_blank" rel="noopener noreferrer" className="font-bold underline">Deezer</a></p>
          </div>
        </>
      )}

      {goat && (
        <ResultCard kicker={t('albumBattle.goat')} headline={goat.title} celebrate result={saved} onAgain={restart}
          shareText={t('albumBattle.share', { title: goat.title, artist: goat.artist.name })}>
          <div className="relative mx-auto mt-6 aspect-square w-56 overflow-hidden rounded-2xl border-4 border-gold shadow-[0_0_80px_-10px_rgba(255,204,0,.7)] sm:w-72">
            <img src={goat.coverBig || goat.cover} alt={goat.title} className="size-full object-cover" />
          </div>
          <p className="mt-4 font-bold">{goat.artist.name}{goat.year ? ` · ${goat.year}` : ''} · <a href={goat.link} target="_blank" rel="noopener noreferrer" className="text-blood underline">Deezer</a></p>
        </ResultCard>
      )}

      {goats.length > 0 && (
        <section className="mx-auto mt-12 max-w-3xl">
          <h2 className="display flex items-center gap-2 text-3xl"><Trophy className="text-gold" />{t('albumBattle.yourGoats')}</h2>
          <ol className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {goats.map((g) => (
              <li key={g.at}>
                {/* Opens the album on Deezer (older saved GOATs without a link fall back to a Deezer search) */}
                <a href={g.link || `https://www.deezer.com/search/${encodeURIComponent(`${g.title} ${g.artist}`)}`} target="_blank" rel="noopener noreferrer"
                  className="card-hover group block overflow-hidden rounded-xl border border-line bg-panel" title={`${g.title} · ${g.artist} · Deezer`}>
                  <img src={g.cover} alt="" className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" />
                  <p className="truncate px-2 pt-1.5 text-xs font-bold">{g.title}</p>
                  <p className="truncate px-2 pb-2 text-[10px] text-mute">{g.artist}</p>
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
