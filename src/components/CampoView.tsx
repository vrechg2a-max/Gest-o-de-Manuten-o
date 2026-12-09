import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  ImagePlus,
  MapPin,
  Play,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIAS_DEMANDA, CategoriaDemanda, Demanda } from '../types/demanda';
import { calcularDiasAberto, formatarDataBR, obterFaixaAtraso } from '../utils/atraso';
import { gerarUrlGoogleMaps } from '../utils/ordemServico';
import { salvarFotoConclusao } from '../services/storageService';

interface Props {
  demandas: Demanda[];
  bairrosDisponiveis: string[];
  autorNome: string;
  modoLocal: boolean;
  onIniciarExecucao: (id: string) => Promise<void>;
  onConcluirServico: (
    id: string,
    params: { fotoConclusaoUrl: string | null; notaRapida?: string }
  ) => Promise<void>;
  onNotificar: (tipo: 'sucesso' | 'erro' | 'info', msg: string) => void;
}

export const CampoView: React.FC<Props> = ({
  demandas,
  bairrosDisponiveis,
  autorNome,
  modoLocal,
  onIniciarExecucao,
  onConcluirServico,
  onNotificar,
}) => {
  const [categoriaFiltro, setCategoriaFiltro] = useState<CategoriaDemanda | 'Todas'>('Todas');
  const [bairroFiltro, setBairroFiltro] = useState<string>('Todos');
  const [busca, setBusca] = useState('');
  const [iniciandoId, setIniciandoId] = useState<string | null>(null);

  // Estado do painel de conclusao de servico
  const [demandaConcluindo, setDemandaConcluindo] = useState<Demanda | null>(null);
  const [arquivoFoto, setArquivoFoto] = useState<File | null>(null);
  const [previewFotoUrl, setPreviewFotoUrl] = useState<string | null>(null);
  const [notaRapida, setNotaRapida] = useState('');
  const [enviandoConclusao, setEnviandoConclusao] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galeriaInputRef = useRef<HTMLInputElement | null>(null);

  const demandasAbertas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return demandas
      .filter((d) => d.status === 'Pendente' || d.status === 'Em Execução')
      .filter((d) => (categoriaFiltro === 'Todas' ? true : d.categoria === categoriaFiltro))
      .filter((d) => (bairroFiltro === 'Todos' ? true : d.bairro === bairroFiltro))
      .filter((d) => {
        if (!termo) return true;
        return (
          d.rua.toLowerCase().includes(termo) ||
          d.bairro.toLowerCase().includes(termo) ||
          d.problema.toLowerCase().includes(termo) ||
          d.memorando.toLowerCase().includes(termo)
        );
      })
      .sort((a, b) => {
        // Em Execucao primeiro, depois os mais antigos (maior atraso)
        if (a.status === 'Em Execução' && b.status !== 'Em Execução') return -1;
        if (b.status === 'Em Execução' && a.status !== 'Em Execução') return 1;
        return a.dataPedido.localeCompare(b.dataPedido);
      });
  }, [demandas, categoriaFiltro, bairroFiltro, busca]);

  const abrirModalConclusao = (demanda: Demanda) => {
    setDemandaConcluindo(demanda);
    setArquivoFoto(null);
    setPreviewFotoUrl(null);
    setNotaRapida('');
  };

  const fecharModalConclusao = () => {
    if (enviandoConclusao) return;
    if (previewFotoUrl) {
      URL.revokeObjectURL(previewFotoUrl);
    }
    setDemandaConcluindo(null);
    setArquivoFoto(null);
    setPreviewFotoUrl(null);
    setNotaRapida('');
  };

  const handleSelecionarFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewFotoUrl) {
      URL.revokeObjectURL(previewFotoUrl);
    }
    setArquivoFoto(file);
    setPreviewFotoUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const handleIniciar = async (id: string) => {
    setIniciandoId(id);
    try {
      await onIniciarExecucao(id);
    } finally {
      setIniciandoId(null);
    }
  };

  const handleConfirmarConclusao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demandaConcluindo) return;

    setEnviandoConclusao(true);
    try {
      let fotoUrl: string | null = null;
      if (arquivoFoto) {
        const resUpload = await salvarFotoConclusao(demandaConcluindo.id, arquivoFoto, modoLocal);
        fotoUrl = resUpload.url;
        if (resUpload.aviso) {
          onNotificar('info', resUpload.aviso);
        }
      }

      await onConcluirServico(demandaConcluindo.id, {
        fotoConclusaoUrl: fotoUrl,
        notaRapida: notaRapida.trim() || undefined,
      });

      fecharModalConclusao();
    } catch (err) {
      onNotificar(
        'erro',
        err instanceof Error ? err.message : 'Não foi possível concluir o serviço.'
      );
    } finally {
      setEnviandoConclusao(false);
    }
  };

  const totalEmExecucao = demandasAbertas.filter((d) => d.status === 'Em Execução').length;
  const totalPendentes = demandasAbertas.filter((d) => d.status === 'Pendente').length;

  return (
    <div className="space-y-5 pb-10">
      {/* Cabecalho de campo com alto contraste e filtros grandes */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900">
              Serviços em Campo
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {totalPendentes}
              </span>{' '}
              pendente(s) ·{' '}
              <span className="font-mono tabular-nums font-semibold text-amber-700">
                {totalEmExecucao}
              </span>{' '}
              em execução
            </p>
          </div>
          <span className="text-xs text-slate-500">Operador: {autorNome}</span>
        </div>

        {/* Filtros faceis de tocar com polegar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar rua ou memorando..."
              className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-300 bg-[#F8FAFC] focus:bg-white text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <select
            aria-label="Filtrar categoria em campo"
            value={categoriaFiltro}
            onChange={(e) => setCategoriaFiltro(e.target.value as CategoriaDemanda | 'Todas')}
            className="w-full h-12 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
          >
            <option value="Todas">Todas as categorias</option>
            {CATEGORIAS_DEMANDA.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar bairro em campo"
            value={bairroFiltro}
            onChange={(e) => setBairroFiltro(e.target.value)}
            className="w-full h-12 px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
          >
            <option value="Todos">Todos os bairros</option>
            {bairrosDisponiveis.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Lista de servicos em aberto (1 coluna no celular, 2 colunas no desktop/tablet) */}
      {demandasAbertas.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
          <h2 className="font-display text-base font-bold text-slate-900">
            Nenhum serviço pendente encontrado
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            Todas as demandas para o filtro atual foram concluídas ou ainda não foram cadastradas
            pela administração.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {demandasAbertas.map((d) => {
            const dias = calcularDiasAberto(d.dataPedido);
            const faixa = obterFaixaAtraso(d);
            const emExecucao = d.status === 'Em Execução';

            return (
              <article
                key={d.id}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Linha superior: protocolo + status + alerta de atraso */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <span className="font-mono font-bold text-slate-900">{d.memorando}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-800">{d.categoria}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {emExecucao && (
                        <span className="px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 text-xs font-bold">
                          Em Execução
                        </span>
                      )}
                      {faixa === 'vermelho' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 text-white text-xs font-mono font-semibold tabular-nums">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {dias}d
                        </span>
                      ) : faixa === 'amarelo' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 text-xs font-mono font-semibold tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          {dias}d
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-900 text-xs font-mono font-semibold tabular-nums">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {dias}d
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Endereco em alto contraste */}
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-950 leading-snug">
                      {d.rua}
                    </h2>
                    <p className="text-sm font-semibold text-[#1D4ED8] mt-0.5">
                      {d.bairro} · Pedido em{' '}
                      <span className="font-mono">{formatarDataBR(d.dataPedido)}</span>
                    </p>
                  </div>

                  {/* Problema / servico */}
                  <p className="text-sm text-slate-800 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 leading-relaxed">
                    {d.problema}
                  </p>

                  {d.observacoes.length > 0 && (
                    <p className="text-xs text-slate-600">
                      <strong className="font-semibold text-slate-800">Última nota:</strong>{' '}
                      {d.observacoes[d.observacoes.length - 1].texto}
                    </p>
                  )}
                </div>

                {/* Botoes grandes (min 48px) para uso com luvas / sob sol */}
                <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href={gerarUrlGoogleMaps(d.rua, d.bairro)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[48px] px-4 py-3 rounded-xl border-2 border-slate-900 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-950 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <MapPin className="w-5 h-5 text-[#1D4ED8] shrink-0" />
                      Abrir no Google Maps
                    </a>

                    {!emExecucao && (
                      <button
                        type="button"
                        disabled={iniciandoId === d.id}
                        onClick={() => void handleIniciar(d.id)}
                        className="min-h-[48px] px-4 py-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-4 h-4 shrink-0" />
                        {iniciandoId === d.id ? 'Atualizando...' : 'Iniciar Execução'}
                      </button>
                    )}

                    {emExecucao && (
                      <button
                        type="button"
                        onClick={() => abrirModalConclusao(d)}
                        className="min-h-[48px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        Concluir Serviço
                      </button>
                    )}
                  </div>

                  {!emExecucao && (
                    <button
                      type="button"
                      onClick={() => abrirModalConclusao(d)}
                      className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 active:bg-blue-900 text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      Concluir Serviço
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Bottom Sheet / Modal de Conclusao com Camera */}
      {demandaConcluindo && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
          onClick={fecharModalConclusao}
        >
          <div
            className="w-full sm:max-w-lg max-h-[92vh] bg-white rounded-t-3xl sm:rounded-2xl border border-[#E2E8F0] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Alca visual mobile */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <span className="w-10 h-1.5 rounded-full bg-slate-300" />
            </div>

            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-mono font-semibold text-[#1D4ED8]">
                  Baixa de Serviço · Memo {demandaConcluindo.memorando}
                </p>
                <h2 className="font-display text-lg font-bold text-slate-950 leading-snug mt-0.5">
                  {demandaConcluindo.rua}
                </h2>
                <p className="text-xs text-slate-600">{demandaConcluindo.bairro}</p>
              </div>
              <button
                type="button"
                disabled={enviandoConclusao}
                onClick={fecharModalConclusao}
                aria-label="Fechar"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleConfirmarConclusao}
              className="flex-1 overflow-y-auto p-5 space-y-5"
            >
              {/* Captura de foto comprobatória */}
              <div className="space-y-3">
                <label className="block text-sm font-bold text-slate-900">
                  Foto Comprobatória do Serviço
                </label>

                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleSelecionarFoto}
                  className="hidden"
                />
                <input
                  ref={galeriaInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSelecionarFoto}
                  className="hidden"
                />

                {previewFotoUrl ? (
                  <div className="space-y-2.5">
                    <div className="relative rounded-xl overflow-hidden border border-[#E2E8F0] bg-slate-100">
                      <img
                        src={previewFotoUrl}
                        alt="Prévia da foto de conclusão"
                        className="w-full max-h-60 object-cover"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="min-h-[44px] px-3 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                        Tirar outra foto
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (previewFotoUrl) URL.revokeObjectURL(previewFotoUrl);
                          setArquivoFoto(null);
                          setPreviewFotoUrl(null);
                        }}
                        className="min-h-[44px] px-3 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        Remover foto
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="min-h-[56px] px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Camera className="w-5 h-5" />
                      Tirar Foto (Câmera)
                    </button>
                    <button
                      type="button"
                      onClick={() => galeriaInputRef.current?.click()}
                      className="min-h-[56px] px-4 py-3 rounded-xl border-2 border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ImagePlus className="w-5 h-5 text-[#1D4ED8]" />
                      Escolher da Galeria
                    </button>
                  </div>
                )}

                <p className="text-xs text-slate-500">
                  A imagem é otimizada automaticamente e enviada ao Firebase Storage (com fallback
                  comprimido caso o Storage esteja offline).
                </p>
              </div>

              {/* Nota rapida opcional */}
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-1.5">
                  Nota rápida da equipe (opcional)
                </label>
                <textarea
                  rows={3}
                  value={notaRapida}
                  onChange={(e) => setNotaRapida(e.target.value)}
                  placeholder="Ex: Substituída tampa de concreto 60x60 e realizada limpeza interna."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-[#1D4ED8]"
                />
              </div>

              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-xs text-slate-600">
                Ao confirmar, o sistema registrará automaticamente a data/hora atual e o responsável{' '}
                <strong className="font-semibold text-slate-900">{autorNome}</strong>.
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="submit"
                  disabled={enviandoConclusao}
                  className="flex-1 min-h-[52px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  {enviandoConclusao ? 'Salvando conclusão...' : 'Confirmar Conclusão'}
                </button>
                <button
                  type="button"
                  disabled={enviandoConclusao}
                  onClick={fecharModalConclusao}
                  className="min-h-[48px] px-5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
