import { useState } from 'react';
import { Plus, Pencil, Search, X, CheckCircle2, Circle } from 'lucide-react';
import { api, qs } from '../../lib/api.js';
import { useApi, useDebounced } from '../../lib/hooks.js';
import { useToast } from '../../lib/toast.jsx';
import { ErrorState, Field, Modal, Skeleton, Spinner } from '../../components/ui.jsx';
import { ConfirmDelete, I18nInput, PageTitle, Pager, Table, Toggle, emptyI18n, fieldErr } from './kit.jsx';

const TYPES = ['guess-rapper', 'guess-song', 'complete-lyrics', 'clues', 'quiz'];
const blank = () => ({ type: 'quiz', difficulty: 'medium', prompt: emptyI18n(), clues: [], options: [emptyI18n(), emptyI18n(), emptyI18n(), emptyI18n()], answerIndex: 0, explanation: emptyI18n(), active: true });
const fill = (o) => ({ ...emptyI18n(), ...o });

function QuestionForm({ initial, onSaved, onCancel }) {
  const toast = useToast();
  const [f, setF] = useState(() => {
    const b = { ...blank(), ...initial };
    return { ...b, prompt: fill(b.prompt), clues: b.clues.map(fill), options: b.options.map(fill), explanation: fill(b.explanation) };
  });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setErrs({});
    const body = { type: f.type, difficulty: f.difficulty, prompt: f.prompt, clues: f.clues.filter((c) => c.en.trim()), options: f.options, answerIndex: f.answerIndex, explanation: f.explanation, active: f.active, artist: f.artist || null };
    try { await api(f._id ? `/admin/questions/${f._id}` : '/admin/questions', { method: f._id ? 'PUT' : 'POST', body }); toast('Question saved'); onSaved(); }
    catch (err) { setErrs(err.fields); toast(err.message, 'error'); } finally { setBusy(false); }
  };
  const lyrics = f.type === 'complete-lyrics';
  return (
    <form onSubmit={save} className="space-y-5">
      {initial?.source === 'generated' && <p className="rounded-xl bg-gold/10 px-3 py-2 text-xs font-semibold text-gold">This question was generated from the artist catalog. Saving turns it into a manual question, so regeneration won’t overwrite it.</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Game type"><select className="input" value={f.type} onChange={(e) => set('type', e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Difficulty"><select className="input" value={f.difficulty} onChange={(e) => set('difficulty', e.target.value)}><option>easy</option><option>medium</option><option>hard</option></select></Field>
        <div className="flex items-end pb-2"><Toggle checked={f.active} onChange={(v) => set('active', v)} label="Active" /></div>
      </div>
      <I18nInput label="Question" value={f.prompt} onChange={(v) => set('prompt', v)} error={fieldErr(errs, 'prompt')} />
      <div>
        <p className="label">{lyrics ? 'The bar (use ___ for the missing word). Write original lines only.' : f.type === 'clues' ? 'Clues (revealed one by one, hardest first)' : 'Clues / context lines (optional)'}</p>
        <div className="space-y-3">
          {f.clues.map((c, i) => (
            <div key={i} className="flex gap-2"><div className="flex-1"><I18nInput label={`Line ${i + 1}`} value={c} onChange={(v) => set('clues', f.clues.map((x, j) => (j === i ? v : x)))} error={fieldErr(errs, `clues.${i}`)} /></div>
              <button type="button" className="self-start rounded-lg p-2 text-mute hover:text-red-300" onClick={() => set('clues', f.clues.filter((_, j) => j !== i))} aria-label="Remove line"><X size={16} /></button></div>
          ))}
          {f.clues.length < 6 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => set('clues', [...f.clues, emptyI18n()])}><Plus size={14} />Add line</button>}
        </div>
      </div>
      <div>
        <p className="label">Answers: click the circle to mark the correct one</p>
        {fieldErr(errs, 'answerIndex') && <p className="mb-2 text-xs font-semibold text-red-400">{fieldErr(errs, 'answerIndex')}</p>}
        <div className="space-y-3">
          {f.options.map((o, i) => (
            <div key={i} className={`flex gap-2 rounded-2xl border p-3 ${f.answerIndex === i ? 'border-mint/60 bg-mint/5' : 'border-line'}`}>
              <button type="button" onClick={() => set('answerIndex', i)} className={`self-start pt-6 ${f.answerIndex === i ? 'text-mint' : 'text-mute'}`} aria-label={`Mark answer ${i + 1} correct`} aria-pressed={f.answerIndex === i}>{f.answerIndex === i ? <CheckCircle2 /> : <Circle />}</button>
              <div className="flex-1"><I18nInput label={`Answer ${i + 1}`} value={o} onChange={(v) => set('options', f.options.map((x, j) => (j === i ? v : x)))} error={fieldErr(errs, `options.${i}`)} /></div>
              {f.options.length > 2 && <button type="button" className="self-start rounded-lg p-2 text-mute hover:text-red-300" onClick={() => setF((x) => ({ ...x, options: x.options.filter((_, j) => j !== i), answerIndex: x.answerIndex === i ? 0 : x.answerIndex > i ? x.answerIndex - 1 : x.answerIndex }))} aria-label="Remove answer"><X size={16} /></button>}
            </div>
          ))}
          {f.options.length < 6 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => set('options', [...f.options, emptyI18n()])}><Plus size={14} />Add answer</button>}
        </div>
      </div>
      <I18nInput label="Explanation shown after answering (optional)" required={false} value={f.explanation} onChange={(v) => set('explanation', v)} />
      <div className="flex justify-end gap-2 border-t border-white/5 pt-4"><button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy && <Spinner className="size-4" />}Save</button></div>
    </form>
  );
}

