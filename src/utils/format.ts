import type { ColorToken, MonthOption, Transaction } from '../types/bolso';

export const LONG_MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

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

export const ALL_MONTHS_KEY = 'todos';
export const DEFAULT_ACCOUNT_ID = 'conta-principal';

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayIsoDate(ref: Date = new Date()): string {
  return toLocalIsoDate(ref);
}

export function getYesterdayIsoDate(ref: Date = new Date()): string {
  const yesterday = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - 1);
  return toLocalIsoDate(yesterday);
}

export function getCurrentMonthKey(ref: Date = new Date()): string {
  const y = ref.getFullYear();
  const m = String(ref.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getCurrentTimeHHMM(ref: Date = new Date()): string {
  const h = String(ref.getHours()).padStart(2, '0');
  const m = String(ref.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function buildDateInMonth(monthKey: string, day: number): string {
  const safeMonth = isValidMonthKey(monthKey) ? monthKey : getCurrentMonthKey();
  const [yearStr, monthStr] = safeMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const maxDay = getDaysInMonth(year, month);
  const clampedDay = Math.min(Math.max(1, Math.trunc(day)), maxDay);
  return `${safeMonth}-${String(clampedDay).padStart(2, '0')}`;
}

export function isValidMonthKey(monthKey: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey);
}

export function buildMonthOption(monthKey: string, ref: Date = new Date()): MonthOption {
  const currentKey = getCurrentMonthKey(ref);
  const currentYear = ref.getFullYear();
  const safeKey = isValidMonthKey(monthKey) ? monthKey : currentKey;
  const [yearStr, monthStr] = safeKey.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  const baseName = LONG_MONTHS[monthIdx] ?? LONG_MONTHS[0];
  const label = year !== currentYear ? `${baseName} ${year}` : baseName;
  const shortLabel = SHORT_MONTHS[monthIdx] ?? SHORT_MONTHS[0];
  const daysLeft =
    safeKey === currentKey
      ? Math.max(0, new Date(year, monthIdx + 1, 0).getDate() - ref.getDate())
      : 0;

  return { key: safeKey, label, shortLabel, daysLeft };
}

export function getAvailableMonths(
  transactions: Pick<Transaction, 'date'>[] = [],
  ref: Date = new Date()
): MonthOption[] {
  const keys = new Set<string>();
  let cursor = getCurrentMonthKey(ref);
  for (let i = 0; i < 3; i += 1) {
    keys.add(cursor);
    cursor = getPreviousMonthKey(cursor);
  }
  for (const tx of transactions) {
    const key = tx.date.slice(0, 7);
    if (isValidMonthKey(key)) keys.add(key);
  }
  return Array.from(keys)
    .sort((a, b) => b.localeCompare(a))
    .map((key) => buildMonthOption(key, ref));
}

export function isAllMonths(monthKey: string): boolean {
  return monthKey === ALL_MONTHS_KEY;
}

export function resolveConcreteMonthKey(monthKey: string): string {
  return isAllMonths(monthKey) || !isValidMonthKey(monthKey)
    ? getCurrentMonthKey()
    : monthKey;
}

export function getMonthOptionLabel(monthKey: string, availableMonths?: MonthOption[]): string {
  if (isAllMonths(monthKey)) return 'Todos';
  const match = availableMonths?.find((m) => m.key === monthKey);
  return match ? match.label : buildMonthOption(monthKey).label;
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
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const shortDayMonth = `${String(d).padStart(2, '0')} ${SHORT_MONTHS[m - 1] ?? ''}`;
  if (isoDate === getTodayIsoDate()) return `Hoje, ${shortDayMonth}`;
  if (isoDate === getYesterdayIsoDate()) return `Ontem, ${shortDayMonth}`;
  const currentYear = new Date().getFullYear();
  const suffix = y !== currentYear ? ` ${y}` : '';
  return `${shortDayMonth}${suffix}`;
}

export function formatShortDate(isoDate: string): string {
  if (isoDate === getTodayIsoDate()) return 'Hoje';
  if (isoDate === getYesterdayIsoDate()) return 'Ontem';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const currentYear = new Date().getFullYear();
  const suffix = y !== currentYear ? ` ${y}` : '';
  return `${String(d).padStart(2, '0')} ${SHORT_MONTHS[m - 1] ?? ''}${suffix}`;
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

export function daysDiffFromToday(isoDate: string, refIsoDate: string = getTodayIsoDate()): number {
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
