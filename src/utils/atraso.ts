import { Demanda, FaixaAtraso } from '../types/demanda';

export function hojeISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calcularDiasAberto(dataPedidoISO: string): number {
  if (!dataPedidoISO) return 0;
  const match = dataPedidoISO.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return 0;

  const pedido = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const agora = new Date();
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());

  const diffMs = hoje.getTime() - pedido.getTime();
  const dias = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return Math.max(0, dias);
}

export function obterFaixaAtraso(demanda: Pick<Demanda, 'dataPedido' | 'status'>): Exclude<FaixaAtraso, 'todas'> | null {
  if (demanda.status === 'Concluído') return null;
  const dias = calcularDiasAberto(demanda.dataPedido);
  if (dias <= 15) return 'verde';
  if (dias <= 60) return 'amarelo';
  return 'vermelho';
}

export function formatarDataBR(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('pt-BR');
}

export function formatarDataHoraBR(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) return '—';
  const d = new Date(isoDateTime);
  if (Number.isNaN(d.getTime())) return formatarDataBR(isoDateTime);
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
