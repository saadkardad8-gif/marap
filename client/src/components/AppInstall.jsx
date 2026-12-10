import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, RefreshCw, Share, SquarePlus, X, WifiOff } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useInstall } from '../lib/pwa.js';
import { useI18n } from '../lib/i18n.jsx';
import { Modal } from './ui.jsx';

/** "Install the app" button. Hidden once installed or when the browser can't install. */
export function InstallButton({ className = '', full = false }) {
  const { t } = useI18n();
  const { mode, install } = useInstall();
  const [iosHelp, setIosHelp] = useState(false);
  if (mode === 'installed' || mode === 'none') return null;
  return (
    <>
      <button onClick={() => (mode === 'ios' ? setIosHelp(true) : install())}
        className={`btn btn-gold btn-sm ${full ? 'w-full' : ''} ${className}`} aria-label={t('app.install')}>
        <Download size={14} /><span className={full ? '' : 'hidden xl:inline'}>{t('app.install')}</span>
      </button>
      <Modal open={iosHelp} onClose={() => setIosHelp(false)} title={t('app.install')}>
        <ol className="space-y-4 text-sm">
          <li className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10"><Share size={18} /></span>{t('app.ios1')}</li>
          <li className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10"><SquarePlus size={18} /></span>{t('app.ios2')}</li>
        </ol>
        <button className="btn btn-primary mt-6 w-full" onClick={() => setIosHelp(false)}>OK</button>
      </Modal>
    </>
  );
}

/** Registers the service worker; shows a banner when a new version is ready and a note once offline play works. */
export function AppUpdates() {
  const { t } = useI18n();
  const { needRefresh: [needRefresh, setNeedRefresh], offlineReady: [offlineReady, setOfflineReady], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) { if (reg) setInterval(() => reg.update(), 60 * 60 * 1000); }, // check hourly
  });
  const show = needRefresh || offlineReady;
  const close = () => { setNeedRefresh(false); setOfflineReady(false); };
  return (
    <AnimatePresence>
      {show && (
        <motion.div role="status" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}
          className="fixed inset-x-3 bottom-4 z-[80] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-gold/40 bg-panel/95 p-4 shadow-2xl backdrop-blur-xl">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold">{needRefresh ? <RefreshCw size={18} /> : <WifiOff size={18} />}</span>
          <p className="flex-1 text-sm font-semibold">{needRefresh ? t('app.update') : t('app.offline')}</p>
          {needRefresh && <button className="btn btn-gold btn-sm" onClick={() => updateServiceWorker(true)}>{t('app.reload')}</button>}
          <button className="rounded-full p-1.5 text-mute hover:bg-white/10 hover:text-white" onClick={close} aria-label={t('common.close')}><X size={16} /></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
