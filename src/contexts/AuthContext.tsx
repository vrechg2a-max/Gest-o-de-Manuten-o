import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { PerfilUsuario, UsuarioSistema } from '../types/demanda';
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
} from '../services/firebase';
import { obterOuCriarPerfilUsuario } from '../services/demandasService';

interface AuthContextValue {
  usuario: UsuarioSistema | null;
  carregando: boolean;
  erroAuth: string | null;
  modoLocal: boolean;
  modoVisualizacao: PerfilUsuario;
  setModoVisualizacao: (modo: PerfilUsuario) => void;
  entrarComGoogle: () => Promise<void>;
  entrarModoLocal: (perfil?: PerfilUsuario) => Promise<void>;
  sair: () => Promise<void>;
}

const LOCAL_SESSION_KEY = 'gmu_local_session_v1';

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [usuario, setUsuario] = useState<UsuarioSistema | null>(null);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [erroAuth, setErroAuth] = useState<string | null>(null);
  const [modoLocal, setModoLocal] = useState<boolean>(!isFirebaseConfigured);
  const [modoVisualizacao, setModoVisualizacaoState] = useState<PerfilUsuario>('admin');

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      // Restaura sessao local se usuario ja entrou no modo de demonstracao local
      try {
        const saved = window.localStorage.getItem(LOCAL_SESSION_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as UsuarioSistema;
          setUsuario(parsed);
          setModoVisualizacaoState(parsed.perfil);
          setModoLocal(true);
        }
      } catch {
        // Ignora sessao corrompida
      }
      setCarregando(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setErroAuth(null);
      if (!firebaseUser) {
        setUsuario(null);
        setCarregando(false);
        return;
      }

      try {
        const perfil = await obterOuCriarPerfilUsuario(
          {
            uid: firebaseUser.uid,
            nome: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Servidor',
            email: firebaseUser.email || '',
            fotoUrl: firebaseUser.photoURL,
          },
          false
        );
        setModoLocal(false);
        setUsuario(perfil);
        setModoVisualizacaoState(perfil.perfil);
      } catch (error) {
        console.error('Erro ao carregar perfil do usuário:', error);
        setErroAuth(
          'Autenticação concluída, mas não foi possível ler seu perfil no Firestore. Verifique as regras de segurança.'
        );
      } finally {
        setCarregando(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const entrarComGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      setErroAuth(
        'As chaves VITE_FIREBASE_* ainda não estão configuradas no .env. Use o Modo Local para testar agora.'
      );
      return;
    }

    setErroAuth(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user')) {
        return;
      }
      if (msg.includes('unauthorized-domain')) {
        setErroAuth(
          'Domínio não autorizado no Firebase Auth. Adicione este domínio em Authentication > Settings > Authorized domains.'
        );
        return;
      }
      setErroAuth('Não foi possível entrar com Google. Verifique sua conexão e a configuração do Firebase.');
    }
  }, []);

  const entrarModoLocal = useCallback(async (perfilDesejado: PerfilUsuario = 'admin') => {
    setErroAuth(null);
    const uid = perfilDesejado === 'admin' ? 'local-admin' : 'local-campo';
    const nome =
      perfilDesejado === 'admin' ? 'Administrador (Modo Local)' : 'Equipe de Campo (Modo Local)';
    const email =
      perfilDesejado === 'admin' ? 'admin@local.manutencao' : 'campo@local.manutencao';

    const perfilObj: UsuarioSistema = {
      uid,
      nome,
      email,
      fotoUrl: null,
      perfil: perfilDesejado,
      criadoEm: new Date().toISOString(),
    };

    // Garante registro na lista local de usuarios
    await obterOuCriarPerfilUsuario(
      { uid, nome, email, fotoUrl: null },
      true
    );

    window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(perfilObj));
    setModoLocal(true);
    setUsuario(perfilObj);
    setModoVisualizacaoState(perfilDesejado);
  }, []);

  const sair = useCallback(async () => {
    window.localStorage.removeItem(LOCAL_SESSION_KEY);
    if (!modoLocal && auth) {
      await signOut(auth);
    }
    setUsuario(null);
  }, [modoLocal]);

  const setModoVisualizacao = useCallback(
    (modo: PerfilUsuario) => {
      // Apenas administradores podem alternar entre visao Admin e visao Equipe de Campo
      if (usuario?.perfil !== 'admin') return;
      setModoVisualizacaoState(modo);
    },
    [usuario?.perfil]
  );

  return (
    <AuthContext.Provider
      value={{
        usuario,
        carregando,
        erroAuth,
        modoLocal,
        modoVisualizacao,
        setModoVisualizacao,
        entrarComGoogle,
        entrarModoLocal,
        sair,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider.');
  }
  return ctx;
}
