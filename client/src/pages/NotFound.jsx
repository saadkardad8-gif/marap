import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n.jsx';
import { useDocumentMeta } from '../lib/hooks.js';

export default function NotFound() {
  const { t } = useI18n();
  useDocumentMeta('404');
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="display chrome text-[10rem] leading-none">404</p>
      <h1 className="display mt-2 text-5xl text-neon">{t('notFound.title')}</h1>
      <p className="mt-3 text-mute">{t('notFound.sub')}</p>
      <Link to="/" className="btn btn-primary mt-8">{t('notFound.home')}</Link>
    </div>
  );
}
