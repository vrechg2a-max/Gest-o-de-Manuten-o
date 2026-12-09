import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, HardHat, LayoutDashboard, Users } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { Navbar } from './components/Navbar';
import { DashboardAdmin } from './components/DashboardAdmin';
import { DemandasTable } from './components/DemandasTable';
import { DemandaDetalhesModal } from './components/DemandaDetalhesModal';
import { NovaDemandaModal } from './components/NovaDemandaModal';
import { ImportarPlanilhaModal } from './components/ImportarPlanilhaModal';
import { OrdemServicoBar } from './components/OrdemServicoBar';
import { OrdemServicoPrintModal } from './components/OrdemServicoPrintModal';
import { GerenciarEquipeModal } from './components/GerenciarEquipeModal';
import { CampoView } from './components/CampoView';
import { ToastContainer, ToastItem } from './components/ToastContainer';
import {
  Demanda,
  FiltrosDemanda,
  NovaDemandaPayload,
  StatusDemanda,
} from './types/demanda';
import {
  adicionarObservacaoDemanda,
  alterarStatusDemanda,
  assinarDemandas,
  atualizarDemanda,
  concluirDemandaCampo,
  criarDemanda,
  excluirDemanda,
  importarDemandasEmLote,
} from './services/demandasService';
import { obterFaixaAtraso } from './utils/atraso';
import { removerAcentos } from './utils/normalizacao';
import { copiarTextoAreaTransferencia, gerarTextoWhatsApp } from './utils/ordemServico';

const FILTROS_INICIAIS: FiltrosDemanda = {
  busca: '',
  categoria: 'Todas',
  bairro: 'Todos',
  status: 'Todos',
  faixaAtraso: 'todas',
};

