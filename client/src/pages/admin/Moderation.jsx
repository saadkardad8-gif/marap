import { useState } from 'react';
import { Eye, EyeOff, Flag, Heart, Search, Eraser } from 'lucide-react';
import { api, qs } from '../../lib/api.js';
import { useApi, useDebounced } from '../../lib/hooks.js';
import { useToast } from '../../lib/toast.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui.jsx';
import { ConfirmDelete, PageTitle, Pager } from './kit.jsx';

export default function Moderation() {
  const toast = useToast();
  const [filter, setFilter] = useState('reported');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useApi(`/admin/posts${qs({ filter, q: dq, page })}`);
  const patch = async (p, body, msg) => { try { await api(`/admin/posts/${p._id}`, { method: 'PATCH', body }); toast(msg); reload(); } catch (e) { toast(e.message, 'error'); } };
  const remove = async (p) => { try { await api(`/admin/posts/${p._id}`, { method: 'DELETE' }); toast('Post deleted'); reload(); } catch (e) { toast(e.message, 'error'); } };
  return (
    <>
      <PageTitle title="Moderation" sub="Community posts. Hidden posts disappear from the public wall." />
      <div className="mb-4 flex flex-wrap gap-2">
        {['reported', 'hidden', 'all'].map((f) => <button key={f} onClick={() => { setFilter(f); setPage(1); }} className={`rounded-full border px-4 py-2 text-sm font-bold capitalize ${filter === f ? 'border-blood bg-blood text-white' : 'border-line bg-panel text-mute'}`}>{f}</button>)}
        <div className="relative min-w-60 flex-1"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-mute" /><input className="input !ps-9" placeholder="Search post text" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
      </div>
      {error && <ErrorState error={error} onRetry={reload} />}
      <div className="space-y-3">
        {loading && !data && [0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}
        {data?.items.map((p) => (
          <div key={p._id} className={`card p-5 ${p.status === 'hidden' ? 'opacity-60' : ''}`}>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-extrabold">{p.user?.username ?? 'deleted user'}</span><span className="text-mute">{p.user?.email}</span>
              <span className="text-mute">· {new Date(p.createdAt).toLocaleString()}</span>
              {p.reportCount > 0 && <span className="chip !text-neon"><Flag size={12} />{p.reportCount} reports</span>}
              <span className="chip"><Heart size={12} />{p.likeCount}</span>
              {p.status === 'hidden' && <span className="chip">hidden</span>}
            </div>
            <p className="mt-3 whitespace-pre-wrap">{p.body}</p>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {p.reportCount > 0 && <button className="btn btn-ghost btn-sm" onClick={() => patch(p, { clearReports: true }, 'Reports cleared')}><Eraser size={14} />Dismiss reports</button>}
              {p.status === 'visible'
                ? <button className="btn btn-ghost btn-sm" onClick={() => patch(p, { status: 'hidden' }, 'Post hidden')}><EyeOff size={14} />Hide</button>
                : <button className="btn btn-ghost btn-sm" onClick={() => patch(p, { status: 'visible' }, 'Post restored')}><Eye size={14} />Restore</button>}
              <ConfirmDelete what={p.body.slice(0, 50)} onConfirm={() => remove(p)} />
            </div>
          </div>
        ))}
      </div>
      {data?.items.length === 0 && <EmptyState icon="CheckCircle2" title={filter === 'reported' ? 'No reported posts. All clear.' : 'Nothing here.'} />}
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
    </>
  );
}
