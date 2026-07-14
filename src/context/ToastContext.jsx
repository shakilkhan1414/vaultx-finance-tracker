import { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCheck, FiAlertTriangle, FiInfo, FiRotateCcw, FiX } from 'react-icons/fi';
import { v4 as uuidv4 } from 'uuid';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ message, type = 'info', duration = 3000, action }) => {
      const id = uuidv4();
      const toast = { id, message, type, action };
      setToasts((prev) => [...prev, toast]);
      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }
      return id;
    },
    []
  );

  const success = useCallback((message, opts) => showToast({ ...opts, message, type: 'success' }), [showToast]);
  const error = useCallback((message, opts) => showToast({ ...opts, message, type: 'error' }), [showToast]);
  const info = useCallback((message, opts) => showToast({ ...opts, message, type: 'info' }), [showToast]);

  const config = {
    success: { icon: FiCheck, color: '#00ff88', bg: 'rgba(0, 255, 136, 0.08)', border: 'rgba(0, 255, 136, 0.25)' },
    error: { icon: FiAlertTriangle, color: '#ff6b6b', bg: 'rgba(255, 107, 107, 0.08)', border: 'rgba(255, 107, 107, 0.25)' },
    info: { icon: FiInfo, color: '#00f0ff', bg: 'rgba(0, 240, 255, 0.08)', border: 'rgba(0, 240, 255, 0.25)' },
  };

  return (
    <ToastContext.Provider value={{ showToast, success, error, info, dismiss }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[2000] flex flex-col gap-2 max-w-[360px] max-md:left-3 max-md:right-3 max-md:bottom-3">
        <AnimatePresence>
          {toasts.map((t) => {
            const c = config[t.type];
            const Icon = c.icon;
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 80, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                className="rounded-xl p-3 pl-4 backdrop-blur-md shadow-[0_10px_30px_rgba(0,0,0,0.4)] flex items-center gap-3"
                style={{ background: c.bg, border: `1px solid ${c.border}` }}
              >
                <Icon style={{ color: c.color }} className="text-[1.05rem] shrink-0" />
                <span className="text-text-primary text-[0.85rem] font-medium flex-1">{t.message}</span>
                {t.action && (
                  <button
                    className="flex items-center gap-1.5 py-1 px-2.5 rounded-lg text-[0.78rem] font-semibold transition-all duration-200"
                    style={{ background: `${c.color}18`, color: c.color }}
                    onClick={() => {
                      t.action.onClick();
                      dismiss(t.id);
                    }}
                  >
                    <FiRotateCcw className="text-[0.78rem]" /> {t.action.label}
                  </button>
                )}
                <button
                  className="w-6 h-6 flex items-center justify-center rounded-md text-text-muted hover:text-text-primary transition-colors duration-150"
                  onClick={() => dismiss(t.id)}
                >
                  <FiX className="text-[0.85rem]" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
