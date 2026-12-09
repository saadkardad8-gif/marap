import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { useDocumentMeta } from '../lib/hooks.js';
import { Field, Spinner } from '../components/ui.jsx';
import { Koutoubia, Logo, MoroccoStar } from '../components/Brand.jsx';

export default function Auth({ mode }) {
  const isLogin = mode === 'login';
  const { t, srv } = useI18n();
  const { login, register } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  useDocumentMeta(isLogin ? t('auth.login') : t('auth.register'));
  const [form, setForm] = useState({ username: '', email: '', password: '', city: '' });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErrors({}); setMsg('');
    try {
      if (isLogin) await login(form.email, form.password);
      else await register({ username: form.username, email: form.email, password: form.password, city: form.city });
      nav(loc.state?.from || '/', { replace: true });
    } catch (err) { setErrors(err.fields || {}); setMsg(srv(err.message)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2">
      <div className="relative hidden h-[560px] overflow-hidden rounded-[2rem] border border-line lg:block" style={{ background: 'radial-gradient(80% 70% at 60% 40%, #7a0612, #07070a)' }}>
        <MoroccoStar className="absolute -start-10 top-10 w-72 opacity-20" color="#0f7b3e" width={3} />
        <Koutoubia className="absolute bottom-0 end-10 h-[85%]" />
        <div className="absolute bottom-10 start-10"><Logo size="lg" /><p className="mt-4 max-w-xs text-white/75">{t('hero.sub')}</p></div>
      </div>
      <motion.form initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} onSubmit={submit} className="card mx-auto w-full max-w-md p-8" noValidate>
        <h1 className="display text-5xl">{isLogin ? t('auth.welcome') : t('auth.join')}</h1>
        <div className="mt-8 space-y-4">
          {!isLogin && <Field label={t('auth.username')} error={errors.username}><input className="input" value={form.username} onChange={set('username')} autoComplete="username" required aria-invalid={!!errors.username} /></Field>}
          <Field label={isLogin ? t('auth.emailOrUser') : t('auth.email')} error={errors.email}><input className="input" type={isLogin ? 'text' : 'email'} value={form.email} onChange={set('email')} autoComplete={isLogin ? 'username' : 'email'} required aria-invalid={!!errors.email} /></Field>
          <Field label={t('auth.password')} error={errors.password} hint={!isLogin && t('auth.pwHint')}>
            <div className="relative">
              <input className="input !pe-11" type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} autoComplete={isLogin ? 'current-password' : 'new-password'} required aria-invalid={!!errors.password} />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute end-3 top-1/2 -translate-y-1/2 text-mute hover:text-white" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
          </Field>
          {!isLogin && <Field label={t('auth.city')} error={errors.city}><input className="input" value={form.city} onChange={set('city')} maxLength={40} /></Field>}
        </div>
        {msg && <p className="mt-4 rounded-xl border border-red-500/30 bg-red-950/40 px-3 py-2 text-sm font-semibold text-red-200" role="alert">{msg}</p>}
        <button className="btn btn-primary mt-6 w-full !py-3.5" disabled={busy}>{busy && <Spinner className="size-4" />}{isLogin ? t('auth.login') : t('auth.register')}</button>
        <p className="mt-6 text-center text-sm text-mute">
          {isLogin ? t('auth.noAccount') : t('auth.haveAccount')}{' '}
          <Link to={isLogin ? '/register' : '/login'} state={loc.state} className="font-bold text-gold hover:underline">{isLogin ? t('nav.register') : t('nav.login')}</Link>
        </p>
      </motion.form>
    </div>
  );
}
