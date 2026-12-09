import * as XLSX from 'xlsx';
import {
  CategoriaDemanda,
  ErroLinhaImportacao,
  NovaDemandaPayload,
  ResultadoImportacaoExcel,
  ResumoAbaImportacao,
  StatusDemanda,
} from '../types/demanda';
import {
  detectarECorrigirInversao,
  inferirCategoriaPorProblema,
  normalizarBairro,
  normalizarTextoSimples,
  removerAcentos,
} from './normalizacao';

interface MapeamentoAba {
  categoria: CategoriaDemanda | 'INFERIR';
  status: StatusDemanda;
  tratarPrimeiraColunaComoMemorando?: boolean;
}

/**
 * Mapeia os nomes exatos e variacoes tolerantes das abas da planilha legada
 * para a categoria e o status unificados.
 */
function resolverMapeamentoAba(nomeAba: string): MapeamentoAba | null {
  const exato = nomeAba;
  const limpo = removerAcentos(nomeAba).toLowerCase().replace(/\s+/g, ' ').trim();
  const compacto = limpo.replace(/[^a-z0-9]/g, '');

  // Correspondencias exatas e conhecidas do briefing
  if (exato === 'Podas ' || limpo === 'podas') {
    return {
      categoria: 'Podas e Limpeza',
      status: 'Pendente',
      tratarPrimeiraColunaComoMemorando: true,
    };
  }
  if (limpo === 'podas ok' || compacto === 'podasok') {
    return { categoria: 'Podas e Limpeza', status: 'Concluído' };
  }
  if (limpo === 'meio fio' || compacto === 'meiofio') {
    return { categoria: 'Meio-Fio', status: 'Pendente' };
  }
  if (limpo === 'meio fio ok' || compacto === 'meiofiook') {
    return { categoria: 'Meio-Fio', status: 'Concluído' };
  }
  if (limpo === 'tubulacao' || compacto === 'tubulacao') {
    return { categoria: 'Tubulação', status: 'Pendente' };
  }
  // Trata erro ortografico comum "Tubulaçõa OK" e tambem "Tubulação OK"
  if (
    limpo === 'tubulacoa ok' ||
    limpo === 'tubulacao ok' ||
    compacto === 'tubulacoaok' ||
    compacto === 'tubulacaook'
  ) {
    return { categoria: 'Tubulação', status: 'Concluído' };
  }
  if (limpo === 'hidro jato' || compacto === 'hidrojato') {
    return { categoria: 'Hidro Jato', status: 'Pendente' };
  }
  if (limpo === 'hidro jato ok' || compacto === 'hidrojatook') {
    return { categoria: 'Hidro Jato', status: 'Concluído' };
  }
  if (
    limpo === 'boca de lobo' ||
    compacto === 'bocadelobo' ||
    compacto === 'bocadeloboreformainstalacao' ||
    (limpo.includes('boca de lobo') && !limpo.includes('ok'))
  ) {
    return { categoria: 'Boca de Lobo', status: 'Pendente' };
  }
  if (limpo === 'boca de lobo ok' || compacto === 'bocadelobook') {
    return { categoria: 'Boca de Lobo', status: 'Concluído' };
  }
  if (compacto === 'tapaburaco') {
    return { categoria: 'Tapa-Buraco', status: 'Pendente' };
  }
  if (compacto === 'tapaburacook') {
    return { categoria: 'Tapa-Buraco', status: 'Concluído' };
  }
  if (
    compacto === 'servicoconcluido' ||
    compacto === 'servicosconcluidos' ||
    limpo.includes('servico concluido')
  ) {
    return { categoria: 'INFERIR', status: 'Concluído' };
  }

  return null;
}

interface IndicesColunas {
  memorando: number;
  data: number;
  rua: number;
  bairro: number;
  problema: number;
  observacao: number;
}

