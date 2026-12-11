import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Loader2, RotateCcw, X, Mic, ScanFace, Disc3, PenLine, Search, Brain, Swords, Target, Flame, Zap, Footprints, BookOpen, Star, Crown, CalendarCheck, CalendarHeart, Trophy, Ghost, Music, Headphones, Radio, Sparkles, Gamepad2, CheckCircle2 } from 'lucide-react';

// Icons available to games and achievements (also offered in the admin game editor).
export const ICONS = { Mic, ScanFace, Disc3, PenLine, Search, Brain, Swords, Target, Flame, Zap, Footprints, BookOpen, Star, Crown, CalendarCheck, CalendarHeart, Trophy, Ghost, Music, Headphones, Radio, Sparkles, Gamepad2, CheckCircle2 };
import { useI18n } from '../lib/i18n.jsx';

export const Icon = ({ name, ...p }) => { const C = ICONS[name] || Mic; return <C {...p} />; };

export const Spinner = ({ className = '' }) => <Loader2 className={`animate-spin ${className}`} />;

export function PageLoader() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-mute">
      <Spinner className="size-8 text-neon" /><span className="text-sm font-semibold">{t('common.loading')}</span>
    </div>
  );
}

export const Skeleton = ({ className = '' }) => <div className={`animate-pulse rounded-2xl bg-white/[.05] ${className}`} />;

export function ErrorState({ error, onRetry, className = '' }) {
  const { t } = useI18n();
  return (
    <div className={`card flex flex-col items-center gap-3 p-8 text-center ${className}`} role="alert">
      <AlertTriangle className="size-8 text-neon" />
      <p className="font-bold">{t('common.error')}</p>
      <p className="max-w-sm text-sm text-mute">{error?.message}</p>
      {onRetry && <button className="btn btn-ghost btn-sm" onClick={onRetry}><RotateCcw size={14} />{t('common.retry')}</button>}
    </div>
  );
}

export function EmptyState({ icon = 'Ghost', title, children, className = '' }) {
  const { t } = useI18n();
  return (
    <div className={`card zellige flex flex-col items-center gap-3 p-10 text-center ${className}`}>
      <Icon name={icon} className="size-9 text-mute" />
      <p className="font-bold">{title || t('common.empty')}</p>
      {children}
    </div>
  );
}

