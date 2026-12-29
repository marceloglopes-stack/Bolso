import { ColorToken, MonthOption, Transaction } from '../types/bolso';

export const AVAILABLE_MONTHS: MonthOption[] = [
  { key: '2026-12', label: 'Dezembro', shortLabel: 'dez', daysLeft: 6 },
  { key: '2026-11', label: 'Novembro', shortLabel: 'nov', daysLeft: 0 },
  { key: '2026-10', label: 'Outubro', shortLabel: 'out', daysLeft: 0 },
];

export const SHORT_MONTHS = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
] as const;

export const DEFAULT_MONTH_KEY = '2026-12';
export const ALL_MONTHS_KEY = 'todos';
export const DEFAULT_ACCOUNT_ID = 'conta-principal';
export const REFERENCE_TODAY = '2026-12-25';
export const REFERENCE_YESTERDAY = '2026-12-24';

export function isAllMonths(monthKey: string): boolean {
  return monthKey === ALL_MONTHS_KEY;
}

export function resolveConcreteMonthKey(monthKey: string): string {
  return isAllMonths(monthKey) || !/^\d{4}-\d{2}$/.test(monthKey)
    ? DEFAULT_MONTH_KEY
    : monthKey;
}

export function getMonthOptionLabel(monthKey: string): string {
  if (isAllMonths(monthKey)) return 'Todos';
  return AVAILABLE_MONTHS.find((m) => m.key === monthKey)?.label ?? AVAILABLE_MONTHS[0].label;
}

export function resolveFallbackAccountId(accounts: { id: string }[]): string {
  return accounts[0]?.id ?? DEFAULT_ACCOUNT_ID;
}

export function formatBRL(value: number, options?: { showSign?: boolean; forceMinus?: boolean }): string {
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (options?.forceMinus) return `- R$ ${formatted}`;
  if (options?.showSign) {
    if (value > 0) return `+ R$ ${formatted}`;
    if (value < 0) return `- R$ ${formatted}`;
  }
  return value < 0 ? `- R$ ${formatted}` : `R$ ${formatted}`;
}

export function formatBRLInput(value: number): string {
  return Math.abs(value).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function parseBRLInput(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '');
  if (!cleaned) return 0;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;
  if (lastComma > lastDot) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma && cleaned.split('.').length === 2 && cleaned.length - lastDot <= 3) {
    normalized = cleaned;
  } else {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  }
  const num = Number.parseFloat(normalized);
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : 0;
}

export function validatePositiveAmount(
  raw: string,
  message = 'Informe um valor maior que zero.'
): { value: number; error: string | null } {
  const value = parseBRLInput(raw);
  if (value <= 0) return { value: 0, error: message };
  return { value, error: null };
}

export function parseSourceKey(value: string): { kind: 'account' | 'card'; id: string } {
  const colonIdx = value.indexOf(':');
  if (colonIdx === -1) return { kind: 'account', id: value };
  const prefix = value.slice(0, colonIdx);
  const id = value.slice(colonIdx + 1);
  return { kind: prefix === 'card' ? 'card' : 'account', id };
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'MS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getFirstName(name: string): string {
  return name.trim().split(/\s+/)[0] || 'Marina';
}

export function formatDayHeading(isoDate: string): string {
  if (isoDate === REFERENCE_TODAY) return 'Hoje, 25 dez';
  if (isoDate === REFERENCE_YESTERDAY) return 'Ontem, 24 dez';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const suffix = y !== 2026 ? ` ${y}` : '';
  return `${String(d).padStart(2, '0')} ${SHORT_MONTHS[m - 1] ?? ''}${suffix}`;
}

export function formatShortDate(isoDate: string): string {
  if (isoDate === REFERENCE_TODAY) return 'Hoje';
  if (isoDate === REFERENCE_YESTERDAY) return 'Ontem';
  const [, m, d] = isoDate.split('-').map(Number);
  if (!m || !d) return isoDate;
  return `${String(d).padStart(2, '0')} ${SHORT_MONTHS[m - 1] ?? ''}`;
}