function identificarColunas(
  cabecalho: unknown[],
  tratarPrimeiraComoMemorando?: boolean
): IndicesColunas {
  const indices: IndicesColunas = {
    memorando: -1,
    data: -1,
    rua: -1,
    bairro: -1,
    problema: -1,
    observacao: -1,
  };

  cabecalho.forEach((cell, idx) => {
    const h = removerAcentos(normalizarTextoSimples(cell)).toLowerCase();
    if (!h) return;

    if (
      indices.memorando === -1 &&
      /(memo|memorando|protocolo|1doc|oficio|n.? ?memo|num)/.test(h)
    ) {
      indices.memorando = idx;
      return;
    }
    if (
      indices.data === -1 &&
      /(data|pedido|entrada|solicitacao|abertura|receb)/.test(h)
    ) {
      indices.data = idx;
      return;
    }
    if (
      indices.rua === -1 &&
      /(rua|endereco|logradouro|local|avenida|via)/.test(h)
    ) {
      indices.rua = idx;
      return;
    }
    if (indices.bairro === -1 && /(bairro|regiao|setor|localidade)/.test(h)) {
      indices.bairro = idx;
      return;
    }
    if (
      indices.problema === -1 &&
      /(problema|servico|descricao|demanda|tipo|solicit|assunto|atividade)/.test(h)
    ) {
      indices.problema = idx;
      return;
    }
    if (indices.observacao === -1 && /(obs|observacao|nota|status|situacao|coment)/.test(h)) {
      indices.observacao = idx;
    }
  });

  // Regra especifica para aba "Podas ": se a 1ª coluna vier com erro de cabecalho,
  // assume a coluna 0 como MEMORANDO.
  if (tratarPrimeiraComoMemorando && indices.memorando === -1) {
    if (
      indices.data !== 0 &&
      indices.rua !== 0 &&
      indices.bairro !== 0 &&
      indices.problema !== 0
    ) {
      indices.memorando = 0;
    }
  }

  // Fallbacks posicionais comuns caso a planilha nao tenha cabecalhos padronizados
  if (indices.memorando === -1 && indices.data !== 0 && indices.rua !== 0) {
    indices.memorando = 0;
  }
  if (indices.data === -1 && cabecalho.length >= 2) {
    const candidato = indices.memorando === 0 ? 1 : 0;
    if (candidato !== indices.rua && candidato !== indices.bairro) {
      indices.data = candidato;
    }
  }

  return indices;
}

function encontrarLinhaCabecalho(linhas: unknown[][]): number {
  const maxBusca = Math.min(linhas.length, 8);
  let melhorIndice = 0;
  let melhorPontuacao = -1;

  for (let i = 0; i < maxBusca; i++) {
    const linha = linhas[i] ?? [];
    let pontos = 0;
    for (const celula of linha) {
      const texto = removerAcentos(normalizarTextoSimples(celula)).toLowerCase();
      if (!texto) continue;
      if (/(memo|data|rua|endereco|bairro|problema|servico|local|obs)/.test(texto)) {
        pontos += 1;
      }
    }
    if (pontos > melhorPontuacao) {
      melhorPontuacao = pontos;
      melhorIndice = i;
    }
  }

  return melhorIndice;
}

