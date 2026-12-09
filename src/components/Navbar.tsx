import React, { useState } from 'react';
import {
  FileSpreadsheet,
  KeyRound,
  LogOut,
  Plus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { missingFirebaseEnvVars } from '../services/firebase';

interface Props {
  onAbrirNovaDemanda: () => void;
  onAbrirImportar: () => void;
  onAbrirEquipe: () => void;
}

export const Navbar: React.FC<Props> = ({
  onAbrirNovaDemanda,
  onAbrirImportar,
  onAbrirEquipe,
}) => {
  const { usuario, modoLocal, modoVisualizacao, sair } = useAuth();
  const [avisoFechado, setAvisoFechado] = useState(false);

  const isAdmin = usuario?.perfil === 'admin';
  const mostrandoAdmin = modoVisualizacao === 'admin';

  return (
    <div className="no-print sticky top-0 z-30 bg-white border-b border-[#E2E8F0]">
      <header className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zona 1: Marca em linha unica */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#1D4ED8] flex items-center justify-center shrink-0">
            <Wrench className="w-4 h-4 text-white" />
          </div>
          <span className="font-display text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap truncate">
            Gestão de Manutenção Urbana
          </span>
        </div>

        {/* Zona 2: Links de navegacao limpos em linha unica (somente no modo Admin desktop) */}
        {isAdmin && mostrandoAdmin && (
          <nav
            aria-label="Ações administrativas"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={onAbrirImportar}
              className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Importar Planilha
            </button>
            <button
              type="button"
              onClick={onAbrirEquipe}
              className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              Equipe e Perfis
            </button>
          </nav>
        )}

        {/* Zona 3: Acao principal / conta */}
        <div className="flex items-center gap-3 shrink-0">
          {isAdmin && mostrandoAdmin && (
            <button
              type="button"
              onClick={onAbrirNovaDemanda}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Nova Demanda</span>
              <span className="sm:hidden">Nova</span>
            </button>
          )}

          <div className="flex items-center gap-2.5 pl-2 border-l border-[#E2E8F0]">
            {usuario?.fotoUrl ? (
              <img
                src={usuario.fotoUrl}
                alt={usuario.nome}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0]"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-[#E2E8F0] flex items-center justify-center text-xs font-semibold text-slate-700 shrink-0">
                {(usuario?.nome || 'U').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="hidden lg:block leading-tight max-w-[150px]">
              <p className="text-xs font-semibold text-slate-900 truncate">{usuario?.nome}</p>
              <p className="text-[11px] text-slate-500 truncate">
                {usuario?.perfil === 'admin' ? 'Administrador' : 'Equipe de Campo'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void sair()}
              title="Sair da conta"
              aria-label="Sair da conta"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Banner discreto caso esteja no Modo Local aguardando configuracao .env */}
      {modoLocal && !avisoFechado && (
        <div className="bg-amber-50 border-t border-amber-200/80 px-4 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs text-amber-900">
            <div className="flex items-center gap-2 min-w-0">
              <KeyRound className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span className="truncate">
                Modo Local ativo — preencha{' '}
                <code className="font-mono font-medium">
                  {missingFirebaseEnvVars.slice(0, 2).join(', ')}
                  {missingFirebaseEnvVars.length > 2 ? ' e demais VITE_FIREBASE_*' : ''}
                </code>{' '}
                no <code className="font-mono">.env</code> para conectar ao Firebase real.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAvisoFechado(true)}
              className="text-amber-700 hover:text-amber-950 p-1 rounded shrink-0 cursor-pointer"
              aria-label="Dispensar aviso"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
