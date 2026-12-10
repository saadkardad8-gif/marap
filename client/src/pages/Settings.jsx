import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { LANGS, useI18n } from '../lib/i18n.jsx';
import { useToast } from '../lib/toast.jsx';
import { useApi, useDocumentMeta } from '../lib/hooks.js';
import { Avatar, Field, Spinner } from '../components/ui.jsx';
import { STATIC } from '../config.js';

export default function Settings() {
  const { t, lang, setLang } = useI18n();
  const { user, setUser } = useAuth();
  const toast = useToast();
  useDocumentMeta(t('settings.title'));
  const artists = useApi('/artists').data?.artists ?? [];
  const [p, setP] = useState({ username: '', city: '', bio: '', avatarHue: 0, favoriteArtist: '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState('');
  useEffect(() => { if (user) setP({ username: user.username || '', city: user.city || '', bio: user.bio || '', avatarHue: user.avatarHue, favoriteArtist: user.favoriteArtist || '' }); }, [user]);

  const saveProfile = async (e) => {
    e.preventDefault(); setBusy('p'); setErrs({});
    try { const r = await api('/auth/me', { method: 'PATCH', body: { ...(STATIC ? p : { ...p, username: undefined }), favoriteArtist: p.favoriteArtist || null } }); setUser(r.user); toast(t('common.saved')); }
    catch (err) { setErrs(err.fields); toast(err.message, 'error'); } finally { setBusy(''); }
  };
  const savePw = async (e) => {
    e.preventDefault(); setBusy('pw'); setErrs({});
    try { await api('/auth/me/password', { method: 'PATCH', body: pw }); setPw({ currentPassword: '', newPassword: '' }); toast(t('common.saved')); }
    catch (err) { setErrs({ ...err.fields, ...(err.message.includes('Current') ? { currentPassword: err.message } : {}) }); toast(err.message, 'error'); } finally { setBusy(''); }
  };

  const reset = async () => {
    if (!window.confirm(t('settings.resetConfirm'))) return;
    const r = await api('/auth/me', { method: 'DELETE' });
    setUser(r.user); toast(t('settings.resetDone'));
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="display text-6xl"><span className="chrome">{t('settings.title')}</span></h1>
      <form onSubmit={saveProfile} className="card mt-8 space-y-5 p-6">
        <h2 className="display text-3xl">{t('settings.profile')}</h2>
        <div className="flex items-center gap-5">
          <Avatar user={{ ...user, avatarHue: p.avatarHue }} size={72} />
          <Field label={t('settings.color')}><input type="range" min="0" max="359" value={p.avatarHue} onChange={(e) => setP({ ...p, avatarHue: Number(e.target.value) })} className="w-56 accent-[#e11d2e]" /></Field>
        </div>
        {STATIC && <Field label={t('settings.username')} error={errs.username}><input className="input" value={p.username} maxLength={24} onChange={(e) => setP({ ...p, username: e.target.value })} /></Field>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('auth.city')} error={errs.city}><input className="input" value={p.city} maxLength={40} onChange={(e) => setP({ ...p, city: e.target.value })} /></Field>
          <Field label={t('profile.fav')}>
            <select className="input" value={p.favoriteArtist} onChange={(e) => setP({ ...p, favoriteArtist: e.target.value })}>
              <option value="">{t('settings.none')}</option>
              {artists.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label={t('settings.bio')} error={errs.bio} hint={`${p.bio.length}/160`}><textarea className="input" rows={3} maxLength={160} value={p.bio} onChange={(e) => setP({ ...p, bio: e.target.value })} /></Field>
        <button className="btn btn-primary" disabled={busy === 'p'}>{busy === 'p' && <Spinner className="size-4" />}{t('common.save')}</button>
      </form>

      <div className="card mt-6 p-6">
        <h2 className="display text-3xl">{t('settings.language')}</h2>
        <div className="mt-4 flex flex-wrap gap-2">{LANGS.map((l) => <button key={l.code} onClick={() => setLang(l.code)} className={`btn ${lang === l.code ? 'btn-primary' : 'btn-ghost'}`}>{l.label}</button>)}</div>
      </div>

      {STATIC ? (
        <div className="card mt-6 space-y-3 p-6">
          <h2 className="display text-3xl">{t('settings.reset')}</h2>
          <p className="text-sm text-mute">{t('settings.resetSub')}</p>
          <button type="button" className="btn btn-ghost text-red-300" onClick={reset}>{t('settings.reset')}</button>
        </div>
      ) : (
      <form onSubmit={savePw} className="card mt-6 space-y-4 p-6">
        <h2 className="display text-3xl">{t('settings.password')}</h2>
        <Field label={t('settings.current')} error={errs.currentPassword}><input className="input" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
        <Field label={t('settings.new')} error={errs.newPassword} hint={t('auth.pwHint')}><input className="input" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field>
        <button className="btn btn-ghost" disabled={busy === 'pw' || !pw.currentPassword || !pw.newPassword}>{busy === 'pw' && <Spinner className="size-4" />}{t('common.save')}</button>
      </form>
      )}
    </div>
  );
}
