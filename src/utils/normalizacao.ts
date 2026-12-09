import { CategoriaDemanda } from '../types/demanda';
import { hojeISO } from './atraso';

const PREPOSICOES_MINUSCULAS = new Set(['da', 'de', 'do', 'das', 'dos', 'e']);

/**
 * Mapa de equivalencias canonicas (chave sem acento, minuscula e limpa)
 * para unificar variacoes comuns encontradas em planilhas manuais.
 */
const BAIRROS_CANONICOS: Record<string, string> = {
  municipios: 'Municípios',
  municipio: 'Municípios',
  'nossa senhora salete': 'Nossa Senhora Salete',
  'nossa senhora da salete': 'Nossa Senhora Salete',
  'nossa sra salete': 'Nossa Senhora Salete',
  'nossa sra da salete': 'Nossa Senhora Salete',
  'n sra salete': 'Nossa Senhora Salete',
  'n sra da salete': 'Nossa Senhora Salete',
  'ns salete': 'Nossa Senhora Salete',
  'ns da salete': 'Nossa Senhora Salete',
  salete: 'Nossa Senhora Salete',
  nacoes: 'Nações',
  estados: 'Estados',
  pioneiros: 'Pioneiros',
  centro: 'Centro',
  aririba: 'Ariribá',
  barra: 'Barra',
  'nova esperanca': 'Nova Esperança',
  'sao judas': 'São Judas Tadeu',
  'sao judas tadeu': 'São Judas Tadeu',
  'vila real': 'Vila Real',
  'jardim iate clube': 'Jardim Iate Clube',
  'iate clube': 'Jardim Iate Clube',
  'praia dos amores': 'Praia dos Amores',
  'estaleiro': 'Estaleiro',
  'estaleirinho': 'Estaleirinho',
  'taquaras': 'Taquaras',
  'laranjeiras': 'Laranjeiras',
  'pinho': 'Pinho',
  'sao jose': 'São José',
  'sao joao': 'São João',
  'santo antonio': 'Santo Antônio',
  'santa clara': 'Santa Clara',
};

const PALAVRAS_ACENTUADAS: Record<string, string> = {
  municipios: 'Municípios',
  municipio: 'Município',
  nacoes: 'Nações',
  aririba: 'Ariribá',
  esperanca: 'Esperança',
  sao: 'São',
  jose: 'José',
  joao: 'João',
  antonio: 'Antônio',
  estacao: 'Estação',
  paraiso: 'Paraíso',
  agua: 'Água',
  aguas: 'Águas',
  santo: 'Santo',
  santa: 'Santa',
  jardim: 'Jardim',
  vila: 'Vila',
  praia: 'Praia',
  loteamento: 'Loteamento',
};

