import type { CreditCard, Transaction } from '../types/bolso';
import { computeCardInvoiceStats } from './finance';
import { DEFAULT_MONTH_KEY, formatBRL, formatShortDate, getNextMonthKey } from './format';

export const REMINDER_DAY_OPTIONS = [1, 2, 3, 5, 7] as const;

export type DueAlertStatus = 'overdue' | 'due-today' | 'upcoming';

export interface DueAlert {
  id: string;
  kind: 'card-invoice' | 'bill';
  title: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  daysUntil: number; // < 0 overdue, 0 today, > 0 upcoming
  status: DueAlertStatus;
  cardId?: string;
  monthKey?: string;
  transactionId?: string;
}

export function getLocalTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function getCardInvoiceDueDate(card: CreditCard, monthKey: string): string {
  const dueMonthKey = card.dueDay < card.closingDay ? getNextMonthKey(monthKey) : monthKey;
  const [yearStr, monthStr] = dueMonthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return `${dueMonthKey}-${String(card.dueDay).padStart(2, '0')}`;
  const clampedDay = Math.min(Math.max(1, card.dueDay), getDaysInMonth(year, month));
  return `${dueMonthKey}-${String(clampedDay).padStart(2, '0')}`;
}

export function daysUntilDate(targetIsoDate: string, todayIsoDate: string = getLocalTodayIsoDate()): number {
  const today = new Date(`${todayIsoDate}T12:00:00`).getTime();
  const target = new Date(`${targetIsoDate}T12:00:00`).getTime();
  if (!Number.isFinite(today) || !Number.isFinite(target)) return Number.POSITIVE_INFINITY;
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function classifyStatus(daysUntil: number): DueAlertStatus {
  if (daysUntil < 0) return 'overdue';
  if (daysUntil === 0) return 'due-today';
  return 'upcoming';
}

export function formatDueRelativeLabel(daysUntil: number, dueDate: string): string {
  const dateLabel = formatShortDate(dueDate);
  if (daysUntil < 0) {
    const abs = Math.abs(daysUntil);
    return abs === 1
      ? `Vencida há 1 dia · ${dateLabel}`
      : `Vencida há ${abs} dias · ${dateLabel}`;
  }
  if (daysUntil === 0) return `Vence hoje · ${dateLabel}`;
  if (daysUntil === 1) return `Vence amanhã · ${dateLabel}`;
  return `Vence em ${daysUntil} dias · ${dateLabel}`;
}

export function computeDueAlerts(params: {
  cards: CreditCard[];
  transactions: Transaction[];
  reminderDaysBefore: number;
  todayIso?: string;
}): DueAlert[] {
  const { cards, transactions, reminderDaysBefore, todayIso = getLocalTodayIsoDate() } = params;
  const alerts: DueAlert[] = [];

  // Candidate invoice months: current real month, default demo month, and months present in card tx
  const currentMonthKey = todayIso.slice(0, 7);
  const candidateMonths = new Set<string>([currentMonthKey, DEFAULT_MONTH_KEY]);
  for (const tx of transactions) {
    if (tx.accountKind === 'card') {
      candidateMonths.add(tx.paidInvoiceMonth ?? tx.date.slice(0, 7));
    }
  }

  for (const card of cards) {
    for (const monthKey of candidateMonths) {
      const stats = computeCardInvoiceStats(card, transactions, monthKey);
      if (stats.isPaid || stats.invoiceTotal <= 0) continue;

      const dueDate = getCardInvoiceDueDate(card, monthKey);
      const daysUntil = daysUntilDate(dueDate, todayIso);
      if (daysUntil > reminderDaysBefore) continue;

      alerts.push({
        id: `card:${card.id}:${monthKey}`,
        kind: 'card-invoice',
        title: `Fatura ${card.name}`,
        amount: stats.invoiceTotal,
        dueDate,
        daysUntil,
        status: classifyStatus(daysUntil),
        cardId: card.id,
        monthKey,
      });
    }
  }

  // Scheduled unpaid expense bills
  for (const tx of transactions) {
    if (tx.type !== 'despesa' || tx.isInvoicePayment || !tx.dueDate || tx.isPaid !== false) {
      continue;
    }
    const daysUntil = daysUntilDate(tx.dueDate, todayIso);
    if (daysUntil > reminderDaysBefore) continue;

    alerts.push({
      id: `tx:${tx.id}`,
      kind: 'bill',
      title: tx.description,
      amount: tx.amount,
      dueDate: tx.dueDate,
      daysUntil,
      status: classifyStatus(daysUntil),
      transactionId: tx.id,
    });
  }

  return alerts.sort((a, b) => {
    if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil;
    return b.amount - a.amount;
  });
}

export function buildAlertReadKey(alert: Pick<DueAlert, 'id' | 'status' | 'dueDate'>): string {
  return `${alert.id}:${alert.status}:${alert.dueDate}`;
}

export function buildAlertsDigestSignature(alerts: DueAlert[], todayIso: string): string {
  const ids = alerts
    .map((a) => buildAlertReadKey(a))
    .sort()
    .join('|');
  return `${todayIso}::${ids}`;
}

export function summarizeDueAlerts(
  alerts: DueAlert[],
  hideAmounts: boolean
): { title: string; body: string } {
  const overdue = alerts.filter((a) => a.status === 'overdue');
  const dueToday = alerts.filter((a) => a.status === 'due-today');
  const upcoming = alerts.filter((a) => a.status === 'upcoming');

  const parts: string[] = [];
  if (overdue.length > 0) {
    parts.push(overdue.length === 1 ? '1 em atraso' : `${overdue.length} em atraso`);
  }
  if (dueToday.length > 0) {
    parts.push(dueToday.length === 1 ? '1 vence hoje' : `${dueToday.length} vencem hoje`);
  }
  if (upcoming.length > 0) {
    parts.push(upcoming.length === 1 ? '1 a vencer' : `${upcoming.length} a vencer`);
  }

  const title =
    overdue.length > 0
      ? 'Bolso · Contas em atraso'
      : dueToday.length > 0
      ? 'Bolso · Vencimento hoje'
      : 'Bolso · Lembrete de vencimentos';

  const totalAmount = alerts.reduce((sum, a) => sum + a.amount, 0);
  const summary = parts.join(' · ');
  const body = hideAmounts
    ? `${summary}. Abra o Bolso para revisar.`
    : `${summary} (${formatBRL(totalAmount)}). Toque para revisar.`;

  return { title, body };
}
