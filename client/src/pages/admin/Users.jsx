import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Shield, ShieldOff, Ban, CheckCircle2 } from 'lucide-react';
import { api, qs } from '../../lib/api.js';
import { useApi, useDebounced } from '../../lib/hooks.js';
import { useAuth } from '../../lib/auth.jsx';
import { useToast } from '../../lib/toast.jsx';
import { Avatar, ErrorState, Skeleton } from '../../components/ui.jsx';
import { ConfirmDelete, PageTitle, Pager, Table } from './kit.jsx';

export default function UsersPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [banned, setBanned] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useApi(`/admin/users${qs({ q: dq, role, banned, page })}`);

  const patch = async (u, body, okMsg) => {
    try { await api(`/admin/users/${u._id}`, { method: 'PATCH', body }); toast(okMsg); reload(); } catch (e) { toast(e.message, 'error'); }
  };
  const remove = async (u) => { try { await api(`/admin/users/${u._id}`, { method: 'DELETE' }); toast('User deleted'); reload(); } catch (e) { toast(e.message, 'error'); } };

  return (
    <>
      <PageTitle title="Users" sub={data ? `${data.total} accounts` : ' '} />
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-60 flex-1"><Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-mute" /><input className="input !ps-9" placeholder="Search username or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
        <select className="input !w-auto" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Role"><option value="">All roles</option><option value="user">Players</option><option value="admin">Admins</option></select>
        <select className="input !w-auto" value={banned} onChange={(e) => { setBanned(e.target.value); setPage(1); }} aria-label="Status"><option value="">Any status</option><option value="false">Active</option><option value="true">Banned</option></select>
      </div>
      {error && <ErrorState error={error} onRetry={reload} />}
      <Table head={['Player', 'Email', 'Role', 'XP', 'Games', 'Joined', '']}>
        {loading && !data && <tr><td colSpan={7} className="p-4"><Skeleton className="h-24" /></td></tr>}
        {data?.items.map((u) => (
          <tr key={u._id} className={u.banned ? 'opacity-60' : ''}>
            <td className="px-4 py-3"><Link to={`/u/${u.username}`} className="flex items-center gap-2 font-bold hover:text-neon"><Avatar user={u} size={30} />{u.username}{u.banned && <span className="chip !py-0 !text-red-300">banned</span>}</Link></td>
            <td className="px-4 py-3 text-mute">{u.email}</td>
            <td className="px-4 py-3">{u.role === 'admin' ? <span className="chip !text-gold">admin</span> : 'player'}</td>
            <td className="px-4 py-3 font-bold">{u.xp}</td>
            <td className="px-4 py-3">{u.stats.gamesPlayed}</td>
            <td className="px-4 py-3 text-mute">{new Date(u.createdAt).toLocaleDateString()}</td>
            <td className="px-4 py-3">
              {u._id !== me._id && (
                <div className="flex justify-end gap-1">
                  <button className="rounded-lg p-2 text-mute hover:bg-white/5 hover:text-gold" title={u.role === 'admin' ? 'Remove admin' : 'Make admin'} onClick={() => patch(u, { role: u.role === 'admin' ? 'user' : 'admin' }, 'Role updated')}>{u.role === 'admin' ? <ShieldOff size={15} /> : <Shield size={15} />}</button>
                  <button className="rounded-lg p-2 text-mute hover:bg-white/5 hover:text-white" title={u.banned ? 'Unban' : 'Ban'} onClick={() => patch(u, { banned: !u.banned }, u.banned ? 'User unbanned' : 'User banned')}>{u.banned ? <CheckCircle2 size={15} /> : <Ban size={15} />}</button>
                  <ConfirmDelete what={u.username} onConfirm={() => remove(u)} />
                </div>
              )}
            </td>
          </tr>
        ))}
      </Table>
      {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
    </>
  );
}
