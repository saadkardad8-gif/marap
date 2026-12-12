import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Disc3, ExternalLink, Headphones, MapPin, Pause, Play, Swords } from 'lucide-react';
import { useApi, useDocumentMeta } from '../lib/hooks.js';
import { useI18n } from '../lib/i18n.jsx';
import { ArtistArt, ErrorState, PageLoader, Skeleton } from '../components/ui.jsx';
import { artistAlbums, artistTracks, CLIP_SECONDS, usePreviewPlayer } from '../lib/preview.js';

/**
 * The artist's real music from Deezer: top tracks with 15 s extracts, then the discography as covers.
 * Falls back to the catalog's release list when the artist isn't on Deezer or Deezer can't be reached.
 */
function DeezerMusic({ artist }) {
  const { t } = useI18n();
  const [tracks, setTracks] = useState(artist.deezerId ? undefined : []);
  const [albums, setAlbums] = useState(artist.deezerId ? undefined : []);
  const { play, stop, playing, progress } = usePreviewPlayer();
  useEffect(() => {
    if (!artist.deezerId) return undefined;
    let alive = true;
    artistTracks(artist.deezerId).then((x) => alive && setTracks(x.slice(0, 8)));
    artistAlbums(artist.deezerId).then((x) => alive && setAlbums(x));
    return () => { alive = false; stop(); };
  }, [artist.deezerId, stop]);

  const fallback = artist.tracks;
  return (
    <>
      <h2 className="display mt-12 text-4xl">{t('artists.tracks')}</h2>
      {tracks === undefined && <div className="mt-4 space-y-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>}
      {tracks?.length > 0 && (
        <ol className="mt-4 space-y-2">
          {tracks.map((tr, i) => {
            const on = playing === tr.id;
            return (
              <li key={tr.id} className={`card flex items-center gap-3 p-2.5 pe-4 transition ${on ? '!border-blood' : ''}`}>
                <button onClick={() => (on ? stop() : play(tr.id, tr.preview))} aria-pressed={on} aria-label={on ? t('battle.stopClip') : t('battle.playClip', { title: tr.title })}
                  className="group relative size-14 shrink-0 overflow-hidden rounded-lg">
                  <img src={tr.cover} alt="" className="size-full object-cover" />
                  <span className={`absolute inset-0 grid place-items-center bg-black/50 transition ${on ? '' : 'opacity-0 group-hover:opacity-100'}`}>{on ? <Pause size={20} fill="#fff" /> : <Play size={20} fill="#fff" />}</span>
                  {on && <span className="absolute inset-x-0 bottom-0 h-1 bg-blood" style={{ width: `${progress * 100}%` }} />}
                </button>
                <span className="display w-7 text-center text-2xl text-mute">{String(i + 1).padStart(2, '0')}</span>
                <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{tr.title}</p>{tr.album && tr.album !== tr.title && <p className="truncate text-sm text-mute">{tr.album}</p>}</div>
                {on && <span className="text-xs font-extrabold tabular-nums text-blood">{Math.ceil(CLIP_SECONDS * (1 - progress))}s</span>}
                <a href={tr.link} target="_blank" rel="noopener noreferrer" className="rounded-full p-2 text-mute hover:bg-white/10 hover:text-white" aria-label={`${tr.title} · Deezer`}><ExternalLink size={16} /></a>
              </li>
            );
          })}
        </ol>
      )}
      {tracks?.length === 0 && (fallback.length === 0 ? <p className="mt-4 text-mute">{t('artists.noTracks')}</p> : (
        <ol className="mt-4 space-y-2">
          {fallback.map((tr, i) => (
            <li key={tr._id ?? tr.title} className="card flex items-center gap-4 p-4">
              <span className="display w-8 text-3xl text-mute">{String(i + 1).padStart(2, '0')}</span>
              <Disc3 className="text-blood" />
              <div className="flex-1"><p className="font-extrabold">{tr.title}</p>{tr.album && tr.album !== tr.title && <p className="text-sm text-mute">{tr.album}</p>}</div>
              {tr.year && <span className="chip">{tr.year}</span>}
            </li>
          ))}
        </ol>
      ))}

      {albums?.length > 0 && (
        <>
          <h2 className="display mt-12 text-4xl">{t('artists.discography')}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {albums.map((al) => (
              <a key={al.id} href={al.link} target="_blank" rel="noopener noreferrer" className="card card-hover group overflow-hidden" title={`${al.title} · Deezer`}>
                <div className="aspect-square overflow-hidden"><img src={al.coverBig || al.cover} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" /></div>
                <div className="p-3"><p className="truncate font-extrabold">{al.title}</p><p className="text-xs text-mute">{al.type === 'ep' ? 'EP' : t('music.album')}{al.year ? ` · ${al.year}` : ''}</p></div>
              </a>
            ))}
          </div>
        </>
      )}
      {artist.deezerId && (tracks?.length > 0 || albums?.length > 0) && (
        <p className="mt-4 text-[11px] text-mute">{t('music.credit')} <a href={`https://www.deezer.com/artist/${artist.deezerId}`} target="_blank" rel="noopener noreferrer" className="font-bold underline">Deezer</a></p>
      )}
    </>
  );
}

/**
 * Spotify's official artist player (allowed by Spotify for embedding). It only loads after a click,
 * because the embed sets Spotify cookies: nothing is sent to Spotify until the visitor asks for it.
 */
function SpotifyPlayer({ id, name }) {
  const { t } = useI18n();
  const [on, setOn] = useState(false);
  if (!id) return null;
  return (
    <section className="mt-12">
      <h2 className="display text-4xl">{t('artists.onSpotify')}</h2>
      {on ? (
        <iframe title={`${name} · Spotify`} src={`https://open.spotify.com/embed/artist/${id}?theme=0`} className="mt-4 h-[352px] w-full rounded-2xl border-0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" />
      ) : (
        <button onClick={() => setOn(true)} className="card card-hover mt-4 flex w-full items-center gap-4 p-5 text-start">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#1DB954] text-black"><Play size={22} fill="currentColor" className="ms-0.5" /></span>
          <span className="min-w-0 flex-1"><span className="block font-extrabold">{t('artists.loadSpotify', { name })}</span><span className="block text-xs text-mute">{t('artists.spotifyNote')}</span></span>
        </button>
      )}
      <a href={`https://open.spotify.com/artist/${id}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-mute hover:text-white"><ExternalLink size={14} />{t('artists.openSpotify')}</a>
    </section>
  );
}

export default function ArtistDetail() {
  const { slug } = useParams();
  const { t, tx } = useI18n();
  const { data, loading, error, reload } = useApi(`/artists/${slug}`);
  const a = data?.artist;
  useDocumentMeta(a?.name, a ? tx(a.bio).slice(0, 155) : undefined);
  if (loading) return <PageLoader />;
  if (error) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorState error={error} onRetry={reload} /></div>;
  const [c1] = a.palette;

  return (
    <article>
      <section className="relative overflow-hidden border-b border-white/5" style={{ background: `radial-gradient(80% 100% at 80% 0%, ${c1}55, transparent 70%)` }}>
        <div className="mx-auto grid max-w-7xl items-end gap-8 px-4 py-12 sm:px-6 md:grid-cols-[320px_1fr]">
          <motion.div initial={{ opacity: 0, scale: .9, rotate: -3 }} animate={{ opacity: 1, scale: 1, rotate: -2 }} className="card aspect-square overflow-hidden !rounded-[2rem] shadow-[0_40px_80px_-30px_rgba(255,204,0,.6)]">
            <ArtistArt artist={a} big color fade={false} />
          </motion.div>
          <div>
            <Link to="/artists" className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-mute hover:text-white"><ArrowLeft size={16} className="rtl:rotate-180" />{t('artists.title')}</Link>
            <h1 className="display chrome text-7xl sm:text-9xl" dir="ltr">{a.name}</h1>
            <div className="mt-4 flex flex-wrap gap-2">
              {a.city && <span className="chip !text-sm"><MapPin size={14} />{a.city}</span>}
              {a.generation && <span className="chip !text-sm !text-gold">{t(`era.${a.generation}`)}</span>}
              {a.styles.map((s) => <span key={s} className="chip !text-sm">{s}</span>)}
            </div>
            {a.imageCredit?.author && (
              <p className="mt-5 text-xs text-mute">
                {t('artists.photo')} : {a.imageCredit.author} · <a href={a.imageCredit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">{a.imageCredit.license}</a> · <a href={a.imageCredit.source} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Wikimedia Commons</a>
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <h2 className="display text-4xl">{t('artists.bio')}</h2>
          <p className="mt-4 text-lg leading-relaxed text-white/85">{tx(a.bio)}</p>
          <DeezerMusic artist={a} />
          <SpotifyPlayer id={a.spotifyId} name={a.name} />
        </div>
        <aside className="space-y-6">
          <div className="card p-6">
            <p className="display text-3xl">{t('artists.playAbout')}</p>
            <div className="mt-4 grid gap-2">
              <Link to="/play/shkoun-hada" className="btn btn-primary w-full"><Play size={15} />{t('type.guess-rapper')}</Link>
              <Link to="/play/tlata-dyal-clues" className="btn btn-ghost w-full"><Play size={15} />{t('type.clues')}</Link>
              {a.deezerId && <Link to="/music/blind" className="btn btn-ghost w-full"><Headphones size={15} />Blind test</Link>}
              <Link to="/battle" className="btn btn-ghost w-full"><Swords size={15} />Rapper Battle</Link>
            </div>
          </div>
          {data.related.length > 0 && (
            <div>
              <h3 className="display text-3xl">{t('artists.related')}</h3>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {data.related.map((r) => (
                  <Link key={r._id} to={`/artists/${r.slug}`} className="card card-hover overflow-hidden">
                    <div className="h-28"><ArtistArt artist={r} /></div>
                    <p className="truncate p-3 font-extrabold">{r.name}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </article>
  );
}
