import React from 'react';

export interface ToastItem {
  id: string;
  message: string;
  type?: 'info' | 'error' | 'warning' | 'success';
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="fixed top-4 end-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          onClick={() => onDismiss(toast.id)}
          className={`pointer-events-auto cursor-pointer glass-card rounded-xl px-4 py-3 text-sm font-medium shadow-xl flex items-center justify-between gap-3 border-s-4 animate-[fadeIn_0.2s_ease-out] ${
            toast.type === 'error'
              ? 'border-s-rose-500 text-rose-400'
              : toast.type === 'warning'
              ? 'border-s-amber-500 text-amber-300'
              : 'border-s-accent'
          }`}
        >
          <span>{toast.message}</span>
          <span className="text-xs opacity-60">✕</span>
        </div>
      ))}
    </div>
  );
};
