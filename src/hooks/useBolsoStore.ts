import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createInitialState } from '../data/seed';
import type {
  Account,
  AppState,
  Budget,
  Category,
  CreditCard,
  Goal,
  Transaction,
  UserProfile,
} from '../types/bolso';
import {
  computeAccountBalance,
  computeIncludedInitialSum,
  computeMonthlyTotals,
  getMonthTransactions,
} from '../utils/finance';
import {
  buildDateInMonth,
  getAvailableMonths,
  getCurrentMonthKey,
  getCurrentTimeHHMM,
  getInitials,
  getTodayIsoDate,
  isAllMonths,
  isValidMonthKey,
} from '../utils/format';
import { clearDailyDigest } from '../utils/notifications';
import {
  generateId,
  loadInitialState,
  removeStoredState,
  saveStateToStorage,
} from '../utils/storage';

export function useBolsoStore() {
  const [initialState] = useState<AppState>(() => loadInitialState());
  const [state, setState] = useState<AppState>(initialState);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());
  const [hideBalances, setHideBalances] = useState<boolean>(
    initialState.user.hideBalancesOnOpen
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const storageErrorShownRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const result = saveStateToStorage(state);
    if (!result.ok && !storageErrorShownRef.current) {
      storageErrorShownRef.current = true;
      showToast('Não foi possível salvar os dados localmente.');
    } else if (result.ok) {
      storageErrorShownRef.current = false;
    }
  }, [state, showToast]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.user.darkMode);
  }, [state.user.darkMode]);

  const availableMonths = useMemo(
    () => getAvailableMonths(state.transactions),
    [state.transactions]
  );

  const monthTransactions = useMemo(
    () => getMonthTransactions(state.transactions, selectedMonth),
    [state.transactions, selectedMonth]
  );

  const { income: monthIncome, expenses: monthExpenses } = useMemo(
    () => computeMonthlyTotals(monthTransactions),
    [monthTransactions]
  );

  const includedInitialSum = useMemo(
    () => computeIncludedInitialSum(state.accounts),
    [state.accounts]
  );

  const availableBalance = useMemo(
    () => includedInitialSum + monthIncome - monthExpenses,
    [includedInitialSum, monthIncome, monthExpenses]
  );

  const getAccountBalance = useCallback(
    (accountId: string) => computeAccountBalance(accountId, state.accounts, monthTransactions),
    [state.accounts, monthTransactions]
  );

  const saveTransaction = useCallback(
    (payload: Omit<Transaction, 'id'>, existingId?: string) => {
      if (existingId) {
        setState((prev) => ({
          ...prev,
          transactions: prev.transactions.map((tx) =>
            tx.id === existingId ? { ...payload, id: existingId } : tx
          ),
        }));
        showToast('Lançamento atualizado');
      } else {
        const newTx: Transaction = { ...payload, id: generateId('tx') };
        setState((prev) => ({ ...prev, transactions: [newTx, ...prev.transactions] }));
        showToast(
          payload.type === 'receita'
            ? 'Receita registrada'
            : payload.type === 'transferencia'
            ? 'Transferência registrada'
            : 'Despesa registrada'
        );
      }
      const txMonth = payload.date.slice(0, 7);
      if (
        !isAllMonths(selectedMonth) &&
        txMonth !== selectedMonth &&
        isValidMonthKey(txMonth)
      ) {
        setSelectedMonth(txMonth);
      }
    },
    [selectedMonth, showToast]
  );

  const deleteTransaction = useCallback(
    (txId: string) => {
      setState((prev) => {
        const target = prev.transactions.find((tx) => tx.id === txId);
        const targetInvoiceMonth = target?.paidInvoiceMonth ?? target?.date.slice(0, 7);
        const nextCards =
          target?.isInvoicePayment && target.paidCardId && targetInvoiceMonth
            ? prev.cards.map((c) =>
                c.id === target.paidCardId
                  ? {
                      ...c,
                      paidInvoiceMonths: c.paidInvoiceMonths.filter(
                        (m) => m !== targetInvoiceMonth
                      ),
                    }
                  : c
              )
            : prev.cards;
        return {
          ...prev,
          cards: nextCards,
          transactions: prev.transactions.filter((tx) => tx.id !== txId),
        };
      });
      showToast('Lançamento excluído');
    },
    [showToast]
  );

  const markTransactionPaid = useCallback(
    (txId: string) => {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((tx) =>
          tx.id === txId ? { ...tx, isPaid: true } : tx
        ),
      }));
      showToast('Conta marcada como paga');
    },
    [showToast]
  );

  const payInvoice = useCallback(
    (cardId: string, accountId: string, amount: number, monthKey: string) => {
      const card = state.cards.find((c) => c.id === cardId);
      if (!card || amount <= 0 || card.paidInvoiceMonths.includes(monthKey)) return;
      const validAccountId =
        state.accounts.find((a) => a.id === accountId)?.id ?? state.accounts[0]?.id;
      if (!validAccountId) return;

      const now = new Date();
      const paymentDate =
        monthKey === getCurrentMonthKey(now)
          ? getTodayIsoDate(now)
          : buildDateInMonth(monthKey, now.getDate());

      const paymentTx: Transaction = {
        id: generateId('tx-pay'),
        type: 'despesa',
        amount,
        description: `Pagamento fatura ${card.name}`,
        categoryId: 'outros',
        date: paymentDate,
        time: getCurrentTimeHHMM(now),
        accountId: validAccountId,
        accountKind: 'account',
        paymentMethodLabel: 'Pagamento de fatura',
        recurring: false,
        paidInvoiceMonth: monthKey,
        isInvoicePayment: true,
        paidCardId: cardId,
      };

      setState((prev) => ({
        ...prev,
        cards: prev.cards.map((c) =>
          c.id === cardId && !c.paidInvoiceMonths.includes(monthKey)
            ? { ...c, paidInvoiceMonths: [...c.paidInvoiceMonths, monthKey] }
            : c
        ),
        transactions: [paymentTx, ...prev.transactions],
      }));
      showToast(`Fatura ${card.name} marcada como paga`);
    },
    [state.cards, state.accounts, showToast]
  );

  const saveCard = useCallback(
    (payload: Omit<CreditCard, 'id'>, existingId?: string) => {
      if (existingId) {
        setState((prev) => ({
          ...prev,
          cards: prev.cards.map((c) => (c.id === existingId ? { ...payload, id: existingId } : c)),
        }));
        showToast(`Cartão ${payload.name} atualizado`);
      } else {
        const newCard: CreditCard = { ...payload, id: generateId('card') };
        setState((prev) => ({ ...prev, cards: [...prev.cards, newCard] }));
        showToast(`Cartão ${newCard.name} adicionado`);
      }
    },
    [showToast]
  );

  const deleteCard = useCallback(
    (cardId: string) => {
      setState((prev) => ({ ...prev, cards: prev.cards.filter((c) => c.id !== cardId) }));
      showToast('Cartão removido');
    },
    [showToast]
  );

  const saveAccount = useCallback(
    (payload: Omit<Account, 'id'>, existingId?: string) => {
      if (existingId) {
        setState((prev) => ({
          ...prev,
          accounts: prev.accounts.map((a) =>
            a.id === existingId ? { ...payload, id: existingId } : a
          ),
        }));
        showToast(`Conta ${payload.name} atualizada`);
      } else {
        const newAccount: Account = { ...payload, id: generateId('acc') };
        setState((prev) => ({ ...prev, accounts: [...prev.accounts, newAccount] }));
        showToast(`Conta ${newAccount.name} adicionada`);
      }
    },
    [showToast]
  );

  const deleteAccount = useCallback(
    (accountId: string) => {
      setState((prev) => {
        const remaining = prev.accounts.filter((a) => a.id !== accountId);
        if (remaining.length === 0) return prev;
        const fallbackId = remaining[0].id;
        return {
          ...prev,
          accounts: remaining,
          cards: prev.cards.map((c) =>
            c.debitAccountId === accountId ? { ...c, debitAccountId: fallbackId } : c
          ),
          goals: prev.goals.map((g) =>
            g.accountId === accountId ? { ...g, accountId: fallbackId } : g
          ),
        };
      });
      showToast('Conta removida');
    },
    [showToast]
  );

  const saveCategory = useCallback(
    (payload: Omit<Category, 'id'>, existingId?: string) => {
      if (existingId) {
        setState((prev) => ({
          ...prev,
          categories: prev.categories.map((c) =>
            c.id === existingId ? { ...payload, id: existingId, isDefault: c.isDefault } : c
          ),
        }));
        showToast(`Categoria ${payload.name} atualizada`);
      } else {
        const slug = payload.name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
        const newCat: Category = {
          ...payload,
          id: generateId(slug || 'cat'),
        };
        setState((prev) => ({ ...prev, categories: [...prev.categories, newCat] }));
        showToast(`Categoria ${newCat.name} criada`);
      }
    },
    [showToast]
  );

  const deleteCategory = useCallback(
    (categoryId: string) => {
      setState((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== categoryId),
        budgets: prev.budgets.filter((b) => b.categoryId !== categoryId),
        transactions: prev.transactions.map((tx) =>
          tx.categoryId === categoryId ? { ...tx, categoryId: 'outros' } : tx
        ),
      }));
      showToast('Categoria removida');
    },
    [showToast]
  );

  const saveBudget = useCallback(
    (payload: Omit<Budget, 'id'>, existingId?: string) => {
      setState((prev) => {
        if (existingId) {
          const withoutConflict = prev.budgets.filter(
            (b) => b.id === existingId || b.categoryId !== payload.categoryId
          );
          return {
            ...prev,
            budgets: withoutConflict.map((b) =>
              b.id === existingId ? { ...payload, id: existingId } : b
            ),
          };
        }
        const exists = prev.budgets.find((b) => b.categoryId === payload.categoryId);
        if (exists) {
          return {
            ...prev,
            budgets: prev.budgets.map((b) =>
              b.categoryId === payload.categoryId ? { ...payload, id: b.id } : b
            ),
          };
        }
        return {
          ...prev,
          budgets: [...prev.budgets, { ...payload, id: generateId('bud') }],
        };
      });
      showToast(existingId ? 'Orçamento atualizado' : 'Orçamento salvo');
    },
    [showToast]
  );

  const deleteBudget = useCallback(
    (budgetId: string) => {
      setState((prev) => ({ ...prev, budgets: prev.budgets.filter((b) => b.id !== budgetId) }));
      showToast('Orçamento removido');
    },
    [showToast]
  );

  const saveGoal = useCallback(
    (payload: Omit<Goal, 'id'>, existingId?: string) => {
      if (existingId) {
        setState((prev) => ({
          ...prev,
          goals: prev.goals.map((g) => (g.id === existingId ? { ...payload, id: existingId } : g)),
        }));
        showToast(`Meta "${payload.name}" atualizada`);
      } else {
        const newGoal: Goal = { ...payload, id: generateId('goal') };
        setState((prev) => ({ ...prev, goals: [...prev.goals, newGoal] }));
        showToast(`Meta "${newGoal.name}" criada`);
      }
    },
    [showToast]
  );

  const depositGoal = useCallback(
    (goalId: string, amount: number) => {
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId ? { ...g, currentAmount: g.currentAmount + amount } : g
        ),
      }));
      showToast('Aporte registrado na meta');
    },
    [showToast]
  );

  const deleteGoal = useCallback(
    (goalId: string) => {
      setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== goalId) }));
      showToast('Meta removida');
    },
    [showToast]
  );

  const updateUser = useCallback(
    (patch: Partial<UserProfile>, silent = false) => {
      setState((prev) => {
        const nextName = patch.name ?? prev.user.name;
        return {
          ...prev,
          user: {
            ...prev.user,
            ...patch,
            name: nextName,
            initials: patch.initials ?? (patch.name ? getInitials(nextName) : prev.user.initials),
          },
        };
      });
      if (typeof patch.hideBalancesOnOpen === 'boolean') {
        setHideBalances(patch.hideBalancesOnOpen);
      }
      if (!silent) showToast('Preferências salvas');
    },
    [showToast]
  );

  const clearTransactionsAndBalances = useCallback(() => {
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        readAlertKeys: [],
      },
      accounts: prev.accounts.map((acc) => ({ ...acc, initialBalance: 0 })),
      cards: prev.cards.map((card) => ({
        ...card,
        previousBalance: 0,
        paidInvoiceMonths: [],
      })),
      goals: prev.goals.map((goal) => ({ ...goal, currentAmount: 0 })),
      transactions: [],
    }));
    setSelectedMonth(getCurrentMonthKey());
    clearDailyDigest();
    showToast('Lançamentos limpos e saldos zerados');
  }, [showToast]);

  const resetAllData = useCallback(() => {
    setState(createInitialState());
    setHideBalances(false);
    setSelectedMonth(getCurrentMonthKey());
    removeStoredState();
    clearDailyDigest();
    storageErrorShownRef.current = false;
    showToast('Dados de exemplo restaurados');
  }, [showToast]);

  const toggleHideBalances = useCallback(() => {
    setHideBalances((v) => !v);
  }, []);

  return {
    state,
    availableMonths,
    selectedMonth,
    setSelectedMonth,
    hideBalances,
    toggleHideBalances,
    toastMessage,
    monthTransactions,
    monthIncome,
    monthExpenses,
    availableBalance,
    getAccountBalance,
    saveTransaction,
    deleteTransaction,
    markTransactionPaid,
    payInvoice,
    saveCard,
    deleteCard,
    saveAccount,
    deleteAccount,
    saveCategory,
    deleteCategory,
    saveBudget,
    deleteBudget,
    saveGoal,
    depositGoal,
    deleteGoal,
    updateUser,
    clearTransactionsAndBalances,
    resetAllData,
  };
}
