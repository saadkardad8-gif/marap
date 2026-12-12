// Tier List: rank the artists from S to D. Tap an artist then a row (touch), or drag and drop (mouse).
// The list is kept on the device and can be exported as a PNG to share.
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, RotateCcw, Share2 } from 'lucide-react';
import { useI18n } from '../../lib/i18n.jsx';
import { useDocumentMeta } from '../../lib/hooks.js';
import { artists, games } from '../../lib/content.js';
import { ArtistArt, assetUrl } from '../../components/ui.jsx';
import { GameHeader, useRecordResult, useShare } from '../../components/GameKit.jsx';
import { useToast } from '../../lib/toast.jsx';

const TIERS = [
  { key: 'S', color: '#e11d2e' }, { key: 'A', color: '#f97316' }, { key: 'B', color: '#f5b301' },
  { key: 'C', color: '#22c55e' }, { key: 'D', color: '#38bdf8' },
];
const KEY = 'marap_tierlist';
const empty = () => ({ S: [], A: [], B: [], C: [], D: [] });
const load = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (!s) return empty();
    const known = new Set(artists.map((a) => a.slug));
    return Object.fromEntries(TIERS.map(({ key }) => [key, (s[key] || []).filter((x) => known.has(x))]));
  } catch { return empty(); }
};

