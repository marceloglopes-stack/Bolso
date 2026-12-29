import type { Account, Category, CreditCard, Transaction } from '../types/bolso';
import {
  daysDiffFromToday,
  getCurrentMonthKey,
  getTodayIsoDate,
  isAllMonths,
} from './format';

export type StatementPeriodFilter = '7d' | 'mes' | 'anterior' | '90d' | 'todos';

export function getMonthTransactions(
  transactions: Transaction[],
  monthKey: string
): Transaction[] {
  if (isAllMonths(monthKey)) return transactions;
  return transactions.filter((tx) => tx.date.startsWith(monthKey));
}

export function computeMonthlyTotals(transactions: Transaction[]): {
  income: number;
  expenses: number;
} {
  let income = 0;
  let expenses = 0;
  for (const tx of transactions) {
    if (tx.isInvoicePayment) continue;
    if (tx.type === 'receita') income += tx.amount;
    if (tx.type === 'despesa') expenses += tx.amount;
  }
  return { income, expenses };
}

export function computeIncludedInitialSum(accounts: Account[]): number {
  return accounts
    .filter((a) => a.includeInDashboard)
    .reduce((sum, a) => sum + a.initialBalance, 0);
}

/**
 * Computes account balance from its initial balance plus transactions in the selected month.
 */
export function computeAccountBalance(
  accountId: string,
  accounts: Account[],
  monthTransactions: Transaction[]
): number {
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return 0;
  let balance = account.initialBalance;
  for (const tx of monthTransactions) {
    if (tx.accountKind === 'account' && tx.accountId === accountId) {
      if (tx.type === 'receita') balance += tx.amount;
      if (tx.type === 'despesa' || tx.type === 'transferencia') balance -= tx.amount;
    }
    if (tx.type === 'transferencia' && tx.destinationAccountId === accountId) {
      balance += tx.amount;
    }
  }
  return balance;
}

export function computeCardInvoiceStats(
  card: CreditCard,
  transactions: Transaction[],
  selectedMonth: string
): { invoiceTotal: number; isPaid: boolean; items: Transaction[] } {
  if (isAllMonths(selectedMonth)) {
    const items = transactions
      .filter((tx) => {
        if (tx.accountKind !== 'card' || tx.accountId !== card.id) return false;
        const invoiceMonth = tx.paidInvoiceMonth ?? tx.date.slice(0, 7);
        return !card.paidInvoiceMonths.includes(invoiceMonth);
      })
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

    const itemsSum = items.reduce((sum, tx) => sum + tx.amount, 0);
    const currentMonthKey = getCurrentMonthKey();
    const extraBase = card.paidInvoiceMonths.includes(currentMonthKey)
      ? 0
      : card.previousBalance;
    const invoiceTotal = itemsSum + extraBase;
    return {
      invoiceTotal,
      isPaid: items.length === 0 && extraBase === 0,
      items,
    };
  }

  const items = transactions
    .filter((tx) => {
      if (tx.accountKind !== 'card' || tx.accountId !== card.id) return false;
      if (tx.paidInvoiceMonth === selectedMonth) return true;
      return tx.date.startsWith(selectedMonth);
    })
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

  const itemsSum = items.reduce((sum, tx) => sum + tx.amount, 0);
  const isPaid = card.paidInvoiceMonths.includes(selectedMonth);
  const extraBase = selectedMonth === getCurrentMonthKey() ? card.previousBalance : 0;
  return {
    invoiceTotal: isPaid ? 0 : itemsSum + extraBase,
    isPaid,
    items,
  };
}

export function resolveValidCategoryFilter(
  filterId: string,
  categories: Category[]
): string {
  if (
    filterId === 'todas' ||
    filterId === 'receita' ||
    filterId === 'transferencia' ||
    filterId === 'saude-lazer'
  ) {
    return filterId;
  }
  return categories.some((c) => c.id === filterId) ? filterId : 'todas';
}

export function getStatementReferenceDate(transactions: Transaction[]): string {
  const todayIso = getTodayIsoDate();
  const latest = transactions.reduce(
    (max, tx) => (tx.date > max ? tx.date : max),
    todayIso
  );
  return latest > todayIso ? latest : todayIso;
}

export function filterStatementTransactions(params: {
  transactions: Transaction[];
  categories: Category[];
  periodFilter: StatementPeriodFilter;
  selectedMonth: string;
  prevMonthKey: string;
  categoryFilter: string;
  query: string;
  referenceAnchorDate: string;
}): Transaction[] {
  const {
    transactions,
    categories,
    periodFilter,
    selectedMonth,
    prevMonthKey,
    categoryFilter,
    query,
    referenceAnchorDate,
  } = params;
  const q = query.trim().toLowerCase();

  return transactions
    .filter((tx) => {
      if (periodFilter === '7d') {
        const diff = daysDiffFromToday(tx.date, referenceAnchorDate);
        if (diff < 0 || diff > 7) return false;
      } else if (periodFilter === 'mes') {
        if (!isAllMonths(selectedMonth) && !tx.date.startsWith(selectedMonth)) return false;
      } else if (periodFilter === 'anterior') {
        if (!tx.date.startsWith(prevMonthKey)) return false;
      } else if (periodFilter === '90d') {
        const diff = daysDiffFromToday(tx.date, referenceAnchorDate);
        if (diff < 0 || diff > 90) return false;
      }

      if (categoryFilter !== 'todas') {
        if (categoryFilter === 'receita') {
          if (tx.type !== 'receita') return false;
        } else if (categoryFilter === 'transferencia') {
          if (tx.type !== 'transferencia') return false;
        } else if (categoryFilter === 'saude-lazer') {
          if (tx.categoryId !== 'saude' && tx.categoryId !== 'lazer') return false;
        } else if (tx.type === 'transferencia' || tx.categoryId !== categoryFilter) {
          return false;
        }
      }

      if (q) {
        const catName =
          tx.type === 'transferencia'
            ? 'Transferência'
            : categories.find((c) => c.id === tx.categoryId)?.name ?? '';
        const haystack = `${tx.description} ${catName} ${tx.paymentMethodLabel}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    })
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
}

export function groupTransactionsByDate(
  transactions: Transaction[]
): [string, Transaction[]][] {
  const map = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const list = map.get(tx.date) ?? [];
    list.push(tx);
    map.set(tx.date, list);
  }
  return Array.from(map.entries());
}
