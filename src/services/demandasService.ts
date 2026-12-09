import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Demanda,
  NovaDemandaPayload,
  ObservacaoItem,
  PerfilUsuario,
  StatusDemanda,
  UsuarioSistema,
} from '../types/demanda';
import { normalizarBairro } from '../utils/normalizacao';
import { OperationType, db, handleFirestoreError, isFirebaseConfigured } from './firebase';

const COLECAO_DEMANDAS = 'demandas';
const COLECAO_USERS = 'users';

const LOCAL_DEMANDAS_KEY = 'gmu_local_demandas_v1';
const LOCAL_USERS_KEY = 'gmu_local_users_v1';
const LOCAL_EVENT_NAME = 'gmu_local_data_changed';

function gerarIdLocal(): string {
  return `loc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function lerDemandasLocais(): Demanda[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_DEMANDAS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function salvarDemandasLocais(lista: Demanda[]): void {
  window.localStorage.setItem(LOCAL_DEMANDAS_KEY, JSON.stringify(lista));
  window.dispatchEvent(new Event(LOCAL_EVENT_NAME));
}

function lerUsuariosLocais(): UsuarioSistema[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function salvarUsuariosLocais(lista: UsuarioSistema[]): void {
  window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(lista));
}

// ============================================================================
// PERFIS DE USUARIOS (colecao `users`)
// ============================================================================

export async function obterOuCriarPerfilUsuario(
  dados: { uid: string; nome: string; email: string; fotoUrl: string | null },
  modoLocal: boolean
): Promise<UsuarioSistema> {
  if (modoLocal || !isFirebaseConfigured || !db) {
    const usuarios = lerUsuariosLocais();
    const existente = usuarios.find((u) => u.uid === dados.uid);
    if (existente) return existente;

    const novo: UsuarioSistema = {
      uid: dados.uid,
      nome: dados.nome,
      email: dados.email,
      fotoUrl: dados.fotoUrl,
      perfil: usuarios.length === 0 ? 'admin' : 'campo',
      criadoEm: new Date().toISOString(),
    };
    salvarUsuariosLocais([...usuarios, novo]);
    return novo;
  }

  const userRef = doc(db, COLECAO_USERS, dados.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as UsuarioSistema;
      return {
        uid: dados.uid,
        nome: data.nome || dados.nome,
        email: data.email || dados.email,
        fotoUrl: data.fotoUrl ?? dados.fotoUrl,
        perfil: data.perfil === 'admin' ? 'admin' : 'campo',
        criadoEm: data.criadoEm || new Date().toISOString(),
      };
    }

    // Regra acordada: primeiro usuario cadastrado no sistema entra como Admin;
    // os demais entram como Equipe de Campo.
    let perfilInicial: PerfilUsuario = 'campo';
    try {
      const existingUsers = await getDocs(query(collection(db, COLECAO_USERS), limit(1)));
      if (existingUsers.empty) {
        perfilInicial = 'admin';
      }
    } catch {
      // Se as regras impedirem listar users para nao-admins, assume 'campo' com seguranca
      perfilInicial = 'campo';
    }

    const novoPerfil: UsuarioSistema = {
      uid: dados.uid,
      nome: dados.nome,
      email: dados.email,
      fotoUrl: dados.fotoUrl,
      perfil: perfilInicial,
      criadoEm: new Date().toISOString(),
    };

    await setDoc(userRef, novoPerfil);
    return novoPerfil;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLECAO_USERS}/${dados.uid}`);
  }
}