export default function QuestionsPage() {
  const toast = useToast();
  const [filters, setFilters] = useState({ q: '', type: '', difficulty: '', source: '', page: 1 });
  const dq = useDebounced(filters.q);
  const { data, loading, error, reload } = useApi(`/admin/questions${qs({ ...filters, q: dq })}`);
  const [editing, setEditing] = useState(null);
  const setFilter = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value, page: 1 }));
  const remove = async (q) => { try { await api(`/admin/questions/${q._id}`, { method: 'DELETE' }); toast('Question deleted'); reload(); } catch (e) { toast(e.message, 'error'); } };
  return (
    <>
      <PageTitle title="Questions & quizzes" sub={data ? `${data.total} questions` : ' '} right={<button className="btn btn-primary btn-sm" onClick={() => setEditing({})}><Plus size={14} />New question</button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-60 flex-1"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-mute" /><input className="input !ps-9" placeholder="Search question text (EN)" value={filters.q} onChange={setFilter('q')} /></div>
        <select className="input !w-auto" value={filters.type} onChange={setFilter('type')} aria-label="Type"><option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <select className="input !w-auto" value={filters.difficulty} onChange={setFilter('difficulty')} aria-label="Difficulty"><option value="">All levels</option><option>easy</option><option>medium</option><option>hard</option></select>
        <select className="input !w-auto" value={filters.source} onChange={setFilter('source')} aria-label="Source"><option value="">All sources</option><option value="manual">Manual</option><option value="generated">Generated</option></select>
      </div>
      {error && <ErrorState error={error} onRetry={reload} />}
      <Table head={['Question', 'Type', 'Level', 'Answer', 'Source', '']}>
        {loading && !data && <tr><td colSpan={6} className="p-4"><Skeleton className="h-24" /></td></tr>}
        {data?.items.map((q) => (
          <tr key={q._id} className={q.active ? '' : 'opacity-50'}>
            <td className="max-w-md px-4 py-3"><p className="font-semibold">{q.prompt.en}</p>{q.clues[0] && <p className="truncate text-xs text-mute">{q.clues[0].en}</p>}</td>
            <td className="px-4 py-3 text-mute">{q.type}</td>
            <td className="px-4 py-3">{q.difficulty}</td>
            <td className="px-4 py-3 font-bold text-mint">{q.options[q.answerIndex]?.en}</td>
            <td className="px-4 py-3"><span className="chip">{q.source}</span></td>
            <td className="px-4 py-3"><div className="flex justify-end gap-1"><button className="rounded-lg p-2 text-mute hover:bg-white/5 hover:text-white" onClick={() => setEditing(q)} aria-label="Edit"><Pencil size={15} /></button><ConfirmDelete what={q.prompt.en.slice(0, 60)} onConfirm={() => remove(q)} /></div></td>
          </tr>
        ))}
      </Table>
      {data && <Pager page={data.page} pages={data.pages} onPage={(page) => setFilters((f) => ({ ...f, page }))} />}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?._id ? 'Edit question' : 'New question'} wide>
        {editing && <QuestionForm initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Modal>
    </>
  );
}