export function getPreviousMonthKey(monthKey: string): string {
  const safeKey = resolveConcreteMonthKey(monthKey);
  const [yearStr, monthStr] = safeKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (month === 1) return `${year - 1}-12`;
  return `${year}-${String(month - 1).padStart(2, '0')}`;
}

export function getNextMonthKey(monthKey: string): string {
  const safeKey = resolveConcreteMonthKey(monthKey);
  const [yearStr, monthStr] = safeKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (month === 12) return `${year + 1}-01`;
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

export function formatDayWithMonthShort(day: number, monthKey: string): string {
  const safeKey = resolveConcreteMonthKey(monthKey);
  const [, monthStr] = safeKey.split('-');
  const monthIndex = Number(monthStr) - 1;
  const monthLabel = SHORT_MONTHS[monthIndex] ?? SHORT_MONTHS[0];
  return `${String(day).padStart(2, '0')} ${monthLabel}`;
}

export function daysDiffFromToday(isoDate: string, refIsoDate: string = REFERENCE_TODAY): number {
  const ref = new Date(`${refIsoDate}T12:00:00`).getTime();
  const target = new Date(`${isoDate}T12:00:00`).getTime();
  if (!Number.isFinite(ref) || !Number.isFinite(target)) return Number.POSITIVE_INFINITY;
  return Math.round((ref - target) / (1000 * 60 * 60 * 24));
}

export function getColorTokenClasses(token: ColorToken): {
  bgSolid: string;
  fgSolid: string;
  bgSoft: string;
  fgSoft: string;
} {
  switch (token) {
    case 'primary':
      return {
        bgSolid: 'bg-primary',
        fgSolid: 'text-on-primary',
        bgSoft: 'bg-surface-variant',
        fgSoft: 'text-primary',
      };
    case 'primary-container':
      return {
        bgSolid: 'bg-primary-container',
        fgSolid: 'text-on-primary-container',
        bgSoft: 'bg-surface-variant',
        fgSoft: 'text-primary',
      };
    case 'secondary':
      return {
        bgSolid: 'bg-secondary',
        fgSolid: 'text-on-secondary',
        bgSoft: 'bg-secondary-container/30 dark:bg-secondary-container/40',
        fgSoft: 'text-secondary',
      };
    case 'secondary-container':
      return {
        bgSolid: 'bg-secondary-container',
        fgSolid: 'text-on-secondary-container',
        bgSoft: 'bg-secondary-container/80',
        fgSoft: 'text-on-secondary-container',
      };
    case 'tertiary':
      return {
        bgSolid: 'bg-tertiary',
        fgSolid: 'text-on-tertiary',
        bgSoft: 'bg-tertiary/15 dark:bg-tertiary/25',
        fgSoft: 'text-tertiary',
      };
    case 'inverse':
    default:
      return {
        bgSolid: 'bg-inverse-surface',
        fgSolid: 'text-inverse-on-surface',
        bgSoft: 'bg-surface-container-low',
        fgSoft: 'text-on-surface',
      };
  }
}

export function maskValue(formatted: string, hidden: boolean, compact = false): string {
  if (!hidden) return formatted;
  return compact ? '••••' : '••••••';
}

export function exportTransactionsCSV(transactions: Transaction[], getCategoryName: (id: string) => string): void {
  if (transactions.length === 0) return;
  const header = ['Data', 'Hora', 'Tipo', 'Descrição', 'Categoria', 'Meio', 'Valor (BRL)'];
  const rows = transactions.map((tx) => {
    const tipoLabel = tx.isInvoicePayment ? 'pagamento_fatura' : tx.type;
    const categoryLabel = tx.type === 'transferencia' ? 'Transferência' : getCategoryName(tx.categoryId);
    const amountLabel =
      tx.type === 'despesa' ? `-${tx.amount.toFixed(2)}` : tx.amount.toFixed(2);
    return [
      tx.date,
      tx.time,
      tipoLabel,
      `"${tx.description.replace(/"/g, '""')}"`,
      `"${categoryLabel.replace(/"/g, '""')}"`,
      `"${tx.paymentMethodLabel.replace(/"/g, '""')}"`,
      amountLabel,
    ];
  });
  const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'bolso-extrato.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
