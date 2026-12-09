import { useState } from 'react';
import { Plus, Pencil } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useApi } from '../../lib/hooks.js';
import { useToast } from '../../lib/toast.jsx';
import { ErrorState, Field, Modal, Skeleton, Spinner } from '../../components/ui.jsx';
import { ConfirmDelete, I18nInput, PageTitle, Table, Toggle, emptyI18n, fieldErr } from './kit.jsx';

const local = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
const blank = () => ({ title: emptyI18n(), description: emptyI18n(), gameSlug: '', difficulty: 'medium', targetScore: 1000, bonusXp: 100, startsAt: local(new Date()), endsAt: local(Date.now() + 7 * 86400e3), active: true });

function ChallengeForm({ initial, games, onSaved, onCancel }) {
  const toast = useToast();
  const [f, setF] = useState(() => ({ ...blank(), gameSlug: games[0]?.slug || '', ...initial, ...(initial._id ? { startsAt: local(initial.startsAt), endsAt: local(initial.endsAt) } : {}) }));
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErrs({});
    const body = { title: f.title, description: f.description, gameSlug: f.gameSlug, difficulty: f.difficulty, targetScore: Number(f.targetScore), bonusXp: Number(f.bonusXp), startsAt: new Date(f.startsAt).toISOString(), endsAt: new Date(f.endsAt).toISOString(), active: f.active };
    try { await api(f._id ? `/admin/challenges/${f._id}` : '/admin/challenges', { method: f._id ? 'PUT' : 'POST', body }); toast('Challenge saved'); onSaved(); }
    catch (err) { setErrs(err.fields); toast(err.message, 'error'); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={save} className="space-y-4">
      <I18nInput label="Title" value={f.title} onChange={(v) => set('title', v)} error={fieldErr(errs, 'title')} />
      <I18nInput label="Description" textarea value={f.description} onChange={(v) => set('description', v)} error={fieldErr(errs, 'description')} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Game" error={errs.gameSlug}><select className="input" value={f.gameSlug} onChange={(e) => set('gameSlug', e.target.value)}>{games.map((g) => <option key={g.slug} value={g.slug}>{g.title.en}</option>)}</select></Field>
        <Field label="Difficulty"><select className="input" value={f.difficulty} onChange={(e) => set('difficulty', e.target.value)}><option>easy</option><option>medium</option><option>hard</option></select></Field>
        <Field label="Target score" error={errs.targetScore}><input type="number" min="0" className="input" value={f.targetScore} onChange={(e) => set('targetScore', e.target.value)} /></Field>
        <Field label="Bonus XP" error={errs.bonusXp}><input type="number" min="0" max="5000" className="input" value={f.bonusXp} onChange={(e) => set('bonusXp', e.target.value)} /></Field>
        <Field label="Starts" error={errs.startsAt}><input type="datetime-local" className="input" value={f.startsAt} onChange={(e) => set('startsAt', e.target.value)} /></Field>
        <Field label="Ends" error={errs.endsAt}><input type="datetime-local" className="input" value={f.endsAt} onChange={(e) => set('endsAt', e.target.value)} /></Field>
      </div>
      <Toggle checked={f.active} onChange={(v) => set('active', v)} label="Active" />
      <div className="flex justify-end gap-2 border-t border-white/5 pt-4"><button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="size-4" />}Save</button></div>
    </form>
  );
}

export default function ChallengesPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi('/admin/challenges');
  const games = useApi('/admin/games').data?.items ?? [];
  const [editing, setEditing] = useState(null);
  const now = Date.now();
  const status = (c) => (!c.active ? ['off', 'text-mute'] : new Date(c.endsAt) < now ? ['ended', 'text-mute'] : new Date(c.startsAt) > now ? ['scheduled', 'text-gold'] : ['live', 'text-mint']);
  const remove = async (c) => { try { await api(`/admin/challenges/${c._id}`, { method: 'DELETE' }); toast('Challenge deleted'); reload(); } catch (e) { toast(e.message, 'error'); } };
  return (
    <>
      <PageTitle title="Challenges" sub="Time-boxed goals with bonus XP" right={<button className="btn btn-primary btn-sm" disabled={!games.length} onClick={() => setEditing({})}><Plus size={14} />New challenge</button>} />
      {error && <ErrorState error={error} onRetry={reload} />}
      <Table head={['Challenge', 'Game', 'Target', 'Bonus', 'Window', 'Status', '']}>
        {loading && !data && <tr><td colSpan={7} className="p-4"><Skeleton className="h-24" /></td></tr>}
        {data?.items.map((c) => { const [s, cls] = status(c); return (
          <tr key={c._id}>
            <td className="px-4 py-3 font-bold">{c.title.en}</td>
            <td className="px-4 py-3 text-mute">{c.gameSlug} · {c.difficulty}</td>
            <td className="px-4 py-3">{c.targetScore}</td>
            <td className="px-4 py-3 text-gold">+{c.bonusXp}</td>
            <td className="px-4 py-3 text-xs text-mute">{new Date(c.startsAt).toLocaleString()} → {new Date(c.endsAt).toLocaleString()}</td>
            <td className={`px-4 py-3 font-extrabold uppercase ${cls}`}>{s}</td>
            <td className="px-4 py-3"><div className="flex justify-end gap-1"><button className="rounded-lg p-2 text-mute hover:bg-white/5 hover:text-white" onClick={() => setEditing(c)} aria-label="Edit"><Pencil size={15} /></button><ConfirmDelete what={c.title.en} onConfirm={() => remove(c)} /></div></td>
          </tr>
        ); })}
      </Table>
      {data?.items.length === 0 && <p className="mt-4 text-sm text-mute">No challenges yet.</p>}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?._id ? 'Edit challenge' : 'New challenge'} wide>
        {editing && <ChallengeForm initial={editing} games={games} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
    </>
  );
}
