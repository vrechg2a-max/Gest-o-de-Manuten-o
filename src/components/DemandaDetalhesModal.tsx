import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquarePlus,
  Pencil,
  Send,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { Demanda, STATUS_DEMANDA, StatusDemanda } from '../types/demanda';
import {
  calcularDiasAberto,
  formatarDataBR,
  formatarDataHoraBR,
  obterFaixaAtraso,
} from '../utils/atraso';
import { gerarUrlGoogleMaps } from '../utils/ordemServico';

interface Props {
  demanda: Demanda;
  podeEditar: boolean;
  onFechar: () => void;
  onAlterarStatus: (id: string, novoStatus: StatusDemanda) => Promise<void>;
  onAdicionarObservacao: (id: string, texto: string) => Promise<void>;
  onEditar: (demanda: Demanda) => void;
  onExcluir: (id: string) => Promise<void>;
}

export const DemandaDetalhesModal: React.FC<Props> = ({
  demanda,
  podeEditar,
  onFechar,
  onAlterarStatus,
  onAdicionarObservacao,
  onEditar,
  onExcluir,
}) => {
  const [novaObs, setNovaObs] = useState('');
  const [salvandoObs, setSalvandoObs] = useState(false);
  const [salvandoStatus, setSalvandoStatus] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  const diasAberto = calcularDiasAberto(demanda.dataPedido);
  const faixa = obterFaixaAtraso(demanda);

  const handleSubmitObs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaObs.trim()) return;
    setSalvandoObs(true);
    try {
      await onAdicionarObservacao(demanda.id, novaObs.trim());
      setNovaObs('');
    } finally {
      setSalvandoObs(false);
    }
  };

  const handleMudarStatus = async (novoStatus: StatusDemanda) => {
    if (novoStatus === demanda.status) return;
    setSalvandoStatus(true);
    try {
      await onAlterarStatus(demanda.id, novoStatus);
    } finally {
      setSalvandoStatus(false);
    }
  };

  const handleConfirmarExclusao = async () => {
    setExcluindo(true);
    try {
      await onExcluir(demanda.id);
      onFechar();
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onFechar}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] bg-white border border-[#E2E8F0] rounded-2xl flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecalho */}
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
              <span className="font-mono font-semibold text-slate-900">
                Memorando {demanda.memorando}
              </span>
              <span aria-hidden="true">·</span>
              <span>{demanda.categoria}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <Calendar className="w-3.5 h-3.5" />
                {formatarDataBR(demanda.dataPedido)}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
              {demanda.rua}
            </h2>
            <p className="text-sm text-slate-600">{demanda.bairro}</p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar detalhes"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conteudo rolavel */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Situacao + Prazo + Google Maps */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#E2E8F0]">
            <div className="flex flex-wrap items-center gap-2">
              {STATUS_DEMANDA.map((st) => {
                const ativo = demanda.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={salvandoStatus}
                    onClick={() => void handleMudarStatus(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      ativo
                        ? st === 'Concluído'
                          ? 'bg-emerald-600 text-white'
                          : st === 'Em Execução'
                            ? 'bg-amber-600 text-white'
                            : 'bg-[#1D4ED8] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              {faixa && (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono font-semibold tabular-nums ${
                    faixa === 'vermelho'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : faixa === 'amarelo'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {faixa === 'vermelho' ? (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  ) : faixa === 'amarelo' ? (
                    <Clock className="w-3.5 h-3.5" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  {diasAberto} {diasAberto === 1 ? 'dia' : 'dias'} em aberto
                </span>
              )}

              <a
                href={gerarUrlGoogleMaps(demanda.rua, demanda.bairro)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Maps
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            </div>
          </div>

          {/* Descricao do problema */}
          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Descrição do Serviço</h3>
            <p className="text-sm text-slate-900 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 leading-relaxed">
              {demanda.problema}
            </p>
          </div>

          {/* Informacoes e Foto de Conclusao */}
          {demanda.status === 'Concluído' && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <UserCheck className="w-4 h-4 text-emerald-700" />
                  Concluído por {demanda.concluidoPor || 'Equipe'}
                </span>
                <span className="font-mono tabular-nums text-emerald-800">
                  {formatarDataHoraBR(demanda.dataConclusao)}
                </span>
              </div>

              {demanda.fotoConclusaoUrl ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-900">
                    <Camera className="w-3.5 h-3.5" />
                    Foto comprobatória da execução
                  </div>
                  <a
                    href={demanda.fotoConclusaoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block overflow-hidden rounded-lg border border-emerald-200 bg-white"
                  >
                    <img
                      src={demanda.fotoConclusaoUrl}
                      alt={`Foto de conclusão — ${demanda.rua}`}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-80 object-contain bg-slate-950/5"
                    />
                  </a>
                </div>
              ) : (
                <p className="text-xs text-emerald-800/80">
                  Nenhuma foto comprobatória foi anexada nesta conclusão.
                </p>
              )}
            </div>
          )}

          {/* Log de Observacoes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-500">
                Log de Observações e Histórico ({demanda.observacoes.length})
              </h3>
            </div>

            {demanda.observacoes.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                Nenhuma observação registrada. Use o campo abaixo para anotar falta de material,
                reagendamento ou retorno de cobrança.
              </p>
            ) : (
              <div className="space-y-2.5">
                {demanda.observacoes.map((obs, index) => (
                  <div
                    key={`${obs.data}-${index}`}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5"
                  >
                    <p className="text-sm text-slate-800 leading-snug">{obs.texto}</p>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1.5">
                      <span className="font-medium text-slate-700">{obs.autor}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatarDataHoraBR(obs.data)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmitObs} className="flex items-center gap-2 pt-1">
              <div className="relative flex-1">
                <MessageSquarePlus className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={novaObs}
                  onChange={(e) => setNovaObs(e.target.value)}
                  placeholder="Adicionar nota (ex: aguardando tubo 400mm, cobrado novamente)..."
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E2E8F0] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1D4ED8]"
                />
              </div>
              <button
                type="submit"
                disabled={salvandoObs || !novaObs.trim()}
                className="h-10 px-4 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Registrar
              </button>
            </form>
          </div>
        </div>

        {/* Rodape de acoes administrativas */}
        {podeEditar && (
          <div className="px-6 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3">
            {confirmandoExclusao ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-red-700">
                  Confirmar exclusão permanente?
                </span>
                <button
                  type="button"
                  disabled={excluindo}
                  onClick={() => void handleConfirmarExclusao()}
                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {excluindo ? 'Excluindo...' : 'Sim, excluir'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmandoExclusao(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmandoExclusao(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Excluir demanda
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onFechar();
                onEditar(demanda);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar dados
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
