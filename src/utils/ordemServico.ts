import { Demanda } from '../types/demanda';
import { calcularDiasAberto, formatarDataBR, hojeISO } from './atraso';

/**
 * Gera texto formatado pronto para colar no grupo de WhatsApp da equipe,
 * agrupando por Bairro e Categoria com emojis e negrito padrao WhatsApp.
 */
export function gerarTextoWhatsApp(demandas: Demanda[]): string {
  if (demandas.length === 0) return '';

  const dataHoje = formatarDataBR(hojeISO());
  const categoriasUnicas = Array.from(new Set(demandas.map((d) => d.categoria)));
  const bairrosUnicos = Array.from(new Set(demandas.map((d) => d.bairro)));

  const linhas: string[] = [];
  linhas.push(`📋 *ORDEM DE SERVIÇO — ROTEIRO DO DIA (${dataHoje})*`);
  linhas.push(`🛠️ *Categoria:* ${categoriasUnicas.join(', ')}`);
  linhas.push(`📍 *Bairro(s):* ${bairrosUnicos.join(', ')}`);
  linhas.push(`📦 *Total de demandas:* ${demandas.length}`);
  linhas.push('');

  // Agrupa por bairro para facilitar a logistica de deslocamento
  const porBairro = new Map<string, Demanda[]>();
  for (const item of demandas) {
    const lista = porBairro.get(item.bairro) ?? [];
    lista.push(item);
    porBairro.set(item.bairro, lista);
  }

  let contador = 1;
  for (const [bairro, itens] of porBairro.entries()) {
    linhas.push(`🏘️ *BAIRRO: ${bairro.toUpperCase()}*`);
    for (const d of itens) {
      const dias = calcularDiasAberto(d.dataPedido);
      const alerta = d.status !== 'Concluído' && dias > 60 ? ' 🔴' : d.status !== 'Concluído' && dias > 15 ? ' 🟡' : '';
      linhas.push(
        `*${contador}.* ${d.rua}${alerta}`
      );
      linhas.push(`   • Serviço: ${d.problema} _(${d.categoria})_`);
      linhas.push(`   • Memorando: *${d.memorando}* | Pedido: ${formatarDataBR(d.dataPedido)}`);
      contador++;
    }
    linhas.push('');
  }

  linhas.push('✅ _Ao finalizar cada ponto, registrar foto e baixa no sistema._');
  return linhas.join('\n').trim();
}

export async function copiarTextoAreaTransferencia(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // Fallback abaixo
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = texto;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function gerarUrlGoogleMaps(rua: string, bairro: string): string {
  const query = encodeURIComponent(`${rua}, ${bairro}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}