/** Draws the list on a canvas (photos in the same black-and-white treatment) and returns a PNG blob. */
async function renderPng(tiers, title) {
  await document.fonts?.ready;
  const W = 1080, PAD = 48, LABEL = 130, TILE = 150, GAP = 12, HEAD = 170;
  const rowH = TILE + GAP * 2;
  const H = HEAD + TIERS.length * (rowH + 10) + 90;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(W * 0.7, 0, 50, W * 0.7, 0, W);
  g.addColorStop(0, '#5a0710'); g.addColorStop(1, '#07070a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.font = 'italic 84px Anton, Impact, sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillText(title.toUpperCase(), PAD, 95);
  ctx.fillStyle = '#f5b301'; ctx.font = '800 26px Manrope, sans-serif'; ctx.fillText('BLADI BARS · MOROCCAN RAP GAMES', PAD, 150);

  const imgs = {};
  await Promise.all(artists.filter((a) => a.imageUrl).map((a) => new Promise((res) => {
    const im = new Image(); im.onload = () => { imgs[a.slug] = im; res(); }; im.onerror = res; im.src = assetUrl(a.imageUrl.replace(/\.webp$/, '-bw-480.webp')); // pre-processed black & white
  })));

  TIERS.forEach(({ key, color }, r) => {
    const y = HEAD + r * (rowH + 10);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(PAD, y, W - PAD * 2, rowH);
    ctx.fillStyle = color; ctx.fillRect(PAD, y, LABEL, rowH);
    ctx.fillStyle = '#07070a'; ctx.font = 'italic 96px Anton, Impact, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(key, PAD + LABEL / 2, y + rowH / 2 + 4); ctx.textAlign = 'start';
    tiers[key].forEach((slug, i) => {
      const a = artists.find((x) => x.slug === slug);
      const x = PAD + LABEL + GAP + i * (TILE + GAP);
      if (x + TILE > W - PAD) return;
      const ty = y + GAP;
      ctx.save(); ctx.beginPath(); ctx.rect(x, ty, TILE, TILE); ctx.clip();
      const im = imgs[slug];
      if (im) {
        const s = Math.max(TILE / im.width, TILE / im.height);

        ctx.drawImage(im, x + (TILE - im.width * s) / 2, ty + (TILE - im.height * s) / 3, im.width * s, im.height * s);

      } else { ctx.fillStyle = '#1a1216'; ctx.fillRect(x, ty, TILE, TILE); }
      const fade = ctx.createLinearGradient(0, ty + TILE * 0.45, 0, ty + TILE);
      fade.addColorStop(0, 'rgba(7,7,10,0)'); fade.addColorStop(1, 'rgba(7,7,10,0.95)');
      ctx.fillStyle = fade; ctx.fillRect(x, ty, TILE, TILE);
      ctx.fillStyle = '#fff'; ctx.font = 'italic 26px Anton, Impact, sans-serif';
      ctx.fillText(a.name.toUpperCase(), x + 10, ty + TILE - 22, TILE - 20);
      ctx.restore();
    });
  });
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.font = '600 22px Manrope, sans-serif';
  ctx.fillText(`${location.host}${import.meta.env.BASE_URL}tier-list`, PAD, H - 45);
  return new Promise((res) => c.toBlob(res, 'image/png'));
}

function Tile({ artist, selected, onSelect, onDragStart }) {
  return (
    <motion.button layout layoutId={artist.slug} draggable onDragStart={onDragStart} onClick={onSelect}
      className={`group relative size-20 shrink-0 overflow-hidden rounded-xl border-2 sm:size-24 ${selected ? 'border-gold shadow-[0_0_24px_-4px_rgba(245,179,1,.9)]' : 'border-transparent hover:border-white/40'}`}
      aria-pressed={selected} aria-label={artist.name}>
      <ArtistArt artist={artist} />
      <span className="display absolute inset-x-1 bottom-1 truncate text-start text-sm leading-none">{artist.name}</span>
    </motion.button>
  );
}

export default function TierList() {
  const { t, tx } = useI18n();
  const game = games.find((g) => g.slug === 'tier-list');
  useDocumentMeta(tx(game.title), tx(game.description));
  const toast = useToast();
  const share = useShare();
  const { record } = useRecordResult();
  const [tiers, setTiers] = useState(load);
  const [selected, setSelected] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(tiers)); }, [tiers]);
  const placed = useMemo(() => new Set(Object.values(tiers).flat()), [tiers]);
  const pool = artists.filter((a) => !placed.has(a.slug));
  const complete = pool.length === 0;
  // XP only when the list gets completed here, not when an already-finished list is reopened.
  const wasComplete = useRef(complete);
  useEffect(() => {
    if (complete && !wasComplete.current) record({ gameSlug: 'tier-list', score: 0, correct: 0, total: 0, xp: 40, detail: t('history.tierTop', { names: tiers.S.map((s) => artists.find((a) => a.slug === s)?.name).filter(Boolean).join(', ') || '—' }) });
    wasComplete.current = complete;
  }, [complete, record]);

  const move = (slug, to) => {
    setTiers((cur) => {
      const next = Object.fromEntries(Object.entries(cur).map(([k, v]) => [k, v.filter((x) => x !== slug)]));
      if (to !== 'pool') next[to] = [...next[to], slug];
      return next;
    });
    setSelected(null);
  };
  const dropProps = (to) => ({
    onDragOver: (e) => { e.preventDefault(); setDragOver(to); },
    onDragLeave: () => setDragOver((d) => (d === to ? null : d)),
    onDrop: (e) => { e.preventDefault(); setDragOver(null); const slug = e.dataTransfer.getData('text/plain'); if (slug) move(slug, to); },
    onClick: () => selected && move(selected, to),
    // Rows are drop targets: keyboard and screen-reader users place the selected artist with Enter/Space.
    role: 'button',
    tabIndex: 0,
    'aria-label': to === 'pool' ? t('tier.backToPool') : t('tier.placeIn', { tier: to }),
    'aria-disabled': !selected,
    onKeyDown: (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); if (selected) move(selected, to); } },
  });
  const tile = (a) => (
    <Tile key={a.slug} artist={a} selected={selected === a.slug}
      onSelect={(e) => { e.stopPropagation(); setSelected((s) => (s === a.slug ? null : a.slug)); }}
      onDragStart={(e) => e.dataTransfer.setData('text/plain', a.slug)} />
  );
  const byKey = (k) => tiers[k].map((s) => artists.find((a) => a.slug === s)).filter(Boolean);

  const exportPng = async (mode) => {
    setBusy(true);
    try {
      const blob = await renderPng(tiers, t('tier.imageTitle'));
      const file = new File([blob], 'marap-tier-list.png', { type: 'image/png' });
      if (mode === 'share' && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Bladi Bars' }); return; }
      if (mode === 'share') { await share(TIERS.map(({ key }) => `${key}: ${byKey(key).map((a) => a.name).join(', ') || '—'}`).join('\n')); return; }
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement('a'), { href: url, download: 'marap-tier-list.png' });
      link.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast(t('tier.saved'));
    } catch { /* share sheet dismissed */ } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <GameHeader title={tx(game.title)} sub={tx(game.description)} accent={game.accent}
        right={(
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-ghost btn-sm" onClick={() => { setTiers(empty()); setSelected(null); }} disabled={placed.size === 0}><RotateCcw size={14} />{t('tier.reset')}</button>
            <button className="btn btn-ghost btn-sm" onClick={() => exportPng('download')} disabled={busy || placed.size === 0}><Download size={14} />{t('tier.download')}</button>
            <button className="btn btn-gold btn-sm" onClick={() => exportPng('share')} disabled={busy || placed.size === 0}><Share2 size={14} />{t('result.share')}</button>
          </div>
        )} />

      <p className="mb-4 text-sm text-mute">{selected ? t('tier.nowTap') : t('tier.how')}</p>
      <div className="card overflow-hidden">
        {TIERS.map(({ key, color }) => (
          <div key={key} {...dropProps(key)}
            className={`flex min-h-24 cursor-pointer border-b border-white/5 outline-none transition last:border-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blood sm:min-h-28 ${dragOver === key || (selected && 'hover:bg-white/[.04]') ? 'bg-white/[.04]' : ''}`}>
            <div className="display grid w-16 shrink-0 place-items-center text-5xl text-ink sm:w-24 sm:text-6xl" style={{ background: color }}>{key}</div>
            <div className="flex flex-1 flex-wrap items-center gap-2 p-2">{byKey(key).map(tile)}</div>
          </div>
        ))}
      </div>

      <div {...dropProps('pool')} className={`card mt-6 p-4 ${dragOver === 'pool' ? 'border-white/30' : ''}`}>
        <p className="label">{complete ? t('tier.done') : t('tier.pool', { n: pool.length })}</p>
        <div className="flex flex-wrap gap-2">{pool.map(tile)}</div>
        {complete && <p className="mt-1 text-sm font-semibold text-mint">{t('tier.doneSub')}</p>}
      </div>
    </div>
  );
}
