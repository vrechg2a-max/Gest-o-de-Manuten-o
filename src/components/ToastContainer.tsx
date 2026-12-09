import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  tipo: 'sucesso' | 'erro' | 'info';
  mensagem: string;
}

interface Props {
  toasts: ToastItem[];
  onRemover: (id: string) => void;
}

export const ToastContainer: React.FC<Props> = ({ toasts, onRemover }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print fixed top-4 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tipo === 'sucesso' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : toast.tipo === 'erro' ? (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#1D4ED8] shrink-0" />
          );

        return (
          <div
            key={toast.id}
            className="flex items-start gap-3 bg-white border border-[#E2E8F0] rounded-xl px-4 py-3 shadow-md text-sm text-slate-800"
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 leading-snug">{toast.mensagem}</p>
            <button
              type="button"
              onClick={() => onRemover(toast.id)}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition-colors"
              aria-label="Fechar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
