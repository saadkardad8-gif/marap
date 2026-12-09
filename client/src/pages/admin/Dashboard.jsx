import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Mic2, HelpCircle, Gamepad2, MessageSquare, Flag, Ban, RefreshCw } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useApi } from '../../lib/hooks.js';
import { useToast } from '../../lib/toast.jsx';
import { ErrorState, PageLoader, Spinner } from '../../components/ui.jsx';
import { PageTitle } from './kit.jsx';

function DailyChart({ rows }) {
  // Last 14 days, filling the gaps with zero.
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 86400e3).toISOString().slice(0, 10);
    return { d, games: rows.find((r) => r._id === d)?.games ?? 0 };
  });
  const max = Math.max(1, ...days.map((x) => x.games));
  return (
    <div className="card p-6">
      <p className="font-extrabold">Games finished · last 14 days</p>
      <div className="mt-6 flex h-44 items-end gap-2" role="img" aria-label="Games per day chart">
        {days.map((x) => (
          <div key={x.d} className="group relative flex flex-1 flex-col items-center gap-2">
            <span className="absolute -top-6 hidden rounded bg-white px-1.5 text-[10px] font-bold text-black group-hover:block">{x.games}</span>
            <div className="w-full rounded-t-md bg-gradient-to-t from-blood to-neon transition-all" style={{ height: `${(x.games / max) * 150 + 2}px` }} />
            <span className="text-[9px] text-mute">{x.d.slice(8)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data, loading, error, reload } = useApi('/admin/stats');
  const toast = useToast();
  const [regen, setRegen] = useState(false);
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const tt = data.totals;
  const cards = [
    [Users, 'Players', tt.users, '/admin/users'], [Ban, 'Banned', tt.banned, '/admin/users'], [Mic2, 'Artists', tt.artists, '/admin/artists'],
    [HelpCircle, 'Active questions', tt.questions, '/admin/questions'], [Gamepad2, 'Games played', tt.sessions, '/admin/games'],
    [MessageSquare, 'Posts', tt.posts, '/admin/moderation'], [Flag, 'Reported posts', tt.reported, '/admin/moderation'],
  ];
  const regenerate = async () => {
    setRegen(true);
    try { const r = await api('/admin/questions/regenerate', { method: 'POST' }); toast(`${r.created} questions generated from the artist catalog`); reload(); }
    catch (e) { toast(e.message, 'error'); } finally { setRegen(false); }
  };
  return (
    <>
      <PageTitle title="Dashboard" sub="Platform health at a glance" right={<button className="btn btn-ghost btn-sm" onClick={regenerate} disabled={regen}>{regen ? <Spinner className="size-4" /> : <RefreshCw size={14} />}Regenerate artist questions</button>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {cards.map(([I, l, v, to]) => (
          <Link key={l} to={to} className={`card card-hover p-5 ${l === 'Reported posts' && v > 0 ? '!border-neon/60' : ''}`}>
            <I size={18} className="text-neon" /><p className="display mt-3 text-4xl">{v}</p><p className="text-[11px] font-extrabold uppercase tracking-wider text-mute">{l}</p>
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <DailyChart rows={data.perDay} />
        <div className="card p-6">
          <p className="font-extrabold">Per game</p>
          {data.perGame.length === 0 ? <p className="mt-4 text-sm text-mute">No finished games yet.</p> : (
            <ul className="mt-4 space-y-3">
              {data.perGame.map((g) => (
                <li key={g._id}>
                  <div className="flex justify-between text-sm"><span className="font-bold">{g._id}</span><span className="text-mute">{g.games} plays · {Math.round(g.avgCorrect * 100)}% correct</span></div>
                  <div className="mt-1 h-2 rounded-full bg-white/5"><div className="h-full rounded-full bg-gold" style={{ width: `${Math.round(g.avgCorrect * 100)}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="card mt-6 p-6">
        <p className="font-extrabold">Newest accounts</p>
        <ul className="mt-3 divide-y divide-white/5">
          {data.newUsers.map((u) => (
            <li key={u._id} className="flex items-center justify-between py-2.5 text-sm"><Link to={`/u/${u.username}`} className="font-bold hover:text-neon">{u.username}</Link><span className="text-mute">{u.email} · {new Date(u.createdAt).toLocaleDateString()}</span></li>
          ))}
        </ul>
      </div>
    </>
  );
}
