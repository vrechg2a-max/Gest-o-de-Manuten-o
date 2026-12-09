export const CATEGORIAS_DEMANDA = [
  'Podas e Limpeza',
  'Meio-Fio',
  'Tubulação',
  'Hidro Jato',
  'Boca de Lobo',
  'Tapa-Buraco',
  'Outros',
] as const;

export type CategoriaDemanda = (typeof CATEGORIAS_DEMANDA)[number];

export const STATUS_DEMANDA = ['Pendente', 'Em Execução', 'Concluído'] as const;

export type StatusDemanda = (typeof STATUS_DEMANDA)[number];

export type FaixaAtraso = 'todas' | 'verde' | 'amarelo' | 'vermelho';

export type PerfilUsuario = 'admin' | 'campo';

export interface ObservacaoItem {
  texto: string;
  autor: string;
  data: string; // ISO string
}

export interface Demanda {
  id: string;
  memorando: string;
  dataPedido: string; // ISO YYYY-MM-DD
  rua: string;
  bairro: string;
  categoria: CategoriaDemanda;
  problema: string;
  status: StatusDemanda;
  observacoes: ObservacaoItem[];
  fotoConclusaoUrl: string | null;
  dataConclusao: string | null;
  concluidoPor: string | null;
}

export type NovaDemandaPayload = Omit<Demanda, 'id'>;

export interface UsuarioSistema {
  uid: string;
  nome: string;
  email: string;
  fotoUrl: string | null;
  perfil: PerfilUsuario;
  criadoEm: string;
}

export interface FiltrosDemanda {
  busca: string;
  categoria: CategoriaDemanda | 'Todas';
  bairro: string;
  status: StatusDemanda | 'Todos';
  faixaAtraso: FaixaAtraso;
}

export interface ResumoAbaImportacao {
  aba: string;
  categoriaDestino: string;
  statusDestino: StatusDemanda;
  totalLidas: number;
  validas: number;
  ignoradas: number;
  inversoesCorrigidas: number;
  bairrosNormalizados: number;
}

export interface ErroLinhaImportacao {
  aba: string;
  linha: number;
  motivo: string;
}

export interface ResultadoImportacaoExcel {
  nomeArquivo: string;
  demandas: NovaDemandaPayload[];
  resumoAbas: ResumoAbaImportacao[];
  abasIgnoradas: string[];
  erros: ErroLinhaImportacao[];
  totalInversoesCorrigidas: number;
  totalBairrosNormalizados: number;
  exemplosBairrosNormalizados: Array<{ original: string; padronizado: string }>;
}
