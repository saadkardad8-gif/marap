import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Flag as FlagIcon, Trash2, Send } from 'lucide-react';
import { api } from '../lib/api.js';
import { useApi, useDocumentMeta } from '../lib/hooks.js';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { useToast } from '../lib/toast.jsx';
import { Avatar, EmptyState, ErrorState, Skeleton, Spinner } from '../components/ui.jsx';

export default function Community() {
  const { t, ago } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  useDocumentMeta(t('community.title'), t('community.sub'));
  const { data, loading, error, reload, setData } = useApi('/posts?limit=20', [user?._id]);
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [more, setMore] = useState({ loading: false, done: false });
  const posts = data?.posts ?? [];

  const post = async (e) => {
    e.preventDefault();
    if (body.trim().length < 2) return;
    setPosting(true);
    try {
      const r = await api('/posts', { method: 'POST', body: { body } });
      setData((d) => ({ posts: [r.post, ...(d?.posts ?? [])] }));
      setBody('');
    } catch (err) { toast(err.message, 'error'); } finally { setPosting(false); }
  };
  const update = (id, patch) => setData((d) => ({ posts: d.posts.map((p) => (p._id === id ? { ...p, ...patch } : p)) }));
  const like = async (p) => { try { const r = await api(`/posts/${p._id}/like`, { method: 'POST' }); update(p._id, r); } catch (e) { toast(e.message, 'error'); } };
  const report = async (p) => { try { await api(`/posts/${p._id}/report`, { method: 'POST' }); update(p._id, { reported: true }); toast(t('community.reported')); } catch (e) { toast(e.message, 'error'); } };
  const remove = async (p) => {
    try { await api(`/posts/${p._id}`, { method: 'DELETE' }); setData((d) => ({ posts: d.posts.filter((x) => x._id !== p._id) })); } catch (e) { toast(e.message, 'error'); }
  };
  const loadMore = async () => {
    setMore({ loading: true, done: false });
    try {
      const r = await api(`/posts?limit=20&before=${encodeURIComponent(posts.at(-1).createdAt)}`);
      setData((d) => ({ posts: [...d.posts, ...r.posts] }));
      setMore({ loading: false, done: r.posts.length < 20 });
    } catch (e) { toast(e.message, 'error'); setMore({ loading: false, done: false }); }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="display text-7xl sm:text-8xl"><span className="chrome">{t('community.title')}</span></h1>
      <p className="mt-2 text-mute">{t('community.sub')}</p>

      {user ? (
        <form onSubmit={post} className="card mt-8 p-4">
          <div className="flex gap-3">
            <Avatar user={user} size={42} />
            <textarea value={body} onChange={(e) => setBody(e.target.value.slice(0, 280))} rows={3} placeholder={t('community.placeholder')} className="input resize-none !border-0 !bg-transparent !p-1 !shadow-none" aria-label={t('community.placeholder')} />
          </div>
          <div className="mt-2 flex items-center justify-end gap-3 border-t border-white/5 pt-3">
            <span className={`text-xs font-bold tabular-nums ${body.length > 260 ? 'text-neon' : 'text-mute'}`}>{body.length}/280</span>
            <button className="btn btn-primary btn-sm" disabled={posting || body.trim().length < 2}>{posting ? <Spinner className="size-4" /> : <Send size={14} className="rtl:rotate-180" />}{t('community.post')}</button>
          </div>
        </form>
      ) : (
        <Link to="/login" className="card mt-8 block p-5 text-center font-bold text-gold hover:border-gold/50">{t('community.loginToPost')} →</Link>
      )}

      {error && <ErrorState error={error} onRetry={reload} className="mt-6" />}
      <div className="mt-6 space-y-3">
        {loading && !data && [0, 1, 2].map((i) => <Skeleton key={i} className="h-32" />)}
        <AnimatePresence initial={false}>
          {posts.map((p) => (
            <motion.article key={p._id} layout initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: .96 }} className="card p-5">
              <header className="flex items-center gap-3">
                <Avatar user={p.user} size={40} />
                <div className="min-w-0 flex-1">
                  <Link to={`/u/${p.user.username}`} className="font-extrabold hover:text-neon">{p.user.username}</Link>
                  <p className="text-xs text-mute">{t('common.level')} {p.user.level}{p.user.city && ` · ${p.user.city}`} · {ago(p.createdAt)}</p>
                </div>
              </header>
              <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{p.body}</p>
              <footer className="mt-4 flex items-center gap-1">
                <button onClick={() => (user ? like(p) : toast(t('community.loginToPost'), 'info'))} aria-pressed={p.liked} className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition hover:bg-white/5 ${p.liked ? 'text-neon' : 'text-mute'}`}>
                  <motion.span key={String(p.liked)} initial={{ scale: .6 }} animate={{ scale: 1 }}><Heart size={16} fill={p.liked ? 'currentColor' : 'none'} /></motion.span>{p.likes}
                </button>
                <div className="ms-auto flex gap-1">
                  {user && !p.mine && <button onClick={() => report(p)} disabled={p.reported} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-mute hover:bg-white/5 disabled:opacity-50"><FlagIcon size={13} />{p.reported ? t('community.reported') : t('community.report')}</button>}
                  {(p.mine || user?.role === 'admin') && <button onClick={() => remove(p)} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold text-mute hover:bg-red-500/10 hover:text-red-300"><Trash2 size={13} />{t('community.delete')}</button>}
                </div>
              </footer>
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
      {data && posts.length === 0 && <EmptyState icon="Mic" title={t('community.empty')} />}
      {posts.length >= 20 && !more.done && <button onClick={loadMore} disabled={more.loading} className="btn btn-ghost mx-auto mt-6 flex">{more.loading && <Spinner className="size-4" />}{t('community.more')}</button>}
    </div>
  );
}
