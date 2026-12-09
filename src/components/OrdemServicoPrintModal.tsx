import React from 'react';
import { Copy, Printer, X } from 'lucide-react';
import { Demanda } from '../types/demanda';
import { calcularDiasAberto, formatarDataBR, hojeISO } from '../utils/atraso';

interface Props {
  demandas: Demanda[];
  responsavelEmissao: string;
  onCopiarWhatsApp: () => void;
  onFechar: () => void;
}

export const OrdemServicoPrintModal: React.FC<Props> = ({
  demandas,
  responsavelEmissao,
  onCopiarWhatsApp,
  onFechar,
}) => {
  const bairros = Array.from(new Set(demandas.map((d) => d.bairro)));
  const categorias = Array.from(new Set(demandas.map((d) => d.categoria)));
  const numeroOS = `OS-${hojeISO().replace(/-/g, '')}-${String(demandas.length).padStart(2, '0')}`;

  const handleImprimir = () => {
    window.print();
  };

  return (
    <>
      {/* Visualizacao em modal na tela */}
      <div
        className="no-print fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
        onClick={onFechar}
      >
        <div
          className="w-full max-w-4xl max-h-[92vh] bg-white border border-[#E2E8F0] rounded-2xl flex flex-col overflow-hidden shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Barra de acoes do modal */}
          <div className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Pré-visualização da Ordem de Serviço (A4)
              </h2>
              <p className="text-xs text-slate-500">
                {demandas.length} {demandas.length === 1 ? 'item selecionado' : 'itens selecionados'} ·{' '}
                {bairros.join(', ')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCopiarWhatsApp}
                className="h-9 px-3.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-4 h-4 text-emerald-600" />
                Copiar WhatsApp
              </button>
              <button
                type="button"
                onClick={handleImprimir}
                className="h-9 px-4 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Imprimir / Salvar PDF
              </button>
              <button
                type="button"
                onClick={onFechar}
                aria-label="Fechar pré-visualização"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Folha A4 simulada na tela */}
          <div className="flex-1 overflow-y-auto p-6 bg-slate-100">
            <div className="max-w-[794px] mx-auto bg-white border border-slate-200 shadow-sm p-8">
              <ConteudoFolhaA4
                demandas={demandas}
                bairros={bairros}
                categorias={categorias}
                numeroOS={numeroOS}
                responsavelEmissao={responsavelEmissao}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Camada limpa exclusiva para impressao real em folha A4 */}
      <div className="hidden print-only bg-white p-0 text-black">
        <ConteudoFolhaA4
          demandas={demandas}
          bairros={bairros}
          categorias={categorias}
          numeroOS={numeroOS}
          responsavelEmissao={responsavelEmissao}
        />
      </div>
    </>
  );
};

interface FolhaProps {
  demandas: Demanda[];
  bairros: string[];
  categorias: string[];
  numeroOS: string;
  responsavelEmissao: string;
}

const ConteudoFolhaA4: React.FC<FolhaProps> = ({
  demandas,
  bairros,
  categorias,
  numeroOS,
  responsavelEmissao,
}) => {
  return (
    <div className="text-slate-900 space-y-6">
      {/* Cabecalho institucional */}
      <div className="border-b-2 border-slate-900 pb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-slate-600">
            SECRETARIA DE OBRAS E SERVIÇOS URBANOS
          </p>
          <h1 className="font-display text-xl font-bold text-slate-950 mt-0.5">
            ORDEM DE SERVIÇO — ROTEIRO DE MANUTENÇÃO
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Emitido por: <strong className="font-semibold text-slate-900">{responsavelEmissao}</strong>
          </p>
        </div>

        <div className="text-right font-mono text-xs shrink-0">
          <div className="font-bold text-slate-950">{numeroOS}</div>
          <div className="text-slate-600 mt-0.5">Data: {formatarDataBR(hojeISO())}</div>
          <div className="text-slate-600 mt-0.5">Itens: {demandas.length}</div>
        </div>
      </div>

      {/* Resumo de escopo */}
      <div className="grid grid-cols-2 gap-4 text-xs border border-slate-300 rounded-lg p-3">
        <div>
          <span className="text-slate-500 block">Bairro(s) do Roteiro</span>
          <span className="font-semibold text-slate-900">{bairros.join(', ')}</span>
        </div>
        <div>
          <span className="text-slate-500 block">Frente(s) de Serviço</span>
          <span className="font-semibold text-slate-900">{categorias.join(', ')}</span>
        </div>
      </div>

      {/* Tabela dos servicos selecionados */}
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100 border-y border-slate-400 text-left font-semibold text-slate-900">
            <th className="py-2 px-2 w-8 text-center">#</th>
            <th className="py-2 px-2 whitespace-nowrap">Memorando</th>
            <th className="py-2 px-2">Rua / Bairro</th>
            <th className="py-2 px-2">Categoria</th>
            <th className="py-2 px-2">Serviço / Problema</th>
            <th className="py-2 px-2 text-center w-16">OK</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-300">
          {demandas.map((d, index) => (
            <tr key={d.id} className="print-break-inside-avoid">
              <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-600 align-top">
                {index + 1}
              </td>
              <td className="py-2.5 px-2 font-mono tabular-nums align-top whitespace-nowrap">
                <div className="font-semibold text-slate-900">{d.memorando}</div>
                <div className="text-[10px] text-slate-500">
                  {formatarDataBR(d.dataPedido)} ({calcularDiasAberto(d.dataPedido)}d)
                </div>
              </td>
              <td className="py-2.5 px-2 align-top">
                <div className="font-semibold text-slate-900">{d.rua}</div>
                <div className="text-[11px] text-slate-600">{d.bairro}</div>
              </td>
              <td className="py-2.5 px-2 align-top whitespace-nowrap text-slate-700">
                {d.categoria}
              </td>
              <td className="py-2.5 px-2 align-top text-slate-800">{d.problema}</td>
              <td className="py-2.5 px-2 align-top text-center">
                <span className="inline-block w-4 h-4 border border-slate-700 rounded-xs mt-0.5" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Espaco para anotacoes de campo */}
      <div className="border border-slate-300 rounded-lg p-3 print-break-inside-avoid">
        <p className="text-[11px] font-semibold text-slate-700 mb-6">
          Observações da Equipe / Materiais Utilizados:
        </p>
        <div className="border-b border-dotted border-slate-400 h-5" />
        <div className="border-b border-dotted border-slate-400 h-6" />
      </div>

      {/* Assinaturas */}
      <div className="grid grid-cols-2 gap-10 pt-10 print-break-inside-avoid text-xs">
        <div className="text-center">
          <div className="border-t border-slate-800 pt-2 font-medium text-slate-900">
            Responsável pela Equipe de Campo
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Nome / Matrícula / Data da Execução</p>
        </div>
        <div className="text-center">
          <div className="border-t border-slate-800 pt-2 font-medium text-slate-900">
            Coordenação de Manutenção Urbana
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Visto de Conferência</p>
        </div>
      </div>
    </div>
  );
};
