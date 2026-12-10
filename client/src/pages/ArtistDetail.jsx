import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Disc3, MapPin, Play } from 'lucide-react';
import { useApi, useDocumentMeta } from '../lib/hooks.js';
import { useI18n } from '../lib/i18n.jsx';
import { ArtistArt, ErrorState, PageLoader } from '../components/ui.jsx';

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
              <span className="chip !text-sm !text-gold">{t(`era.${a.generation}`)}</span>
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
          <h2 className="display mt-12 text-4xl">{t('artists.tracks')}</h2>
          {a.tracks.length === 0 ? <p className="mt-4 text-mute">{t('artists.noTracks')}</p> : (
            <ol className="mt-4 space-y-2">
              {a.tracks.map((tr, i) => (
                <li key={tr._id} className="card flex items-center gap-4 p-4">
                  <span className="display w-8 text-3xl text-mute">{String(i + 1).padStart(2, '0')}</span>
                  <Disc3 className="text-neon" />
                  <div className="flex-1"><p className="font-extrabold">{tr.title}</p>{tr.album && tr.album !== tr.title && <p className="text-sm text-mute">{tr.album}</p>}</div>
                  {tr.year && <span className="chip">{tr.year}</span>}
                </li>
              ))}
            </ol>
          )}
        </div>
        <aside className="space-y-6">
          <div className="card p-6">
            <p className="display text-3xl">{t('artists.playAbout')}</p>
            <div className="mt-4 grid gap-2">
              <Link to="/play/shkoun-hada" className="btn btn-primary w-full"><Play size={15} />{t('type.guess-rapper')}</Link>
              <Link to="/play/tlata-dyal-clues" className="btn btn-ghost w-full"><Play size={15} />{t('type.clues')}</Link>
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