const WorkspaceAutenticado: React.FC = () => {
  const { usuario, carregando, modoLocal, modoVisualizacao, setModoVisualizacao } = useAuth();

  const [demandas, setDemandas] = useState<Demanda[]>([]);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [erroDados, setErroDados] = useState<string | null>(null);
  const [filtros, setFiltros] = useState<FiltrosDemanda>(FILTROS_INICIAIS);
  const [selecionadosIds, setSelecionadosIds] = useState<Set<string>>(new Set());

  // Modais
  const [demandaDetalhesId, setDemandaDetalhesId] = useState<string | null>(null);
  const [modalNovaAberto, setModalNovaAberto] = useState(false);
  const [demandaParaEditar, setDemandaParaEditar] = useState<Demanda | null>(null);
  const [modalImportarAberto, setModalImportarAberto] = useState(false);
  const [modalImprimirOSAberto, setModalImprimirOSAberto] = useState(false);
  const [modalEquipeAberto, setModalEquipeAberto] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const tabelaSectionRef = useRef<HTMLDivElement | null>(null);

  const notificar = useCallback((tipo: ToastItem['tipo'], mensagem: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, tipo, mensagem }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const removerToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Assina demandas em tempo real somente quando usuario esta autenticado
  useEffect(() => {
    if (!usuario) {
      setDemandas([]);
      setCarregandoDados(false);
      return;
    }

    setCarregandoDados(true);
    setErroDados(null);

    const unsubscribe = assinarDemandas(
      modoLocal,
      (lista) => {
        setDemandas(lista);
        setCarregandoDados(false);
      },
      (err) => {
        setErroDados(
          'Não foi possível carregar as demandas do Firestore. Verifique suas regras de segurança e conexão.'
        );
        console.error(err);
        setCarregandoDados(false);
      }
    );

    return () => unsubscribe();
  }, [usuario, modoLocal]);

  // Lista dinamica de bairros aprendida automaticamente das demandas e planilhas
  const bairrosDisponiveis = useMemo(() => {
    const set = new Set<string>();
    for (const d of demandas) {
      if (d.bairro && d.bairro.trim() !== '') {
        set.add(d.bairro.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [demandas]);

  // Filtragem combinavel
  const demandasFiltradas = useMemo(() => {
    const termo = removerAcentos(filtros.busca).toLowerCase().trim();

    return demandas.filter((d) => {
      if (filtros.categoria !== 'Todas' && d.categoria !== filtros.categoria) return false;
      if (filtros.bairro !== 'Todos' && d.bairro !== filtros.bairro) return false;
      if (filtros.status !== 'Todos' && d.status !== filtros.status) return false;

      if (filtros.faixaAtraso !== 'todas') {
        const faixa = obterFaixaAtraso(d);
        if (faixa !== filtros.faixaAtraso) return false;
      }

      if (termo) {
        const alvo = removerAcentos(
          `${d.memorando} ${d.rua} ${d.bairro} ${d.problema} ${d.categoria}`
        ).toLowerCase();
        if (!alvo.includes(termo)) return false;
      }

      return true;
    });
  }, [demandas, filtros]);

  const demandaDetalhesAtual = useMemo(
    () => demandas.find((d) => d.id === demandaDetalhesId) ?? null,
    [demandas, demandaDetalhesId]
  );

  const demandasSelecionadas = useMemo(
    () => demandas.filter((d) => selecionadosIds.has(d.id)),
    [demandas, selecionadosIds]
  );

  const rolarParaTabela = () => {
    tabelaSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Handlers de selecao para Ordem de Servico
  const handleToggleSelecao = (id: string) => {
    setSelecionadosIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelecionarTodosVisiveis = () => {
    const todosMarcados =
      demandasFiltradas.length > 0 && demandasFiltradas.every((d) => selecionadosIds.has(d.id));

    setSelecionadosIds((prev) => {
      const next = new Set(prev);
      if (todosMarcados) {
        demandasFiltradas.forEach((d) => next.delete(d.id));
      } else {
        demandasFiltradas.forEach((d) => next.add(d.id));
      }
      return next;
    });
  };

  const handleCopiarWhatsApp = async () => {
    if (demandasSelecionadas.length === 0) return;
    const texto = gerarTextoWhatsApp(demandasSelecionadas);
    const ok = await copiarTextoAreaTransferencia(texto);
    if (ok) {
      notificar(
        'sucesso',
        `Roteiro com ${demandasSelecionadas.length} demanda(s) copiado para o WhatsApp.`
      );
    } else {
      notificar('erro', 'Não foi possível copiar automaticamente. Tente novamente.');
    }
  };

  // Handlers CRUD
  const handleSalvarDemanda = async (payload: NovaDemandaPayload, idEdicao?: string) => {
    if (idEdicao) {
      await atualizarDemanda(idEdicao, payload, modoLocal);
      notificar('sucesso', 'Demanda atualizada com sucesso.');
    } else {
      await criarDemanda(payload, modoLocal);
      notificar('sucesso', 'Nova demanda cadastrada com sucesso.');
    }
  };

  const handleAlterarStatus = async (id: string, novoStatus: StatusDemanda) => {
    try {
      await alterarStatusDemanda(id, novoStatus, usuario?.nome || 'Administrador', modoLocal);
      notificar('sucesso', `Status atualizado para "${novoStatus}".`);
    } catch {
      notificar('erro', 'Não foi possível atualizar o status da demanda.');
    }
  };

  const handleAdicionarObservacao = async (id: string, texto: string) => {
    try {
      await adicionarObservacaoDemanda(
        id,
        {
          texto,
          autor: usuario?.nome || 'Equipe',
          data: new Date().toISOString(),
        },
        modoLocal
      );
      notificar('sucesso', 'Observação registrada no histórico.');
    } catch {
      notificar('erro', 'Não foi possível salvar a observação.');
    }
  };

  const handleExcluirDemanda = async (id: string) => {
    try {
      await excluirDemanda(id, modoLocal);
      setSelecionadosIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      notificar('sucesso', 'Demanda excluída.');
    } catch {
      notificar('erro', 'Erro ao excluir demanda.');
    }
  };

  const handleConfirmarImportacao = async (
    novas: NovaDemandaPayload[],
    onProgresso: (enviados: number, total: number) => void
  ) => {
    const qtd = await importarDemandasEmLote(novas, modoLocal, onProgresso);
    notificar('sucesso', `${qtd} demanda(s) importadas e padronizadas com sucesso.`);
    return qtd;
  };

  const handleConcluirCampo = async (
    id: string,
    params: { fotoConclusaoUrl: string | null; notaRapida?: string }
  ) => {
    await concluirDemandaCampo(
      id,
      {
        autor: usuario?.nome || 'Equipe de Campo',
        fotoConclusaoUrl: params.fotoConclusaoUrl,
        notaRapida: params.notaRapida,
      },
      modoLocal
    );
    notificar('sucesso', 'Serviço concluído e registrado com sucesso!');
  };

  if (carregando) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-[#1D4ED8] border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-slate-600">Carregando sistema...</p>
        </div>
      </div>
    );
  }

  if (!usuario) {
    return <LoginScreen />;
  }

  const isAdmin = usuario.perfil === 'admin';
  const mostrandoAdmin = isAdmin && modoVisualizacao === 'admin';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <Navbar
        onAbrirNovaDemanda={() => {
          setDemandaParaEditar(null);
          setModalNovaAberto(true);
        }}
        onAbrirImportar={() => setModalImportarAberto(true)}
        onAbrirEquipe={() => setModalEquipeAberto(true)}
      />

      <main className="no-print max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">
        {/* Barra contextual de alternancia de modo (somente para administradores) */}
        {isAdmin && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 rounded-xl bg-white border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setModoVisualizacao('admin')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mostrandoAdmin
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                Modo Administrativo
              </button>
              <button
                type="button"
                onClick={() => setModoVisualizacao('campo')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  !mostrandoAdmin
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <HardHat className="w-4 h-4 shrink-0" />
                Modo Equipe de Campo
              </button>
            </div>

            {/* Atalhos mobile para acoes administrativas */}
            {mostrandoAdmin && (
              <div className="flex md:hidden items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalImportarAberto(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-slate-700"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Importar
                </button>
                <button
                  type="button"
                  onClick={() => setModalEquipeAberto(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-slate-700"
                >
                  <Users className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Equipe
                </button>
              </div>
            )}
          </div>
        )}

        {erroDados && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {erroDados}
          </div>
        )}

        {carregandoDados ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-xl bg-white border border-[#E2E8F0] animate-pulse"
                />
              ))}
            </div>
            <div className="h-64 rounded-xl bg-white border border-[#E2E8F0] animate-pulse" />
          </div>
        ) : mostrandoAdmin ? (
          <>
            <DashboardAdmin
              demandas={demandas}
              filtros={filtros}
              onFiltrarCategoria={(categoria) => {
                setFiltros((prev) => ({ ...prev, categoria }));
                rolarParaTabela();
              }}
              onFiltrarBairro={(bairro) => {
                setFiltros((prev) => ({ ...prev, bairro }));
                rolarParaTabela();
              }}
              onFiltrarStatusRapido={(status, faixaAtraso) => {
                setFiltros((prev) => ({
                  ...prev,
                  status,
                  faixaAtraso: faixaAtraso ?? prev.faixaAtraso,
                }));
                rolarParaTabela();
              }}
            />

            <div ref={tabelaSectionRef} className="scroll-mt-20">
              <DemandasTable
                demandasFiltradas={demandasFiltradas}
                totalDemandas={demandas.length}
                bairrosDisponiveis={bairrosDisponiveis}
                filtros={filtros}
                onChangeFiltros={setFiltros}
                onLimparFiltros={() => setFiltros(FILTROS_INICIAIS)}
                selecionadosIds={selecionadosIds}
                onToggleSelecao={handleToggleSelecao}
                onToggleSelecionarTodosVisiveis={handleToggleSelecionarTodosVisiveis}
                onAbrirDetalhes={(d) => setDemandaDetalhesId(d.id)}
                onAbrirNovaDemanda={() => {
                  setDemandaParaEditar(null);
                  setModalNovaAberto(true);
                }}
                onAbrirImportar={() => setModalImportarAberto(true)}
              />
            </div>

            <OrdemServicoBar
              quantidade={demandasSelecionadas.length}
              onImprimirOS={() => setModalImprimirOSAberto(true)}
              onCopiarWhatsApp={() => void handleCopiarWhatsApp()}
              onLimparSelecao={() => setSelecionadosIds(new Set())}
            />
          </>
        ) : (
          <CampoView
            demandas={demandas}
            bairrosDisponiveis={bairrosDisponiveis}
            autorNome={usuario.nome}
            modoLocal={modoLocal}
            onIniciarExecucao={(id) => handleAlterarStatus(id, 'Em Execução')}
            onConcluirServico={handleConcluirCampo}
            onNotificar={notificar}
          />
        )}
      </main>

      {/* Modais */}
      {demandaDetalhesAtual && (
        <DemandaDetalhesModal
          demanda={demandaDetalhesAtual}
          podeEditar={isAdmin}
          onFechar={() => setDemandaDetalhesId(null)}
          onAlterarStatus={handleAlterarStatus}
          onAdicionarObservacao={handleAdicionarObservacao}
          onEditar={(d) => {
            setDemandaParaEditar(d);
            setModalNovaAberto(true);
          }}
          onExcluir={handleExcluirDemanda}
        />
      )}

      {modalNovaAberto && (
        <NovaDemandaModal
          demandaEdicao={demandaParaEditar}
          bairrosDisponiveis={bairrosDisponiveis}
          autorNome={usuario.nome}
          onFechar={() => {
            setModalNovaAberto(false);
            setDemandaParaEditar(null);
          }}
          onSalvar={handleSalvarDemanda}
        />
      )}

      {modalImportarAberto && (
        <ImportarPlanilhaModal
          onFechar={() => setModalImportarAberto(false)}
          onConfirmarImportacao={handleConfirmarImportacao}
        />
      )}

      {modalImprimirOSAberto && demandasSelecionadas.length > 0 && (
        <OrdemServicoPrintModal
          demandas={demandasSelecionadas}
          responsavelEmissao={usuario.nome}
          onCopiarWhatsApp={() => void handleCopiarWhatsApp()}
          onFechar={() => setModalImprimirOSAberto(false)}
        />
      )}

      {modalEquipeAberto && isAdmin && (
        <GerenciarEquipeModal
          usuarioAtualUid={usuario.uid}
          modoLocal={modoLocal}
          onFechar={() => setModalEquipeAberto(false)}
          onNotificar={(tipo, msg) => notificar(tipo, msg)}
        />
      )}

      <ToastContainer toasts={toasts} onRemover={removerToast} />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <WorkspaceAutenticado />
      </AuthProvider>
    </ErrorBoundary>
  );
}
