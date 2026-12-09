import { createContext, useCallback, useContext, useState } from 'react';
import { useI18n } from './i18n.jsx';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';

const ToastCtx = createContext(() => {});
const icons = { success: CheckCircle2, error: AlertTriangle, info: Info };

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const { srv } = useI18n();
  const push = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, message, type }]);
    setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), 3600);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-5 left-1/2 z-[70] flex -translate-x-1/2 flex-col items-center gap-2" role="status" aria-live="polite">
        <AnimatePresence>
          {items.map(({ id, message, type }) => {
            const Icon = icons[type];
            return (
              <motion.div key={id} initial={{ opacity: 0, y: 20, scale: .95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: .95 }}
                className={`flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold shadow-2xl backdrop-blur ${type === 'error' ? 'border-red-500/40 bg-red-950/90 text-red-100' : 'border-white/10 bg-panel/95 text-white'}`}>
                <Icon size={16} className={type === 'error' ? 'text-red-400' : type === 'success' ? 'text-mint' : 'text-gold'} />{srv(message)}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);