export async function analisarPlanilhaExcel(file: File): Promise<ResultadoImportacaoExcel> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });

  const demandas: NovaDemandaPayload[] = [];
  const resumoAbas: ResumoAbaImportacao[] = [];
  const abasIgnoradas: string[] = [];
  const erros: ErroLinhaImportacao[] = [];
  const mapaBairrosNormalizados = new Map<string, string>();
  let totalInversoesCorrigidas = 0;
  let totalBairrosNormalizados = 0;

  for (const sheetName of workbook.SheetNames) {
    const mapping = resolverMapeamentoAba(sheetName);
    if (!mapping) {
      abasIgnoradas.push(sheetName);
      continue;
    }

    const sheet = workbook.Sheets[sheetName];
    const linhas = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: '',
      raw: true,
    });

    if (linhas.length <= 1) {
      resumoAbas.push({
        aba: sheetName,
        categoriaDestino:
          mapping.categoria === 'INFERIR' ? 'Inferida pelo problema' : mapping.categoria,
        statusDestino: mapping.status,
        totalLidas: 0,
        validas: 0,
        ignoradas: 0,
        inversoesCorrigidas: 0,
        bairrosNormalizados: 0,
      });
      continue;
    }

    const headerIdx = encontrarLinhaCabecalho(linhas);
    const cabecalho = linhas[headerIdx] ?? [];
    const cols = identificarColunas(cabecalho, mapping.tratarPrimeiraColunaComoMemorando);

    let totalLidas = 0;
    let validas = 0;
    let ignoradas = 0;
    let inversoesAba = 0;
    let bairrosAba = 0;

    for (let i = headerIdx + 1; i < linhas.length; i++) {
      const row = linhas[i] ?? [];
      const temConteudo = row.some((c) => normalizarTextoSimples(c) !== '');
      if (!temConteudo) continue;

      totalLidas++;

      const rawMemo = cols.memorando >= 0 ? row[cols.memorando] : '';
      const rawData = cols.data >= 0 ? row[cols.data] : '';
      const rawRua = cols.rua >= 0 ? row[cols.rua] : '';
      const rawBairro = cols.bairro >= 0 ? row[cols.bairro] : '';
      const rawProblema = cols.problema >= 0 ? row[cols.problema] : '';
      const rawObs = cols.observacao >= 0 ? row[cols.observacao] : '';

      const rua = normalizarTextoSimples(rawRua);
      const problemaOriginal = normalizarTextoSimples(rawProblema);
      const obsTexto = normalizarTextoSimples(rawObs);

      // Ignora linhas de rodape/totalizacao sem rua e sem problema
      if (!rua && !problemaOriginal) {
        ignoradas++;
        erros.push({
          aba: sheetName,
          linha: i + 1,
          motivo: 'Linha sem endereço (Rua) e sem descrição do problema.',
        });
        continue;
      }

      const { memorando, dataPedido, houveInversao } = detectarECorrigirInversao(
        rawMemo,
        rawData
      );
      if (houveInversao) {
        inversoesAba++;
        totalInversoesCorrigidas++;
      }

      const bairroBruto = normalizarTextoSimples(rawBairro);
      const bairro = normalizarBairro(bairroBruto);
      if (bairroBruto && bairroBruto !== bairro) {
        bairrosAba++;
        totalBairrosNormalizados++;
        if (!mapaBairrosNormalizados.has(bairroBruto) && mapaBairrosNormalizados.size < 25) {
          mapaBairrosNormalizados.set(bairroBruto, bairro);
        }
      }

      const problema =
        problemaOriginal ||
        (mapping.categoria === 'INFERIR' ? 'Serviço concluído' : mapping.categoria);

      const categoria: CategoriaDemanda =
        mapping.categoria === 'INFERIR'
          ? inferirCategoriaPorProblema(`${problema} ${obsTexto}`)
          : mapping.categoria;

      const observacoes = obsTexto
        ? [
            {
              texto: obsTexto,
              autor: 'Importação Excel',
              data: new Date().toISOString(),
            },
          ]
        : [];

      const concluido = mapping.status === 'Concluído';

      demandas.push({
        memorando,
        dataPedido,
        rua: rua || 'Endereço não informado',
        bairro,
        categoria,
        problema,
        status: mapping.status,
        observacoes,
        fotoConclusaoUrl: null,
        dataConclusao: concluido ? new Date().toISOString() : null,
        concluidoPor: concluido ? 'Importação Planilha' : null,
      });

      validas++;
    }

    resumoAbas.push({
      aba: sheetName,
      categoriaDestino:
        mapping.categoria === 'INFERIR' ? 'Inferida pelo problema' : mapping.categoria,
      statusDestino: mapping.status,
      totalLidas,
      validas,
      ignoradas,
      inversoesCorrigidas: inversoesAba,
      bairrosNormalizados: bairrosAba,
    });
  }

  return {
    nomeArquivo: file.name,
    demandas,
    resumoAbas,
    abasIgnoradas,
    erros,
    totalInversoesCorrigidas,
    totalBairrosNormalizados,
    exemplosBairrosNormalizados: Array.from(mapaBairrosNormalizados.entries()).map(
      ([original, padronizado]) => ({ original, padronizado })
    ),
  };
}
