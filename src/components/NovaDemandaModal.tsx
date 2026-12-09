import React, { useMemo, useState } from 'react';
import { Check, Save, Sparkles, X } from 'lucide-react';
import {
  CATEGORIAS_DEMANDA,
  CategoriaDemanda,
  Demanda,
  NovaDemandaPayload,
  STATUS_DEMANDA,
  StatusDemanda,
} from '../types/demanda';
import { hojeISO } from '../utils/atraso';
import { normalizarBairro, removerAcentos } from '../utils/normalizacao';

interface Props {
  demandaEdicao?: Demanda | null;
  bairrosDisponiveis: string[];
  autorNome: string;
  onFechar: () => void;
  onSalvar: (payload: NovaDemandaPayload, idEdicao?: string) => Promise<void>;
}

export const NovaDemandaModal: React.FC<Props> = ({
  demandaEdicao,
  bairrosDisponiveis,
  autorNome,
  onFechar,
  onSalvar,
}) => {
  const [memorando, setMemorando] = useState(demandaEdicao?.memorando ?? '');
  const [dataPedido, setDataPedido] = useState(demandaEdicao?.dataPedido ?? hojeISO());
  const [rua, setRua] = useState(demandaEdicao?.rua ?? '');
  const [bairro, setBairro] = useState(demandaEdicao?.bairro ?? '');
  const [categoria, setCategoria] = useState<CategoriaDemanda>(
    demandaEdicao?.categoria ?? 'Podas e Limpeza'
  );
  const [problema, setProblema] = useState(demandaEdicao?.problema ?? '');
  const [status, setStatus] = useState<StatusDemanda>(demandaEdicao?.status ?? 'Pendente');
  const [observacaoInicial, setObservacaoInicial] = useState('');
  const [mostrarSugestoes, setMostrarSugestoes] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const sugestoesBairro = useMemo(() => {
    const termo = removerAcentos(bairro).toLowerCase().trim();
    if (!termo) return bairrosDisponiveis.slice(0, 8);
    return bairrosDisponiveis
      .filter((b) => removerAcentos(b).toLowerCase().includes(termo))
      .slice(0, 8);
  }, [bairro, bairrosDisponiveis]);

  const bairroNormalizadoPreview = useMemo(() => {
    if (!bairro.trim()) return '';
    return normalizarBairro(bairro);
  }, [bairro]);

  const mostraraPadronizacao =
    bairro.trim().length > 0 &&
    bairroNormalizadoPreview !== bairro.trim() &&
    bairroNormalizadoPreview !== 'Não Informado';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!rua.trim()) {
      setErro('Informe o nome da rua ou endereço.');
      return;
    }
    if (!bairro.trim()) {
      setErro('Informe o bairro.');
      return;
    }
    if (!problema.trim()) {
      setErro('Descreva o problema ou serviço solicitado.');
      return;
    }

    setSalvando(true);
    try {
      const obsExistentes = demandaEdicao?.observacoes ?? [];
      const obsAtualizadas =
        !demandaEdicao && observacaoInicial.trim()
          ? [
              ...obsExistentes,
              {
                texto: observacaoInicial.trim(),
                autor: autorNome,
                data: new Date().toISOString(),
              },
            ]
          : obsExistentes;

      const payload: NovaDemandaPayload = {
        memorando: memorando.trim() || 'S/N',
        dataPedido: dataPedido || hojeISO(),
        rua: rua.trim(),
        bairro: normalizarBairro(bairro),
        categoria,
        problema: problema.trim(),
        status,
        observacoes: obsAtualizadas,
        fotoConclusaoUrl: demandaEdicao?.fotoConclusaoUrl ?? null,
        dataConclusao:
          status === 'Concluído'
            ? demandaEdicao?.dataConclusao ?? new Date().toISOString()
            : null,
        concluidoPor:
          status === 'Concluído' ? demandaEdicao?.concluidoPor ?? autorNome : null,
      };

      await onSalvar(payload, demandaEdicao?.id);
      onFechar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar demanda.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onFechar}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] bg-white border border-[#E2E8F0] rounded-2xl flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {demandaEdicao ? 'Editar Demanda' : 'Cadastrar Nova Demanda'}
            </h2>
            <p className="text-xs text-slate-500">
              Bairros novos são padronizados e adicionados automaticamente ao autocomplete
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar formulário"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {erro && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {erro}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Memorando / Protocolo
              </label>
              <input
                type="text"
                value={memorando}
                onChange={(e) => setMemorando(e.target.value)}
                placeholder="Ex: 5.329/2026"
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Data do Pedido
              </label>
              <input
                type="date"
                value={dataPedido}
                onChange={(e) => setDataPedido(e.target.value)}
                required
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Categoria
              </label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as CategoriaDemanda)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
              >
                {CATEGORIAS_DEMANDA.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as StatusDemanda)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
              >
                {STATUS_DEMANDA.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Rua / Endereço Completo
            </label>
            <input
              type="text"
              value={rua}
              onChange={(e) => setRua(e.target.value)}
              required
              placeholder="Ex: Rua 2.500, próximo ao nº 420"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1D4ED8]"
            />
          </div>

          {/* Autocomplete inteligente de Bairro */}
          <div className="relative">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Bairro (Autocomplete dinâmico)
            </label>
            <input
              type="text"
              value={bairro}
              onChange={(e) => {
                setBairro(e.target.value);
                setMostrarSugestoes(true);
              }}
              onFocus={() => setMostrarSugestoes(true)}
              onBlur={() => window.setTimeout(() => setMostrarSugestoes(false), 150)}
              required
              placeholder="Digite para buscar ou cadastrar um bairro..."
              className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1D4ED8]"
            />

            {mostrarSugestoes && sugestoesBairro.length > 0 && (
              <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-20 bg-white border border-[#E2E8F0] rounded-lg shadow-lg max-h-48 overflow-y-auto py-1">
                {sugestoesBairro.map((sugestao) => (
                  <button
                    key={sugestao}
                    type="button"
                    onMouseDown={() => {
                      setBairro(sugestao);
                      setMostrarSugestoes(false);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-slate-800 hover:bg-blue-50 hover:text-[#1D4ED8] flex items-center justify-between cursor-pointer"
                  >
                    <span>{sugestao}</span>
                    {normalizarBairro(bairro) === sugestao && (
                      <Check className="w-4 h-4 text-[#1D4ED8]" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {mostraraPadronizacao && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-[#1D4ED8]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                Será padronizado automaticamente como{' '}
                <strong className="font-semibold">{bairroNormalizadoPreview}</strong>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Descrição do Problema / Serviço
            </label>
            <textarea
              rows={3}
              value={problema}
              onChange={(e) => setProblema(e.target.value)}
              required
              placeholder="Ex: Tubulação rompida na esquina, limpeza de terreno baldio, troca de grelha..."
              className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8F0] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1D4ED8]"
            />
          </div>

          {!demandaEdicao && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Observação inicial (opcional)
              </label>
              <input
                type="text"
                value={observacaoInicial}
                onChange={(e) => setObservacaoInicial(e.target.value)}
                placeholder="Ex: Morador solicitou prioridade por alagamento"
                className="w-full h-10 px-3 rounded-lg border border-[#E2E8F0] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1D4ED8]"
              />
            </div>
          )}

          <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onFechar}
              className="h-10 px-4 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="h-10 px-5 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {salvando ? 'Salvando...' : demandaEdicao ? 'Salvar Alterações' : 'Cadastrar Demanda'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