export async function listarUsuarios(modoLocal: boolean): Promise<UsuarioSistema[]> {
  if (modoLocal || !isFirebaseConfigured || !db) {
    return lerUsuariosLocais();
  }

  try {
    const q = query(collection(db, COLECAO_USERS), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Partial<UsuarioSistema>;
      return {
        uid: d.id,
        nome: data.nome ?? 'Sem nome',
        email: data.email ?? '',
        fotoUrl: data.fotoUrl ?? null,
        perfil: data.perfil === 'admin' ? 'admin' : 'campo',
        criadoEm: data.criadoEm ?? '',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLECAO_USERS);
  }
}

export async function atualizarPerfilUsuario(
  uid: string,
  perfil: PerfilUsuario,
  modoLocal: boolean
): Promise<void> {
  if (modoLocal || !isFirebaseConfigured || !db) {
    const usuarios = lerUsuariosLocais().map((u) => (u.uid === uid ? { ...u, perfil } : u));
    salvarUsuariosLocais(usuarios);
    return;
  }

  try {
    await updateDoc(doc(db, COLECAO_USERS, uid), { perfil });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLECAO_USERS}/${uid}`);
  }
}

// ============================================================================
// DEMANDAS (colecao `demandas`)
// ============================================================================

export function assinarDemandas(
  modoLocal: boolean,
  onData: (demandas: Demanda[]) => void,
  onError: (err: Error) => void
): () => void {
  if (modoLocal || !isFirebaseConfigured || !db) {
    const emitir = () => {
      const lista = lerDemandasLocais().sort((a, b) =>
        b.dataPedido.localeCompare(a.dataPedido)
      );
      onData(lista);
    };
    emitir();
    window.addEventListener(LOCAL_EVENT_NAME, emitir);
    window.addEventListener('storage', emitir);
    return () => {
      window.removeEventListener(LOCAL_EVENT_NAME, emitir);
      window.removeEventListener('storage', emitir);
    };
  }

  const q = query(
    collection(db, COLECAO_DEMANDAS),
    orderBy('dataPedido', 'desc'),
    limit(1500)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const lista: Demanda[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          memorando: String(d.memorando ?? 'S/N'),
          dataPedido: String(d.dataPedido ?? ''),
          rua: String(d.rua ?? ''),
          bairro: String(d.bairro ?? 'Não Informado'),
          categoria: d.categoria ?? 'Outros',
          problema: String(d.problema ?? ''),
          status: d.status ?? 'Pendente',
          observacoes: Array.isArray(d.observacoes) ? d.observacoes : [],
          fotoConclusaoUrl: d.fotoConclusaoUrl ?? null,
          dataConclusao: d.dataConclusao ?? null,
          concluidoPor: d.concluidoPor ?? null,
        };
      });
      onData(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLECAO_DEMANDAS);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function criarDemanda(
  payload: NovaDemandaPayload,
  modoLocal: boolean
): Promise<string> {
  const limpo: NovaDemandaPayload = {
    ...payload,
    memorando: payload.memorando.trim() || 'S/N',
    rua: payload.rua.trim(),
    bairro: normalizarBairro(payload.bairro),
    problema: payload.problema.trim(),
    observacoes: payload.observacoes ?? [],
    fotoConclusaoUrl: payload.fotoConclusaoUrl ?? null,
    dataConclusao: payload.dataConclusao ?? null,
    concluidoPor: payload.concluidoPor ?? null,
  };

  if (modoLocal || !isFirebaseConfigured || !db) {
    const id = gerarIdLocal();
    const atual = lerDemandasLocais();
    salvarDemandasLocais([{ id, ...limpo }, ...atual]);
    return id;
  }

  try {
    const refDoc = await addDoc(collection(db, COLECAO_DEMANDAS), limpo);
    return refDoc.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COLECAO_DEMANDAS);
  }
}

export async function atualizarDemanda(
  id: string,
  dados: Partial<NovaDemandaPayload>,
  modoLocal: boolean
): Promise<void> {
  const patch: Partial<NovaDemandaPayload> = { ...dados };
  if (typeof patch.bairro === 'string') {
    patch.bairro = normalizarBairro(patch.bairro);
  }
  if (typeof patch.rua === 'string') {
    patch.rua = patch.rua.trim();
  }
  if (typeof patch.memorando === 'string') {
    patch.memorando = patch.memorando.trim() || 'S/N';
  }
  if (typeof patch.problema === 'string') {
    patch.problema = patch.problema.trim();
  }

  if (modoLocal || !isFirebaseConfigured || !db) {
    const lista = lerDemandasLocais().map((item) =>
      item.id === id ? { ...item, ...patch } : item
    );
    salvarDemandasLocais(lista);
    return;
  }

  try {
    await updateDoc(doc(db, COLECAO_DEMANDAS, id), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLECAO_DEMANDAS}/${id}`);
  }
}

