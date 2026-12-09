import React from 'react';
import { Copy, Printer, X } from 'lucide-react';

interface Props {
  quantidade: number;
  onImprimirOS: () => void;
  onCopiarWhatsApp: () => void;
  onLimparSelecao: () => void;
}

export const OrdemServicoBar: React.FC<Props> = ({
  quantidade,
  onImprimirOS,
  onCopiarWhatsApp,
  onLimparSelecao,
}) => {
  if (quantidade === 0) return null;

  return (
    <div className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-2rem)] max-w-2xl">
      <div className="bg-slate-900 text-white rounded-2xl px-4 py-3 shadow-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="font-mono tabular-nums text-sm font-semibold bg-[#1D4ED8] text-white px-2.5 py-1 rounded-lg">
            {quantidade}
          </span>
          <span className="text-xs sm:text-sm font-medium text-slate-100">
            {quantidade === 1 ? 'demanda selecionada' : 'demandas selecionadas'} para roteiro
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onCopiarWhatsApp}
            className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Copy className="w-4 h-4 shrink-0" />
            Copiar para WhatsApp
          </button>

          <button
            type="button"
            onClick={onImprimirOS}
            className="h-9 px-3.5 rounded-lg bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" />
            Imprimir Ordem de Serviço
          </button>

          <button
            type="button"
            onClick={onLimparSelecao}
            aria-label="Limpar seleção"
            title="Limpar seleção"
            className="h-9 w-9 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
