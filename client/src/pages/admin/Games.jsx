import { useState } from 'react';
import { Plus, Pencil } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useApi } from '../../lib/hooks.js';
import { useToast } from '../../lib/toast.jsx';
import { ErrorState, Field, Icon, ICONS, Modal, Skeleton, Spinner } from '../../components/ui.jsx';
import { ConfirmDelete, I18nInput, PageTitle, Table, Toggle, emptyI18n, fieldErr } from './kit.jsx';

const TYPES = [['guess-rapper', 'Guess the rapper'], ['guess-song', 'Guess the song / release'], ['complete-lyrics', 'Complete the bar'], ['clues', 'Identify from clues'], ['quiz', 'Knowledge quiz']];
const blank = { slug: '', type: 'quiz', title: emptyI18n(), description: emptyI18n(), icon: 'Mic', accent: '#e11d2e', questionsPerRound: 10, timePerQuestion: 15, active: true, featured: false, order: 10 };

function GameForm({ initial, onSaved, onCancel }) {
  const toast = useToast();
  const [f, setF] = useState({ ...blank, ...initial });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErrs({});
    const { _id, plays, createdAt, updatedAt, __v, questionCount, ...body } = f;
    try { await api(_id ? `/admin/games/${_id}` : '/admin/games', { method: _id ? 'PUT' : 'POST', body }); toast('Game saved'); onSaved(); }
    catch (err) { setErrs(err.fields); toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={save} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Slug (URL) *" error={errs.slug}><input className="input" value={f.slug} onChange={(e) => set('slug', e.target.value)} required /></Field>
        <Field label="Game type (question pool)"><select className="input" value={f.type} onChange={(e) => set('type', e.target.value)}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      </div>
      <I18nInput label="Title" value={f.title} onChange={(v) => set('title', v)} error={fieldErr(errs, 'title')} />
      <I18nInput label="Description" textarea value={f.description} onChange={(v) => set('description', v)} error={fieldErr(errs, 'description')} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Questions / round" error={errs.questionsPerRound}><input type="number" min="3" max="30" className="input" value={f.questionsPerRound} onChange={(e) => set('questionsPerRound', Number(e.target.value))} /></Field>
        <Field label="Seconds / question" error={errs.timePerQuestion}><input type="number" min="5" max="60" className="input" value={f.timePerQuestion} onChange={(e) => set('timePerQuestion', Number(e.target.value))} /></Field>
        <Field label="Order"><input type="number" className="input" value={f.order} onChange={(e) => set('order', Number(e.target.value))} /></Field>
        <Field label="Accent"><input type="color" className="h-11 w-full cursor-pointer rounded-xl border border-line bg-transparent" value={f.accent} onChange={(e) => set('accent', e.target.value)} /></Field>
      </div>
      <div><p className="label">Icon</p><div className="flex flex-wrap gap-1.5">{Object.keys(ICONS).map((n) => (
        <button type="button" key={n} onClick={() => set('icon', n)} title={n} className={`grid size-10 place-items-center rounded-xl border ${f.icon === n ? 'border-blood bg-blood/20' : 'border-line bg-coal hover:border-white/30'}`}><Icon name={n} size={18} /></button>
      ))}</div></div>
      <div className="flex gap-6"><Toggle checked={f.active} onChange={(v) => set('active', v)} label="Active" /><Toggle checked={f.featured} onChange={(v) => set('featured', v)} label="Featured (Top games)" /></div>
      <div className="flex justify-end gap-2 border-t border-white/5 pt-4"><button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="size-4" />}Save</button></div>
    </form>
  );
}

export default function GamesPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi('/admin/games');
  const counts = useApi('/games').data?.games ?? [];
  const [editing, setEditing] = useState(null);
  const remove = async (g) => { try { await api(`/admin/games/${g._id}`, { method: 'DELETE' }); toast('Game deleted'); reload(); } catch (e) { toast(e.message, 'error'); } };
  const quick = async (g, patch) => {
    const { _id, plays, createdAt, updatedAt, __v, ...body } = { ...g, ...patch };
    try { await api(`/admin/games/${_id}`, { method: 'PUT', body }); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  return (
    <>
      <PageTitle title="Games" sub="Each game draws questions of its type. Add questions in the Questions tab." right={<button className="btn btn-primary btn-sm" onClick={() => setEditing({})}><Plus size={14} />New game</button>} />
      {error && <ErrorState error={error} onRetry={reload} />}
      <Table head={['Game', 'Type', 'Round', 'Pool', 'Plays', 'Active', 'Featured', '']}>
        {loading && !data && <tr><td colSpan={8} className="p-4"><Skeleton className="h-24" /></td></tr>}
        {data?.items.map((g) => (
          <tr key={g._id}>
            <td className="px-4 py-3"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg" style={{ background: `${g.accent}33`, color: g.accent }}><Icon name={g.icon} size={16} /></span><div><p className="font-bold">{g.title.en}</p><p className="text-xs text-mute">/{g.slug}</p></div></div></td>
            <td className="px-4 py-3 text-mute">{g.type}</td>
            <td className="px-4 py-3">{g.questionsPerRound} × {g.timePerQuestion}s</td>
            <td className="px-4 py-3">{counts.find((c) => c._id === g._id)?.questionCount ?? '—'}</td>
            <td className="px-4 py-3">{g.plays}</td>
            <td className="px-4 py-3"><Toggle checked={g.active} onChange={(v) => quick(g, { active: v })} /></td>
            <td className="px-4 py-3"><Toggle checked={g.featured} onChange={(v) => quick(g, { featured: v })} /></td>
            <td className="px-4 py-3"><div className="flex justify-end gap-1"><button className="rounded-lg p-2 text-mute hover:bg-white/5 hover:text-white" onClick={() => setEditing(g)} aria-label="Edit"><Pencil size={15} /></button><ConfirmDelete what={g.title.en} onConfirm={() => remove(g)} /></div></td>
          </tr>
        ))}
      </Table>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?._id ? 'Edit game' : 'New game'} wide>
        {editing && <GameForm initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
    </>
  );
}
