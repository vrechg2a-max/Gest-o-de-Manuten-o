import React, { useEffect, useState } from 'react';
import { HardHat, ShieldCheck, Users, X } from 'lucide-react';
import { PerfilUsuario, UsuarioSistema } from '../types/demanda';
import { atualizarPerfilUsuario, listarUsuarios } from '../services/demandasService';

interface Props {
  usuarioAtualUid: string;
  modoLocal: boolean;
  onFechar: () => void;
  onNotificar: (tipo: 'sucesso' | 'erro', msg: string) => void;
}

export const GerenciarEquipeModal: React.FC<Props> = ({
  usuarioAtualUid,
  modoLocal,
  onFechar,
  onNotificar,
}) => {
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizandoUid, setAtualizandoUid] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    listarUsuarios(modoLocal)
      .then((lista) => {
        if (ativo) setUsuarios(lista);
      })
      .catch(() => {
        if (ativo) onNotificar('erro', 'Não foi possível listar os usuários.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [modoLocal, onNotificar]);

  const handleAlterarPerfil = async (u: UsuarioSistema, novoPerfil: PerfilUsuario) => {
    if (u.uid === usuarioAtualUid && novoPerfil !== 'admin') {
      onNotificar('erro', 'Você não pode remover sua própria permissão de Administrador.');
      return;
    }

    setAtualizandoUid(u.uid);
    try {
      await atualizarPerfilUsuario(u.uid, novoPerfil, modoLocal);
      setUsuarios((prev) =>
        prev.map((item) => (item.uid === u.uid ? { ...item, perfil: novoPerfil } : item))
      );
      onNotificar(
        'sucesso',
        `Perfil de ${u.nome} atualizado para ${novoPerfil === 'admin' ? 'Administrador' : 'Equipe de Campo'}.`
      );
    } catch {
      onNotificar('erro', 'Erro ao atualizar o perfil do usuário.');
    } finally {
      setAtualizandoUid(null);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onFechar}
    >
      <div
        className="w-full max-w-xl max-h-[85vh] bg-white border border-[#E2E8F0] rounded-2xl flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Equipe e Perfis de Acesso
              </h2>
              <p className="text-xs text-slate-500">
                Novos usuários entram como Equipe de Campo até serem promovidos
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar gestão de equipe"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {carregando ? (
            <p className="text-sm text-slate-500 text-center py-8">Carregando usuários...</p>
          ) : usuarios.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">
              Nenhum usuário registrado ainda.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl overflow-hidden">
              {usuarios.map((u) => {
                const proprio = u.uid === usuarioAtualUid;
                return (
                  <div
                    key={u.uid}
                    className="p-3.5 bg-white flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {u.nome}{' '}
                        {proprio && (
                          <span className="text-xs font-normal text-slate-500">(você)</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{u.email}</p>
                    </div>

                    <div className="inline-flex items-center p-1 rounded-lg bg-slate-100">
                      <button
                        type="button"
                        disabled={atualizandoUid === u.uid}
                        onClick={() => void handleAlterarPerfil(u, 'admin')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          u.perfil === 'admin'
                            ? 'bg-white text-[#1D4ED8] shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Admin
                      </button>
                      <button
                        type="button"
                        disabled={atualizandoUid === u.uid || proprio}
                        onClick={() => void handleAlterarPerfil(u, 'campo')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer ${
                          u.perfil === 'campo'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <HardHat className="w-3.5 h-3.5" />
                        Campo
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
