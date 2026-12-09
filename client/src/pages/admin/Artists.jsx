import { useState } from 'react';
import { Plus, Pencil, X, Star } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useApi } from '../../lib/hooks.js';
import { useToast } from '../../lib/toast.jsx';
import { ArtistArt, ErrorState, Field, Modal, Skeleton, Spinner } from '../../components/ui.jsx';
import { ConfirmDelete, I18nInput, PageTitle, Table, Toggle, emptyI18n, fieldErr } from './kit.jsx';

const blank = () => ({ name: '', slug: '', city: '', styles: [], generation: 'new-wave', bio: emptyI18n(), tracks: [], imageUrl: '', palette: ['#e11d2e', '#0f7b3e'], featured: false, clues: [] });
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function ArtistForm({ initial, onSaved, onCancel }) {
  const toast = useToast();
  const [f, setF] = useState(() => ({ ...blank(), ...initial, bio: { ...emptyI18n(), ...initial?.bio } }));
  const [styles, setStyles] = useState((initial?.styles || []).join(', '));
  const [clues, setClues] = useState((initial?.clues || []).join('\n'));
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErrs({});
    const body = {
      name: f.name, slug: f.slug || slugify(f.name), city: f.city, generation: f.generation, bio: f.bio, imageUrl: f.imageUrl, palette: f.palette, featured: f.featured,
      styles: styles.split(',').map((s) => s.trim()).filter(Boolean),
      clues: clues.split('\n').map((s) => s.trim()).filter(Boolean),
      tracks: f.tracks.filter((t) => t.title.trim()).map((t) => ({ title: t.title, album: t.album || '', year: t.year ? Number(t.year) : null })),
    };
    try {
      await api(initial?._id ? `/admin/artists/${initial._id}` : '/admin/artists', { method: initial?._id ? 'PUT' : 'POST', body });
      toast(initial?._id ? 'Artist updated' : 'Artist created'); onSaved();
    } catch (err) { setErrs(err.fields); toast(err.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name *" error={errs.name}><input className="input" value={f.name} onChange={(e) => { set('name', e.target.value); if (!initial?._id) set('slug', slugify(e.target.value)); }} required /></Field>
        <Field label="Slug (URL)" error={errs.slug}><input className="input" value={f.slug} onChange={(e) => set('slug', e.target.value)} /></Field>
        <Field label="City" error={errs.city}><input className="input" value={f.city} onChange={(e) => set('city', e.target.value)} /></Field>
        <Field label="Era"><select className="input" value={f.generation} onChange={(e) => set('generation', e.target.value)}><option value="pioneer">Pioneer</option><option value="golden">2000s–2010s</option><option value="new-wave">New wave</option></select></Field>
        <Field label="Styles (comma separated)" error={errs.styles}><input className="input" value={styles} onChange={(e) => setStyles(e.target.value)} placeholder="Trap, Boom bap" /></Field>
        <Field label="Image URL (optional)" error={errs.imageUrl} hint="Use an image you have the rights to. Empty = generated poster art."><input className="input" value={f.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} placeholder="https://…" /></Field>
      </div>
      <I18nInput label="Biography" textarea value={f.bio} onChange={(v) => set('bio', v)} error={fieldErr(errs, 'bio')} />
      <div>
        <p className="label">Notable releases</p>
        <div className="space-y-2">
          {f.tracks.map((t, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_90px_auto] gap-2">
              <input className="input text-sm" placeholder="Title" value={t.title} onChange={(e) => set('tracks', f.tracks.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
              <input className="input text-sm" placeholder="Album / project" value={t.album || ''} onChange={(e) => set('tracks', f.tracks.map((x, j) => (j === i ? { ...x, album: e.target.value } : x)))} />
              <input className="input text-sm" placeholder="Year" inputMode="numeric" value={t.year || ''} onChange={(e) => set('tracks', f.tracks.map((x, j) => (j === i ? { ...x, year: e.target.value.replace(/\D/g, '').slice(0, 4) } : x)))} />
              <button type="button" className="rounded-lg p-2 text-mute hover:text-red-300" onClick={() => set('tracks', f.tracks.filter((_, j) => j !== i))} aria-label="Remove release"><X size={16} /></button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => set('tracks', [...f.tracks, { title: '', album: '', year: '' }])}><Plus size={14} />Add release</button>
        </div>
      </div>
      <Field label="Clues for the “Three clues” game (one per line, hardest first)" error={errs.clues}><textarea className="input text-sm" rows={3} value={clues} onChange={(e) => setClues(e.target.value)} /></Field>
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-2"><span className="label !mb-0">Colors</span>{[0, 1].map((i) => <input key={i} type="color" value={f.palette[i]} onChange={(e) => set('palette', f.palette.map((c, j) => (j === i ? e.target.value : c)))} className="size-9 cursor-pointer rounded-lg border border-line bg-transparent" aria-label={`Color ${i + 1}`} />)}</div>
        <Toggle checked={f.featured} onChange={(v) => set('featured', v)} label="Featured on home" />
        <div className="ms-auto h-16 w-24 overflow-hidden rounded-xl"><ArtistArt artist={{ ...f, palette: f.palette }} /></div>
      </div>
      <div className="flex justify-end gap-2 border-t border-white/5 pt-4">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="size-4" />}Save</button>
      </div>
    </form>
  );
}

export default function ArtistsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi('/admin/artists');
  const [editing, setEditing] = useState(null);
  const remove = async (a) => { try { await api(`/admin/artists/${a._id}`, { method: 'DELETE' }); toast('Artist deleted'); reload(); } catch (e) { toast(e.message, 'error'); } };
  return (
    <>
      <PageTitle title="Artists" sub="Deleting an artist also removes its auto-generated questions." right={<button className="btn btn-primary btn-sm" onClick={() => setEditing({})}><Plus size={14} />New artist</button>} />
      {error && <ErrorState error={error} onRetry={reload} />}
      <Table head={['Artist', 'City', 'Era', 'Styles', 'Releases', '']}>
        {loading && !data && <tr><td colSpan={6} className="p-4"><Skeleton className="h-24" /></td></tr>}
        {data?.items.map((a) => (
          <tr key={a._id}>
            <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="size-10 overflow-hidden rounded-lg"><ArtistArt artist={a} /></div><span className="font-bold">{a.name}</span>{a.featured && <Star size={14} className="text-gold" fill="currentColor" />}</div></td>
            <td className="px-4 py-3 text-mute">{a.city || '—'}</td>
            <td className="px-4 py-3">{a.generation}</td>
            <td className="px-4 py-3 text-mute">{a.styles.join(', ')}</td>
            <td className="px-4 py-3">{a.tracks.length}</td>
            <td className="px-4 py-3"><div className="flex justify-end gap-1"><button className="rounded-lg p-2 text-mute hover:bg-white/5 hover:text-white" onClick={() => setEditing(a)} aria-label={`Edit ${a.name}`}><Pencil size={15} /></button><ConfirmDelete what={a.name} onConfirm={() => remove(a)} /></div></td>
          </tr>
        ))}
      </Table>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?._id ? `Edit ${editing.name}` : 'New artist'} wide>
        {editing && <ArtistForm initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
    </>
  );
}