export function removerAcentos(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function normalizarTextoSimples(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  return String(valor)
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Higieniza e padroniza nomes de bairros:
 * - Remove espacos extras e pontuacao no final
 * - Remove prefixos inconsistentes como "Bairro ", "B. ", "Dos ", "Das ", "Do ", "Da "
 * - Expande abreviacoes ("Nossa Sra.", "N. Sra.")
 * - Unifica variacoes comuns em forma canonica com acentuacao correta
 */
export function normalizarBairro(raw: unknown): string {
  let texto = normalizarTextoSimples(raw);
  if (!texto) return 'Não Informado';

  // Remove pontuacao final repetida (ex: "municípios.", "Centro -", "Barra;")
  texto = texto.replace(/[\s.,;:/\-–—]+$/g, '').trim();
  // Remove pontuacao inicial solta
  texto = texto.replace(/^[\s.,;:/\-–—]+/g, '').trim();

  // Remove prefixo "Bairro " ou "B. " no inicio
  texto = texto.replace(/^(bairro|b\.)\s+/i, '').trim();

  // Remove artigos/preposicoes soltas no inicio ("Dos Municípios", "Das Nações", "Do Centro")
  texto = texto.replace(/^(dos|das|do|da)\s+/i, '').trim();

  // Padroniza abreviacoes comuns
  texto = texto
    .replace(/\bn\.?\s*sra\.?\s*(da\s+)?/gi, 'Nossa Senhora ')
    .replace(/\bnossa\s+sra\.?\s*(da\s+)?/gi, 'Nossa Senhora ')
    .replace(/\bsr\.?\s+/gi, 'Senhor ')
    .replace(/\bsra\.?\s+/gi, 'Senhora ')
    .replace(/\bjd\.?\s+/gi, 'Jardim ')
    .replace(/\bvl\.?\s+/gi, 'Vila ')
    .replace(/\s+/g, ' ')
    .trim();

  // Limpa pontuacao interna residual (pontos de abreviacoes)
  const chave = removerAcentos(texto)
    .toLowerCase()
    .replace(/[.,;:/\-–—]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!chave) return 'Não Informado';

  if (BAIRROS_CANONICOS[chave]) {
    return BAIRROS_CANONICOS[chave];
  }

  // Capitalizacao elegante preservando preposicoes e restaurando acentos conhecidos
  const palavras = texto
    .replace(/\.+$/g, '')
    .split(/\s+/)
    .filter(Boolean);

  const resultado = palavras.map((palavra, idx) => {
    const limpaSemAcento = removerAcentos(palavra).toLowerCase().replace(/\.$/, '');
    if (idx > 0 && PREPOSICOES_MINUSCULAS.has(limpaSemAcento)) {
      return limpaSemAcento;
    }
    if (PALAVRAS_ACENTUADAS[limpaSemAcento]) {
      return PALAVRAS_ACENTUADAS[limpaSemAcento];
    }
    const lower = palavra.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  });

  return resultado.join(' ');
}

export function inferirCategoriaPorProblema(problema: string): CategoriaDemanda {
  const norm = removerAcentos(problema).toLowerCase();

  if (/(tapa[\s-]?buraco|buraco|asfalto|lajota|paralelepipedo|paviment|recap|cratera)/.test(norm)) {
    return 'Tapa-Buraco';
  }
  if (/(boca\s*de\s*lobo|bueiro|grelha|tampa\s*(de\s*)?boca|caixa\s*coletora|ralo)/.test(norm)) {
    return 'Boca de Lobo';
  }
  if (/(hidro\s*jato|hidrojato|desentup|desobstru|caminhao\s*hidro|jato)/.test(norm)) {
    return 'Hidro Jato';
  }
  if (/(tubulac|tubo|manilha|drenagem|galeria|cano|esgoto|rede\s*pluvial|pluvial)/.test(norm)) {
    return 'Tubulação';
  }
  if (/(meio[\s-]?fio|meiofio|guia|calcada|passeio|sarjeta|cordao)/.test(norm)) {
    return 'Meio-Fio';
  }
  if (/(poda|limpeza|rocada|rocar|mato|terreno|arvore|galho|entulho|capina|vegetacao)/.test(norm)) {
    return 'Podas e Limpeza';
  }

  return 'Outros';
}

export function pareceData(valor: unknown): boolean {
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) return true;
  if (typeof valor === 'number' && valor > 36526 && valor < 65000) {
    // Serial Excel aproximado entre 2000 e 2077
    return true;
  }
  const str = normalizarTextoSimples(valor);
  if (!str) return false;
  // DD/MM/YYYY ou DD-MM-YYYY ou DD/MM/YY
  if (/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(str)) return true;
  // YYYY-MM-DD
  if (/^\d{4}-\d{1,2}-\d{1,2}/.test(str)) return true;
  return false;
}

export function pareceMemorando(valor: unknown): boolean {
  const str = normalizarTextoSimples(valor);
  if (!str) return false;
  if (pareceData(valor)) return false;
  // Exemplos: "5.329/2026", "5329/26", "120/2025", "MEMO 45", "1DOC 2310/2026"
  if (/^\d{1,3}(\.\d{3})*\/\d{2,4}$/.test(str)) return true;
  if (/^\d{1,6}\/\d{2,4}$/.test(str)) return true;
  if (/(memo|memorando|1doc|oficio|proc)/i.test(str)) return true;
  return false;
}

export function normalizarDataExcel(valor: unknown): string | null {
  if (valor === null || valor === undefined || valor === '') return null;

  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    const y = valor.getFullYear();
    const m = String(valor.getMonth() + 1).padStart(2, '0');
    const d = String(valor.getDate()).padStart(2, '0');
    if (y >= 2000 && y <= 2100) return `${y}-${m}-${d}`;
    return null;
  }

  // Serial numerico do Excel (base 1899-12-30)
  if (typeof valor === 'number' && valor > 36526 && valor < 65000) {
    const utcDays = Math.floor(valor - 25569);
    const utcValue = utcDays * 86400;
    const dateInfo = new Date(utcValue * 1000);
    const y = dateInfo.getUTCFullYear();
    const m = String(dateInfo.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dateInfo.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const str = normalizarTextoSimples(valor);
  if (!str) return null;

  // ISO YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // BR DD/MM/YYYY ou DD-MM-YYYY ou DD/MM/YY
  const brMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (brMatch) {
    const d = Number(brMatch[1]);
    const m = Number(brMatch[2]);
    let y = Number(brMatch[3]);
    if (y < 100) y += 2000;
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2000 && y <= 2100) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  return null;
}

/**
 * Detecta quando a coluna de DATA e MEMORANDO estao invertidas na linha da planilha
 * e corrige automaticamente.
 */
export function detectarECorrigirInversao(
  rawMemorando: unknown,
  rawData: unknown
): { memorando: string; dataPedido: string; houveInversao: boolean } {
  const memoPareceData = pareceData(rawMemorando);
  const dataPareceData = pareceData(rawData);
  const dataPareceMemo = pareceMemorando(rawData);

  if (memoPareceData && (!dataPareceData || dataPareceMemo)) {
    const dataCorrigida = normalizarDataExcel(rawMemorando) ?? hojeISO();
    const memoCorrigido = normalizarTextoSimples(rawData) || 'S/N';
    return {
      memorando: memoCorrigido,
      dataPedido: dataCorrigida,
      houveInversao: true,
    };
  }

  const dataNormalizada = normalizarDataExcel(rawData) ?? hojeISO();
  const memoNormalizado = normalizarTextoSimples(rawMemorando) || 'S/N';

  return {
    memorando: memoNormalizado,
    dataPedido: dataNormalizada,
    houveInversao: false,
  };
}
