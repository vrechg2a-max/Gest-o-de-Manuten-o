import React, { useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  HardHat,
  KeyRound,
  LayoutDashboard,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { isFirebaseConfigured, missingFirebaseEnvVars } from '../services/firebase';

export const LoginScreen: React.FC = () => {
  const { entrarComGoogle, entrarModoLocal, erroAuth } = useAuth();
  const [autenticando, setAutenticando] = useState(false);
  const [mostrarGuiaEnv, setMostrarGuiaEnv] = useState(false);

  const handleGoogleLogin = async () => {
    setAutenticando(true);
    try {
      await entrarComGoogle();
    } finally {
      setAutenticando(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between p-6">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
          {/* Coluna institucional */}
          <div className="lg:col-span-6 p-8 lg:p-10 bg-slate-900 text-white flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2.5 mb-8">
                <div className="w-9 h-9 rounded-lg bg-[#1D4ED8] flex items-center justify-center">
                  <Wrench className="w-5 h-5 text-white" />
                </div>
                <span className="font-display text-lg font-bold tracking-tight">
                  Gestão de Manutenção Urbana
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-balance mb-4">
                Controle unificado de ordens de serviço em infraestrutura pública.
              </h1>

              <p className="text-sm text-slate-300 leading-relaxed mb-8">
                Substitua planilhas fragmentadas por um fluxo em tempo real entre a coordenação
                administrativa e as equipes de campo, com alertas automáticos de atraso, emissão de
                roteiros e baixa com foto.
              </p>
            </div>

            <div className="space-y-4 pt-6 border-t border-slate-800 text-sm text-slate-300">
              <div className="flex items-start gap-3">
                <LayoutDashboard className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  Painel administrativo com ranking de bairros, importação Excel multi-abas e
                  impressão A4.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <HardHat className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  Modo Equipe de Campo mobile-first com rota em 1 toque no Google Maps e foto da
                  câmera.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  Perfis de acesso gerenciados via Google Auth: primeiro acesso define o
                  administrador inicial.
                </span>
              </div>
            </div>
          </div>

          {/* Coluna de autenticacao */}
          <div className="lg:col-span-6 p-8 lg:p-10 flex flex-col justify-center">
            <h2 className="font-display text-xl font-semibold text-slate-900 mb-1.5">
              Acessar o sistema
            </h2>
            <p className="text-sm text-slate-600 mb-6">
              Entre com sua conta Google institucional para sincronizar as demandas em tempo real.
            </p>

            {/* Aviso elegante quando variaveis VITE_FIREBASE_* ainda nao foram configuradas */}
            {!isFirebaseConfigured && (
              <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                <div className="flex items-start gap-3">
                  <KeyRound className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-amber-950">
                      Firebase ainda não configurado neste ambiente
                    </p>
                    <p className="text-xs text-amber-900/90 mt-1 leading-relaxed">
                      Adicione as variáveis <code className="font-mono">VITE_FIREBASE_*</code> no
                      arquivo <code className="font-mono">.env</code> (modelo em{' '}
                      <code className="font-mono">.env.example</code>) quando abrir no Antigravity
                      ou VS Code. Enquanto isso, você pode testar todos os recursos no Modo Local.
                    </p>

                    <button
                      type="button"
                      onClick={() => setMostrarGuiaEnv((v) => !v)}
                      className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-amber-900 hover:text-amber-950 underline underline-offset-2"
                    >
                      {mostrarGuiaEnv ? 'Ocultar variáveis pendentes' : 'Ver variáveis necessárias'}
                      {mostrarGuiaEnv ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {mostrarGuiaEnv && (
                      <ul className="mt-2.5 space-y-1 bg-white/80 border border-amber-200/80 rounded-lg p-2.5 text-xs font-mono text-slate-700">
                        {missingFirebaseEnvVars.map((envName) => (
                          <li key={envName}>{envName}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            {erroAuth && (
              <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{erroAuth}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={autenticando || !isFirebaseConfigured}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold text-slate-900 transition-colors cursor-pointer"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>{autenticando ? 'Autenticando...' : 'Entrar com Google'}</span>
            </button>

            {!isFirebaseConfigured && (
              <div className="mt-6 pt-6 border-t border-[#E2E8F0]">
                <p className="text-xs font-medium text-slate-500 mb-3">
                  Pré-visualização imediata (dados salvos localmente neste navegador)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => void entrarModoLocal('admin')}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4 shrink-0" />
                    Testar como Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => void entrarModoLocal('campo')}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <HardHat className="w-4 h-4 shrink-0" />
                    Testar como Campo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-slate-500 pt-6">
        Gestão de Manutenção Urbana · Infraestrutura Pública
      </footer>
    </div>
  );
};
