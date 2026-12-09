import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Wrench } from 'lucide-react';
import {
  CATEGORIAS_DEMANDA,
  CategoriaDemanda,
  Demanda,
  FiltrosDemanda,
} from '../types/demanda';
import { calcularDiasAberto } from '../utils/atraso';

interface Props {
  demandas: Demanda[];
  filtros: FiltrosDemanda;
  onFiltrarCategoria: (categoria: CategoriaDemanda | 'Todas') => void;
  onFiltrarBairro: (bairro: string) => void;
  onFiltrarStatusRapido: (
    status: FiltrosDemanda['status'],
    faixaAtraso?: FiltrosDemanda['faixaAtraso']
  ) => void;
}

export const DashboardAdmin: React.FC<Props> = ({
  demandas,
  filtros,
  onFiltrarCategoria,
  onFiltrarBairro,
  onFiltrarStatusRapido,
}) => {
  const metricas = useMemo(() => {
    let pendentes = 0;
    let emExecucao = 0;
    let concluidos = 0;
    let atrasadosCriticos = 0;

    const pendentesPorCategoria = new Map<CategoriaDemanda, number>();
    CATEGORIAS_DEMANDA.forEach((cat) => pendentesPorCategoria.set(cat, 0));

    const pendentesPorBairro = new Map<string, number>();

    for (const d of demandas) {
      if (d.status === 'Pendente') {
        pendentes++;
        pendentesPorCategoria.set(d.categoria, (pendentesPorCategoria.get(d.categoria) ?? 0) + 1);
        pendentesPorBairro.set(d.bairro, (pendentesPorBairro.get(d.bairro) ?? 0) + 1);
      } else if (d.status === 'Em Execução') {
        emExecucao++;
        pendentesPorBairro.set(d.bairro, (pendentesPorBairro.get(d.bairro) ?? 0) + 1);
      } else {
        concluidos++;
      }

      if (d.status !== 'Concluído' && calcularDiasAberto(d.dataPedido) > 60) {
        atrasadosCriticos++;
      }
    }

    const topBairros = Array.from(pendentesPorBairro.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const maxBairro = topBairros[0]?.[1] ?? 1;

    return {
      pendentes,
      emExecucao,
      concluidos,
      atrasadosCriticos,
      pendentesPorCategoria,
      topBairros,
      maxBairro,
    };
  }, [demandas]);

  const kpis = [
    {
      titulo: 'Pendentes',
      valor: metricas.pendentes,
      detalhe: 'Aguardando início',
      icone: Clock,
      corIcone: 'text-[#1D4ED8] bg-blue-50',
      ativo: filtros.status === 'Pendente' && filtros.faixaAtraso === 'todas',
      onClick: () =>
        onFiltrarStatusRapido(
          filtros.status === 'Pendente' && filtros.faixaAtraso === 'todas' ? 'Todos' : 'Pendente',
          'todas'
        ),
    },
    {
      titulo: 'Em Execução',
      valor: metricas.emExecucao,
      detalhe: 'Equipes em atendimento',
      icone: Wrench,
      corIcone: 'text-amber-700 bg-amber-50',
      ativo: filtros.status === 'Em Execução',
      onClick: () =>
        onFiltrarStatusRapido(
          filtros.status === 'Em Execução' ? 'Todos' : 'Em Execução',
          'todas'
        ),
    },
    {
      titulo: 'Concluídos',
      valor: metricas.concluidos,
      detalhe: 'Finalizados e baixados',
      icone: CheckCircle2,
      corIcone: 'text-emerald-700 bg-emerald-50',
      ativo: filtros.status === 'Concluído',
      onClick: () =>
        onFiltrarStatusRapido(
          filtros.status === 'Concluído' ? 'Todos' : 'Concluído',
          'todas'
        ),
    },
    {
      titulo: 'Atrasados Críticos',
      valor: metricas.atrasadosCriticos,
      detalhe: 'Mais de 60 dias em aberto',
      icone: AlertTriangle,
      corIcone: 'text-red-700 bg-red-50',
      ativo: filtros.faixaAtraso === 'vermelho',
      onClick: () =>
        onFiltrarStatusRapido(
          'Todos',
          filtros.faixaAtraso === 'vermelho' ? 'todas' : 'vermelho'
        ),
    },
  ];

  return (
    <section aria-label="Resumo operacional" className="space-y-6">
      {/* Faixa de 4 KPIs principais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icone;
          return (
            <button
              key={kpi.titulo}
              type="button"
              onClick={kpi.onClick}
              className={`text-left bg-white rounded-xl p-5 border transition-colors cursor-pointer ${
                kpi.ativo
                  ? 'border-[#1D4ED8] ring-2 ring-blue-100'
                  : 'border-[#E2E8F0] hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-slate-600">{kpi.titulo}</span>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${kpi.corIcone}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-slate-900">
                {kpi.valor}
              </div>
              <p className="text-xs text-slate-500 mt-1">{kpi.detalhe}</p>
            </button>
          );
        })}
      </div>

      {/* Blocos secundarios: Pendentes por Categoria + Ranking Top 5 Bairros */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Pendentes por Categoria (clicavel) */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Pendentes por Categoria
              </h2>
              <p className="text-xs text-slate-500">
                Clique em uma frente de trabalho para filtrar a lista abaixo
              </p>
            </div>
            {filtros.categoria !== 'Todas' && (
              <button
                type="button"
                onClick={() => onFiltrarCategoria('Todas')}
                className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap cursor-pointer"
              >
                Limpar categoria
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 flex-1">
            {CATEGORIAS_DEMANDA.map((cat) => {
              const qtd = metricas.pendentesPorCategoria.get(cat) ?? 0;
              const selecionada = filtros.categoria === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onFiltrarCategoria(selecionada ? 'Todas' : cat)}
                  className={`flex flex-col justify-between p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    selecionada
                      ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className={`text-xs font-medium leading-tight ${
                      selecionada ? 'text-blue-100' : 'text-slate-600'
                    }`}
                  >
                    {cat}
                  </span>
                  <span
                    className={`font-mono tabular-nums text-xl font-semibold mt-2 ${
                      selecionada ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {qtd}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ranking Top 5 Bairros */}
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Top 5 Bairros com Demandas em Aberto
              </h2>
              <p className="text-xs text-slate-500">
                Pendentes e em execução por bairro padronizado
              </p>
            </div>
            {filtros.bairro !== 'Todos' && (
              <button
                type="button"
                onClick={() => onFiltrarBairro('Todos')}
                className="text-xs font-medium text-[#1D4ED8] hover:underline whitespace-nowrap cursor-pointer"
              >
                Limpar bairro
              </button>
            )}
          </div>

          {metricas.topBairros.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500 py-6">
              Nenhuma demanda em aberto registrada ainda.
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {metricas.topBairros.map(([bairro, qtd], idx) => {
                const pct = Math.max(8, Math.round((qtd / metricas.maxBairro) * 100));
                const ativo = filtros.bairro === bairro;
                return (
                  <button
                    key={bairro}
                    type="button"
                    onClick={() => onFiltrarBairro(ativo ? 'Todos' : bairro)}
                    className={`w-full text-left rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer ${
                      ativo ? 'bg-blue-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1">
                      <span className="font-medium text-slate-800 truncate">
                        <span className="font-mono text-slate-400 mr-1.5">0{idx + 1}.</span>
                        {bairro}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                        {qtd}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          ativo ? 'bg-[#1D4ED8]' : 'bg-blue-600/80'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
