import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Database, Search, X, MapPin } from 'lucide-react';
import { useApi, useDebounced, useDocumentMeta } from '../lib/hooks.js';
import { qs } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { ArtistArt, EmptyState, ErrorState, Reveal, Skeleton, Spinner } from '../components/ui.jsx';
import { publishCatalogToDb } from '../lib/artistsDb.js';
import { useAuth } from '../lib/auth.jsx';
import { useToast } from '../lib/toast.jsx';
import Tilt from '../components/Tilt.jsx';

function Select({ label, value, onChange, options }) {
  return (
    <label className="min-w-36 flex-1 sm:flex-none">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="input !rounded-full !py-2.5 font-semibold">
        <option value="">{label}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

export default function Artists() {
  const { t, tx } = useI18n();
  useDocumentMeta(t('artists.title'), t('artists.sub'));
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [style, setStyle] = useState('');
  const [generation, setGeneration] = useState('');
  const dq = useDebounced(q);
  const meta = useApi('/artists/meta').data;
  const { data, loading, error, reload } = useApi(`/artists${qs({ q: dq, city, style, generation })}`);
  const active = q || city || style || generation;
  const { isSiteAdmin } = useAuth();
  const toast = useToast();
  const [publishing, setPublishing] = useState(false);
  const publish = async () => {
    setPublishing(true);
    try { const n = await publishCatalogToDb(); toast(t('artists.published', { n })); reload(); }
    catch (e) { toast(e?.code === 'permission-denied' ? t('artists.publishDenied') : t('common.error'), 'error'); }
    finally { setPublishing(false); }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      {isSiteAdmin && (
        <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 border-blood/40 p-4">
          <p className="text-sm"><span className="font-extrabold text-blood">Admin</span> · {t('artists.dbNote')}</p>
          <button className="btn btn-primary btn-sm" onClick={publish} disabled={publishing}>{publishing ? <Spinner className="size-4" /> : <Database size={14} />}{t('artists.publish')}</button>
        </div>
      )}
      <h1 className="display text-7xl sm:text-9xl"><span className="chrome">{t('artists.title')}</span></h1>
      <p className="mt-3 text-lg text-mute">{t('artists.sub')}</p>

      <div className="sticky top-16 z-20 -mx-4 mt-8 flex flex-wrap items-center gap-2 bg-ink/85 px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-full sm:border sm:border-line sm:px-3">
        <div className="relative min-w-60 flex-1">
          <Search size={17} className="absolute start-4 top-1/2 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('artists.search')} className="input !rounded-full !py-2.5 !ps-11" aria-label={t('common.search')} />
        </div>
        <Select label={t('artists.city')} value={city} onChange={setCity} options={(meta?.cities ?? []).map((c) => [c, c])} />
        <Select label={t('artists.style')} value={style} onChange={setStyle} options={(meta?.styles ?? []).map((s) => [s, s])} />
        <Select label={t('artists.era')} value={generation} onChange={setGeneration} options={['pioneer', 'golden', 'new-wave'].map((g) => [g, t(`era.${g}`)])} />
        {active && <button className="btn btn-ghost btn-sm" onClick={() => { setQ(''); setCity(''); setStyle(''); setGeneration(''); }}><X size={14} />{t('common.all')}</button>}
      </div>

      {error && <ErrorState error={error} onRetry={reload} className="mt-8" />}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {loading && !data && [0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-96" />)}
        {data?.artists.map((a, i) => (
          <Reveal key={a._id} delay={Math.min(i, 6) * 0.05}>
            <Tilt className="h-full rounded-[1.25rem]" max={8}><Link to={`/artists/${a.slug}`} className="card card-hover group block h-full overflow-hidden">
              <div className="relative h-64 overflow-hidden">
                <div className="size-full transition duration-700 group-hover:scale-105"><ArtistArt artist={a} /></div>
                <div className="absolute inset-0 bg-gradient-to-t from-panel via-transparent" />
                {a.featured && <span className="chip absolute end-3 top-3 !bg-gold !text-black">★</span>}
              </div>
              <div className="p-5 pt-1">
                <h2 className="display text-4xl">{a.name}</h2>
                {a.city && <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-mute"><MapPin size={14} />{a.city}</p>}
                <div className="mt-3 flex flex-wrap gap-1.5">{a.generation && <span className="chip !text-gold">{t(`era.${a.generation}`)}</span>}{a.styles.map((s) => <span key={s} className="chip">{s}</span>)}</div>
                <p className="mt-3 line-clamp-3 text-sm text-mute">{tx(a.bio)}</p>
              </div>
            </Link></Tilt>
          </Reveal>
        ))}
      </div>
      {data && data.artists.length === 0 && <EmptyState icon="Search" title={t('artists.none')} className="mt-8" />}
    </div>
  );
}