export async function excluirDemanda(id: string, modoLocal: boolean): Promise<void> {
  if (modoLocal || !isFirebaseConfigured || !db) {
    const lista = lerDemandasLocais().filter((item) => item.id !== id);
    salvarDemandasLocais(lista);
    return;
  }

  try {
    await deleteDoc(doc(db, COLECAO_DEMANDAS, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLECAO_DEMANDAS}/${id}`);
  }
}

export async function adicionarObservacaoDemanda(
  id: string,
  observacao: ObservacaoItem,
  modoLocal: boolean
): Promise<void> {
  if (modoLocal || !isFirebaseConfigured || !db) {
    const lista = lerDemandasLocais().map((item) =>
      item.id === id
        ? { ...item, observacoes: [...item.observacoes, observacao] }
        : item
    );
    salvarDemandasLocais(lista);
    return;
  }

  try {
    await updateDoc(doc(db, COLECAO_DEMANDAS, id), {
      observacoes: arrayUnion(observacao),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLECAO_DEMANDAS}/${id}`);
  }
}

export async function alterarStatusDemanda(
  id: string,
  novoStatus: StatusDemanda,
  autor: string,
  modoLocal: boolean
): Promise<void> {
  const agora = new Date().toISOString();
  const patch: Partial<NovaDemandaPayload> =
    novoStatus === 'Concluído'
      ? {
          status: 'Concluído',
          dataConclusao: agora,
          concluidoPor: autor,
        }
      : {
          status: novoStatus,
          dataConclusao: null,
          concluidoPor: null,
        };

  await atualizarDemanda(id, patch, modoLocal);
}

export async function concluirDemandaCampo(
  id: string,
  params: {
    autor: string;
    fotoConclusaoUrl: string | null;
    notaRapida?: string;
  },
  modoLocal: boolean
): Promise<void> {
  const agora = new Date().toISOString();
  const notaLimpa = params.notaRapida?.trim();
  const novaObs: ObservacaoItem | null = notaLimpa
    ? {
        texto: notaLimpa,
        autor: params.autor,
        data: agora,
      }
    : null;

  if (modoLocal || !isFirebaseConfigured || !db) {
    const lista = lerDemandasLocais().map((item) => {
      if (item.id !== id) return item;
      return {
        ...item,
        status: 'Concluído' as const,
        fotoConclusaoUrl: params.fotoConclusaoUrl ?? item.fotoConclusaoUrl,
        dataConclusao: agora,
        concluidoPor: params.autor,
        observacoes: novaObs ? [...item.observacoes, novaObs] : item.observacoes,
      };
    });
    salvarDemandasLocais(lista);
    return;
  }

  try {
    const payload: Record<string, unknown> = {
      status: 'Concluído',
      dataConclusao: agora,
      concluidoPor: params.autor,
    };
    if (params.fotoConclusaoUrl) {
      payload.fotoConclusaoUrl = params.fotoConclusaoUrl;
    }
    if (novaObs) {
      payload.observacoes = arrayUnion(novaObs);
    }

    await updateDoc(doc(db, COLECAO_DEMANDAS, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLECAO_DEMANDAS}/${id}`);
  }
}

export async function importarDemandasEmLote(
  demandas: NovaDemandaPayload[],
  modoLocal: boolean,
  onProgresso?: (enviados: number, total: number) => void
): Promise<number> {
  const total = demandas.length;
  if (total === 0) return 0;

  if (modoLocal || !isFirebaseConfigured || !db) {
    const novas: Demanda[] = demandas.map((item) => ({
      id: gerarIdLocal(),
      ...item,
    }));
    const existentes = lerDemandasLocais();
    salvarDemandasLocais([...novas, ...existentes]);
    onProgresso?.(total, total);
    return total;
  }

  // Firestore writeBatch suporta ate 500 operacoes por lote; usamos blocos de 400
  const TAMANHO_LOTE = 400;
  let enviados = 0;

  try {
    for (let i = 0; i < total; i += TAMANHO_LOTE) {
      const fatia = demandas.slice(i, i + TAMANHO_LOTE);
      const batch = writeBatch(db);
      for (const item of fatia) {
        const novoRef = doc(collection(db, COLECAO_DEMANDAS));
        batch.set(novoRef, item);
      }
      await batch.commit();
      enviados += fatia.length;
      onProgresso?.(enviados, total);
    }
    return enviados;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLECAO_DEMANDAS);
  }
}