/** Numbered section header in the poster style: "01  PICTURE GAMES   [5 GAMES]" */
export function SectionHeader({ index, title, sub, right }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-end gap-3">
        {index && <span className="mb-1.5 font-display text-sm italic text-blood">{index}</span>}
        <div>
          <h2 className="display text-4xl sm:text-5xl">{title}</h2>
          {sub && <p className="mt-1 text-sm text-mute">{sub}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

export function Marquee({ items, reverse = false, className = '' }) {
  const row = [...items, ...items, ...items, ...items];
  return (
    <div className={`overflow-hidden whitespace-nowrap ${className}`} aria-hidden="true" dir="ltr">
      <div className={`inline-flex ${reverse ? 'animate-marquee-rev' : 'animate-marquee'}`}>
        {[0, 1].map((k) => (
          <span key={k} className="inline-flex items-center">
            {row.map((it, i) => (
              <span key={i} className="display mx-5 inline-flex items-center gap-10 text-2xl sm:text-3xl">{it}<span className="text-gold">★</span></span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

const initials = (name = '?') => name.replace(/[^A-Za-z0-9À-ÿ ]/g, ' ').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || name.slice(0, 2).toUpperCase();

export function Avatar({ user, size = 40, className = '' }) {
  const hue = user?.avatarHue ?? 0;
  if (user?.photo) {
    return <img src={user.photo} alt={user.username || ''} width={size} height={size} referrerPolicy="no-referrer" loading="lazy"
      className={`shrink-0 rounded-full object-cover ring-2 ring-black/40 ${className}`} style={{ width: size, height: size }} />;
  }
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full font-display italic text-white ring-2 ring-black/40 ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.4, background: `linear-gradient(135deg, hsl(${hue} 80% 55%), hsl(${(hue + 40) % 360} 85% 28%))` }}>
      {initials(user?.username)}
    </span>
  );
}

/** Resolves a public asset path ('artists/x.webp') against the site base (/ or /marap/). Full URLs pass through. */
export const assetUrl = (src) => {
  if (!src || /^(https?:)?\/\//.test(src) || src.startsWith('data:')) return src;
  return `${import.meta.env.BASE_URL}${src.replace(/^\//, '')}`;
};

/** Moody photo treatment shared by hero, game cards and artist cards: B&W, red tint, dark fade. */
// Built-in artist photos ship pre-processed (see public/artists): colour and black & white with the red wash,
// each at 480 and 960 px. Using the files instead of CSS filters keeps scrolling smooth.
const BAKED = /^\/?artists\/([a-z0-9-]+)\.webp$/;

export function Photo({ src, alt = '', position = '50% 30%', className = '', tint = null, fade = true, color = false, eager = false, sizes = '(min-width: 1024px) 33vw, 50vw' }) {
  const [loaded, setLoaded] = useState(false);
  const baked = src?.match(BAKED);
  const variant = color || !tint ? '' : '-bw';
  const imgProps = baked
    ? { src: assetUrl(`artists/${baked[1]}${variant}-480.webp`), srcSet: `${assetUrl(`artists/${baked[1]}${variant}-480.webp`)} 480w, ${assetUrl(`artists/${baked[1]}${variant}-960.webp`)} 960w`, sizes }
    : { src: assetUrl(src) };
  return (
    <div className={`relative size-full overflow-hidden bg-coal ${className}`}>
      <img {...imgProps} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" onLoad={() => setLoaded(true)}
        style={{ objectPosition: position }}
        className={`photo-img size-full object-cover transition-[opacity,transform] duration-700 ease-out ${loaded ? 'opacity-100' : 'opacity-0'} ${!baked && !color ? 'photo-bw' : ''}`} />
      {!baked && tint && <div className={`photo-tint-${tint} pointer-events-none absolute inset-0 mix-blend-multiply`} />}
      {baked && tint === 'gold' && <div className="pointer-events-none absolute inset-0 bg-gold/25 mix-blend-color" />}
      {fade && <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-transparent" />}
    </div>
  );
}

/** Artist visual: photo when there is one, otherwise a poster-style monogram. */
export function ArtistArt({ artist, className = '', big = false, fade = true, color = false }) {
  const [a] = artist?.palette || ['#e11d2e', '#111'];
  if (artist?.imageUrl) return <Photo src={artist.imageUrl} alt={artist.name} position={artist.imagePosition} className={className} fade={fade} eager={big} color={color} />;
  // No photo: a dark poster in the same red/black language as the photos, with the artist's colour as a glow.
  return (
    <div className={`relative flex size-full items-center justify-center overflow-hidden bg-[#0d0a0c] ${className}`}>
      <div className="absolute inset-0" style={{ background: `radial-gradient(90% 70% at 70% 15%, ${a}55, transparent 65%), radial-gradient(80% 60% at 10% 100%, rgba(255,204,0,.35), transparent 70%)` }} />
      <div className="zellige absolute inset-0 opacity-80" />
      <svg viewBox="0 0 100 100" className="absolute -bottom-[12%] -end-[12%] w-[85%] opacity-25" aria-hidden="true"><path d="M50 8 74.7 84 10 37h80L25.3 84z" fill="none" stroke="#e11d2e" strokeWidth="2.5" /></svg>
      <span className={`display chrome relative ${big ? 'text-9xl' : 'text-7xl'}`} aria-hidden="true">{initials(artist?.name)}</span>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[65] flex items-start justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div role="dialog" aria-modal="true" aria-label={title} className={`card my-8 w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} p-6`} initial={{ y: 30, scale: .97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }}>
            <div className="mb-5 flex items-center justify-between gap-4">
              <h3 className="display text-3xl">{title}</h3>
              <button className="rounded-full p-2 hover:bg-white/10" onClick={onClose} aria-label={t('common.close')}><X size={18} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Field({ label, error, hint, children }) {
  const { srv } = useI18n();
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs font-semibold text-red-400">{srv(error)}</span> : hint ? <span className="mt-1 block text-xs text-mute">{hint}</span> : null}
    </label>
  );
}

export function Progress({ value, className = '', color = 'bg-neon' }) {
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-white/10 ${className}`}>
      <motion.div className={`h-full rounded-full ${color}`} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} transition={{ duration: .8, ease: 'easeOut' }} />
    </div>
  );
}

export const Reveal = ({ children, delay = 0, className = '' }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: .55, delay, ease: [.2, .8, .2, 1] }}>
    {children}
  </motion.div>
);
