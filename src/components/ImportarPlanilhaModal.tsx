import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { NovaDemandaPayload, ResultadoImportacaoExcel } from '../types/demanda';
import { analisarPlanilhaExcel } from '../utils/excelParser';

interface Props {
  onFechar: () => void;
  onConfirmarImportacao: (
    demandas: NovaDemandaPayload[],
    onProgresso: (enviados: number, total: number) => void
  ) => Promise<number>;
}

export const ImportarPlanilhaModal: React.FC<Props> = ({
  onFechar,
  onConfirmarImportacao,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [analisando, setAnalisando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [progresso, setProgresso] = useState<{ enviados: number; total: number } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoImportacaoExcel | null>(null);
  const [mostrarErros, setMostrarErros] = useState(false);

  const processarArquivo = async (file: File) => {
    setErro(null);
    setResultado(null);

    if (!/\.(xlsx|xls)$/i.test(file.name)) {
      setErro('Selecione um arquivo Excel válido (.xlsx ou .xls).');
      return;
    }

    setAnalisando(true);
    try {
      const parsed = await analisarPlanilhaExcel(file);
      setResultado(parsed);
    } catch (err) {
      console.error(err);
      setErro('Não foi possível ler a planilha. Verifique se o arquivo não está corrompido ou protegido por senha.');
    } finally {
      setAnalisando(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processarArquivo(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) void processarArquivo(file);
  };

  const handleConfirmar = async () => {
    if (!resultado || resultado.demandas.length === 0) return;
    setImportando(true);
    setErro(null);
    setProgresso({ enviados: 0, total: resultado.demandas.length });

    try {
      await onConfirmarImportacao(resultado.demandas, (enviados, total) => {
        setProgresso({ enviados, total });
      });
      onFechar();
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : 'Ocorreu um erro ao gravar os registros importados.'
      );
      setImportando(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={() => !importando && onFechar()}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] bg-white border border-[#E2E8F0] rounded-2xl flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecalho */}
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Importador Inteligente de Planilha (.xlsx)
              </h2>
              <p className="text-xs text-slate-500">
                Lê múltiplas abas, padroniza bairros, corrige colunas invertidas e gera prévia antes
                de salvar
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={importando}
            onClick={onFechar}
            aria-label="Fechar importador"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {erro && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}

          {!resultado ? (
            <>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-[#1D4ED8] bg-[#F8FAFC] hover:bg-blue-50/40 rounded-xl p-10 text-center transition-colors cursor-pointer"
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-12 h-12 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center mx-auto mb-3 text-[#1D4ED8]">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="font-display text-sm font-semibold text-slate-900">
                  {analisando
                    ? 'Lendo abas e higienizando dados...'
                    : 'Clique para selecionar ou arraste sua planilha Excel (.xlsx)'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  O processamento inicial acontece localmente no seu navegador antes de enviar ao
                  banco
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2 text-xs text-slate-600">
                <p className="font-semibold text-slate-800">Abas reconhecidas automaticamente:</p>
                <p className="leading-relaxed">
                  <span className="font-mono text-slate-800">Podas </span>,{' '}
                  <span className="font-mono text-slate-800">Podas OK</span>,{' '}
                  <span className="font-mono text-slate-800">Meio fio</span>,{' '}
                  <span className="font-mono text-slate-800">Meio fio OK</span>,{' '}
                  <span className="font-mono text-slate-800">Tubulação</span>,{' '}
                  <span className="font-mono text-slate-800">Tubulaçõa OK</span>,{' '}
                  <span className="font-mono text-slate-800">Hidro Jato</span>,{' '}
                  <span className="font-mono text-slate-800">BOCA DE LOBO</span>,{' '}
                  <span className="font-mono text-slate-800">BOCA DE LOBO REFORMAINSTALAÇÃO</span>,{' '}
                  <span className="font-mono text-slate-800">BOCA DE LOBO OK</span>,{' '}
                  <span className="font-mono text-slate-800">TapaBuraco</span>,{' '}
                  <span className="font-mono text-slate-800">TapaBuraco ok</span> e{' '}
                  <span className="font-mono text-slate-800">Serviço Concluido</span> (com
                  inferência automática de categoria pela coluna PROBLEMA).
                </p>
              </div>
            </>
          ) : (
            <div className="space-y-5">
              {/* Resumo numerico da previa */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <span className="text-xs text-slate-500 block">Prontos para importar</span>
                  <span className="font-mono tabular-nums text-2xl font-bold text-[#1D4ED8]">
                    {resultado.demandas.length}
                  </span>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <span className="text-xs text-slate-500 block">Bairros higienizados</span>
                  <span className="font-mono tabular-nums text-2xl font-bold text-emerald-700">
                    {resultado.totalBairrosNormalizados}
                  </span>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <span className="text-xs text-slate-500 block">Data/Memo corrigidos</span>
                  <span className="font-mono tabular-nums text-2xl font-bold text-amber-700">
                    {resultado.totalInversoesCorrigidas}
                  </span>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <span className="text-xs text-slate-500 block">Linhas ignoradas</span>
                  <span className="font-mono tabular-nums text-2xl font-bold text-slate-700">
                    {resultado.erros.length}
                  </span>
                </div>
              </div>

              {/* Tabela de abas processadas */}
              <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    Arquivo: {resultado.nomeArquivo}
                  </span>
                  <button
                    type="button"
                    disabled={importando}
                    onClick={() => setResultado(null)}
                    className="text-[#1D4ED8] hover:underline font-medium cursor-pointer"
                  >
                    Escolher outro arquivo
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-slate-500">
                        <th className="py-2.5 px-4 font-semibold">Aba</th>
                        <th className="py-2.5 px-3 font-semibold">Categoria Destino</th>
                        <th className="py-2.5 px-3 font-semibold">Status</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Válidas</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Ignoradas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {resultado.resumoAbas.map((aba) => (
                        <tr key={aba.aba}>
                          <td className="py-2.5 px-4 font-mono font-medium text-slate-900">
                            {aba.aba}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">{aba.categoriaDestino}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={
                                aba.statusDestino === 'Concluído'
                                  ? 'text-emerald-700 font-medium'
                                  : 'text-slate-700 font-medium'
                              }
                            >
                              {aba.statusDestino}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {aba.validas}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500">
                            {aba.ignoradas}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Exemplos de higienizacao automatica de bairros */}
              {resultado.exemplosBairrosNormalizados.length > 0 && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Amostra de padronização automática de bairros
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-700">
                    {resultado.exemplosBairrosNormalizados.slice(0, 10).map((ex) => (
                      <span key={`${ex.original}-${ex.padronizado}`} className="inline-flex items-center gap-1.5">
                        <span className="line-through text-slate-400">{ex.original}</span>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <strong className="font-semibold text-slate-900">{ex.padronizado}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Abas nao mapeadas */}
              {resultado.abasIgnoradas.length > 0 && (
                <p className="text-xs text-slate-500">
                  Abas não reconhecidas (ignoradas):{' '}
                  <span className="font-mono text-slate-700">
                    {resultado.abasIgnoradas.join(', ')}
                  </span>
                </p>
              )}

              {/* Log recolhivel de linhas ignoradas */}
              {resultado.erros.length > 0 && (
                <div className="rounded-xl border border-[#E2E8F0] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setMostrarErros((v) => !v)}
                    className="w-full px-4 py-2.5 bg-[#F8FAFC] flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <span>Ver resumo das {resultado.erros.length} linha(s) ignorada(s)</span>
                    {mostrarErros ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                  {mostrarErros && (
                    <ul className="max-h-40 overflow-y-auto divide-y divide-[#E2E8F0] text-xs">
                      {resultado.erros.slice(0, 50).map((e, i) => (
                        <li key={`${e.aba}-${e.linha}-${i}`} className="px-4 py-2 text-slate-600">
                          <span className="font-mono font-semibold text-slate-800">
                            [{e.aba} · L{e.linha}]
                          </span>{' '}
                          {e.motivo}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Barra de progresso durante o envio em lote */}
              {importando && progresso && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                    <span>Salvando registros em lote...</span>
                    <span className="font-mono tabular-nums">
                      {progresso.enviados} / {progresso.total}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1D4ED8] transition-all"
                      style={{
                        width: `${Math.round((progresso.enviados / Math.max(1, progresso.total)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Rodape */}
        <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={importando}
            onClick={onFechar}
            className="h-10 px-4 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 disabled:opacity-50 cursor-pointer"
          >
            Cancelar
          </button>

          {resultado && (
            <button
              type="button"
              disabled={importando || resultado.demandas.length === 0}
              onClick={() => void handleConfirmar()}
              className="h-10 px-5 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {importando
                ? 'Importando...'
                : `Confirmar Importação (${resultado.demandas.length})`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
