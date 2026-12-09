import React from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FilterX,
  MessageSquareText,
  Plus,
  Search,
} from 'lucide-react';
import {
  CATEGORIAS_DEMANDA,
  Demanda,
  FiltrosDemanda,
  STATUS_DEMANDA,
} from '../types/demanda';
import { calcularDiasAberto, formatarDataBR, obterFaixaAtraso } from '../utils/atraso';

interface Props {
  demandasFiltradas: Demanda[];
  totalDemandas: number;
  bairrosDisponiveis: string[];
  filtros: FiltrosDemanda;
  onChangeFiltros: (novo: FiltrosDemanda) => void;
  onLimparFiltros: () => void;
  selecionadosIds: Set<string>;
  onToggleSelecao: (id: string) => void;
  onToggleSelecionarTodosVisiveis: () => void;
  onAbrirDetalhes: (demanda: Demanda) => void;
  onAbrirNovaDemanda: () => void;
  onAbrirImportar: () => void;
}

export const DemandasTable: React.FC<Props> = ({
  demandasFiltradas,
  totalDemandas,
  bairrosDisponiveis,
  filtros,
  onChangeFiltros,
  onLimparFiltros,
  selecionadosIds,
  onToggleSelecao,
  onToggleSelecionarTodosVisiveis,
  onAbrirDetalhes,
  onAbrirNovaDemanda,
  onAbrirImportar,
}) => {
  const temFiltroAtivo =
    filtros.busca.trim() !== '' ||
    filtros.categoria !== 'Todas' ||
    filtros.bairro !== 'Todos' ||
    filtros.status !== 'Todos' ||
    filtros.faixaAtraso !== 'todas';

  const todosVisiveisSelecionados =
    demandasFiltradas.length > 0 &&
    demandasFiltradas.every((d) => selecionadosIds.has(d.id));

  const renderBadgeAtraso = (demanda: Demanda) => {
    if (demanda.status === 'Concluído') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Concluído
        </span>
      );
    }

    const dias = calcularDiasAberto(demanda.dataPedido);
    const faixa = obterFaixaAtraso(demanda);

    if (faixa === 'vermelho') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-50 border border-red-200 text-red-700 text-xs font-medium whitespace-nowrap font-mono tabular-nums">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          {dias}d · Crítico
        </span>
      );
    }

    if (faixa === 'amarelo') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium whitespace-nowrap font-mono tabular-nums">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          {dias}d · Atenção
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium whitespace-nowrap font-mono tabular-nums">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        {dias}d · No prazo
      </span>
    );
  };

  const renderStatusTexto = (status: Demanda['status']) => {
    if (status === 'Concluído') {
      return <span className="text-xs font-semibold text-emerald-700">Concluído</span>;
    }
    if (status === 'Em Execução') {
      return <span className="text-xs font-semibold text-amber-700">Em Execução</span>;
    }
    return <span className="text-xs font-semibold text-slate-700">Pendente</span>;
  };

  return (
    <section
      aria-label="Lista de demandas urbanas"
      className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden"
    >
      {/* Barra de busca e filtros combinaveis */}
      <div className="p-4 sm:p-5 border-b border-[#E2E8F0] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Busca instantanea */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={filtros.busca}
              onChange={(e) => onChangeFiltros({ ...filtros, busca: e.target.value })}
              placeholder="Buscar por memorando, rua ou problema..."
              className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1D4ED8] transition-colors"
            />
          </div>

          {/* Filtros combinaveis */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <select
              aria-label="Filtrar por categoria"
              value={filtros.categoria}
              onChange={(e) =>
                onChangeFiltros({
                  ...filtros,
                  categoria: e.target.value as FiltrosDemanda['categoria'],
                })
              }
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="Todas">Todas categorias</option>
              {CATEGORIAS_DEMANDA.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por bairro"
              value={filtros.bairro}
              onChange={(e) => onChangeFiltros({ ...filtros, bairro: e.target.value })}
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="Todos">Todos bairros</option>
              {bairrosDisponiveis.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por status"
              value={filtros.status}
              onChange={(e) =>
                onChangeFiltros({
                  ...filtros,
                  status: e.target.value as FiltrosDemanda['status'],
                })
              }
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="Todos">Todos status</option>
              {STATUS_DEMANDA.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por faixa de atraso"
              value={filtros.faixaAtraso}
              onChange={(e) =>
                onChangeFiltros({
                  ...filtros,
                  faixaAtraso: e.target.value as FiltrosDemanda['faixaAtraso'],
                })
              }
              className="h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="todas">Qualquer prazo</option>
              <option value="verde">Verde (até 15 dias)</option>
              <option value="amarelo">Amarelo (16 a 60 dias)</option>
              <option value="vermelho">Vermelho (+60 dias)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-mono tabular-nums font-semibold text-slate-800">
              {demandasFiltradas.length}
            </span>
            <span>
              {demandasFiltradas.length === 1 ? 'demanda exibida' : 'demandas exibidas'} de{' '}
              <span className="font-mono tabular-nums">{totalDemandas}</span> no total
            </span>
            {selecionadosIds.size > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#1D4ED8]">
                  {selecionadosIds.size} selecionada(s) para OS
                </span>
              </>
            )}
          </div>

          {temFiltroAtivo && (
            <button
              type="button"
              onClick={onLimparFiltros}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-[#1D4ED8] transition-colors cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Estado vazio */}
      {demandasFiltradas.length === 0 ? (
        <div className="py-14 px-6 text-center">
          <p className="font-display text-base font-semibold text-slate-900 mb-1.5">
            {totalDemandas === 0
              ? 'Nenhuma demanda cadastrada ainda'
              : 'Nenhuma demanda encontrada para os filtros atuais'}
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            {totalDemandas === 0
              ? 'Cadastre o primeiro memorando manualmente ou importe sua planilha Excel multi-abas para padronizar os bairros automaticamente.'
              : 'Tente remover algum filtro ou alterar o termo de busca.'}
          </p>
          {totalDemandas === 0 ? (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onAbrirNovaDemanda}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Cadastrar Primeira Demanda
              </button>
              <button
                type="button"
                onClick={onAbrirImportar}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#1D4ED8]" />
                Importar Planilha (.xlsx)
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onLimparFiltros}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E2E8F0] hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
            >
              <FilterX className="w-4 h-4" />
              Limpar todos os filtros
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Tabela Desktop */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      aria-label="Selecionar todas as demandas visíveis"
                      checked={todosVisiveisSelecionados}
                      onChange={onToggleSelecionarTodosVisiveis}
                      className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8] cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-3 whitespace-nowrap">Memorando / Data</th>
                  <th className="py-3 px-3">Endereço e Bairro</th>
                  <th className="py-3 px-3">Categoria e Serviço</th>
                  <th className="py-3 px-3 whitespace-nowrap">Status</th>
                  <th className="py-3 px-3 whitespace-nowrap">Prazo / Alerta</th>
                  <th className="py-3 pl-3 pr-4 text-right whitespace-nowrap">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {demandasFiltradas.map((d) => {
                  const selecionada = selecionadosIds.has(d.id);
                  return (
                    <tr
                      key={d.id}
                      className={`transition-colors ${
                        selecionada ? 'bg-blue-50/50' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2 align-top">
                        <input
                          type="checkbox"
                          aria-label={`Selecionar memorando ${d.memorando}`}
                          checked={selecionada}
                          onChange={() => onToggleSelecao(d.id)}
                          className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8] cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div className="font-mono tabular-nums text-xs font-semibold text-slate-900">
                          {d.memorando}
                        </div>
                        <div className="font-mono tabular-nums text-xs text-slate-500 mt-0.5">
                          {formatarDataBR(d.dataPedido)}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top max-w-[260px]">
                        <div className="font-medium text-slate-900 leading-snug">{d.rua}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{d.bairro}</div>
                      </td>
                      <td className="py-3 px-3 align-top max-w-[280px]">
                        <div className="text-slate-800 leading-snug">{d.problema}</div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                          <span>{d.categoria}</span>
                          {d.observacoes.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-slate-600">
                                <MessageSquareText className="w-3 h-3" />
                                {d.observacoes.length}
                              </span>
                            </>
                          )}
                          {d.fotoConclusaoUrl && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-emerald-700">
                                <Camera className="w-3 h-3" />
                                Foto
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        {renderStatusTexto(d.status)}
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        {renderBadgeAtraso(d)}
                      </td>
                      <td className="py-3 pl-3 pr-4 align-top text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onAbrirDetalhes(d)}
                          className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 hover:border-slate-300 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                        >
                          Abrir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Lista Mobile para visualizacao Admin em telas estreitas */}
          <div className="md:hidden divide-y divide-[#E2E8F0]">
            {demandasFiltradas.map((d) => {
              const selecionada = selecionadosIds.has(d.id);
              return (
                <div
                  key={d.id}
                  className={`p-4 flex items-start gap-3 ${selecionada ? 'bg-blue-50/50' : ''}`}
                >
                  <input
                    type="checkbox"
                    aria-label={`Selecionar memorando ${d.memorando}`}
                    checked={selecionada}
                    onChange={() => onToggleSelecao(d.id)}
                    className="w-5 h-5 mt-0.5 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <div className="flex-1 min-w-0" onClick={() => onAbrirDetalhes(d)}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono tabular-nums text-xs font-semibold text-slate-900">
                        {d.memorando}
                      </span>
                      {renderBadgeAtraso(d)}
                    </div>
                    <p className="text-sm font-semibold text-slate-900 leading-snug">{d.rua}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{d.problema}</p>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-2">
                      <span>{d.bairro}</span>
                      <span aria-hidden="true">·</span>
                      <span>{d.categoria}</span>
                      <span aria-hidden="true">·</span>
                      {renderStatusTexto(d.status)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
