import React, { useEffect } from 'react';

export default function Toast({ message, actionLabel, onAction, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 8000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  return (
    <div role="status" className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 rounded-2xl bg-slate-900 dark:bg-slate-100 px-4 py-3 text-xs font-medium text-white dark:text-slate-900 shadow-xl">
      <span>{message}</span>
      {actionLabel && (
        <button type="button" onClick={onAction} className="font-bold uppercase tracking-wider text-emerald-400 dark:text-emerald-700">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
