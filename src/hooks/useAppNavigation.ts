import { useCallback, useMemo, useState } from 'react';
import type {
  Account,
  Budget,
  Category,
  CreditCard,
  Goal,
  ScreenId,
  Transaction,
  TransactionType,
} from '../types/bolso';

const SUB_SCREENS: ReadonlySet<ScreenId> = new Set([
  'add-transaction',
  'add-card',
  'add-category',
  'add-account',
  'add-plan',
  'settings',
]);

export function useAppNavigation() {
  const [screen, setScreen] = useState<ScreenId>('dashboard');
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('dashboard');

  const [txInitialType, setTxInitialType] = useState<TransactionType>('despesa');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [planInitialMode, setPlanInitialMode] = useState<'budget' | 'goal'>('budget');
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [statementCategoryFilter, setStatementCategoryFilter] = useState<string>('todas');
  const [focusedCardId, setFocusedCardId] = useState<string | null>(null);

  const navigateTo = useCallback(
    (next: ScreenId) => {
      if (SUB_SCREENS.has(next) && screen !== next) {
        setPreviousScreen(screen);
      }
      setScreen(next);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [screen]
  );

  const returnToOrigin = useCallback(
    (fallback: ScreenId = 'dashboard') => {
      setScreen(
        previousScreen === 'statement' || previousScreen === 'cards' ? previousScreen : fallback
      );
    },
    [previousScreen]
  );

  const openQuickTransaction = useCallback(
    (type: TransactionType) => {
      setEditingTx(null);
      setTxInitialType(type);
      navigateTo('add-transaction');
    },
    [navigateTo]
  );

  const openEditTransaction = useCallback(
    (tx: Transaction) => {
      setEditingTx(tx);
      setTxInitialType(tx.type);
      navigateTo('add-transaction');
    },
    [navigateTo]
  );

  const backMeta: { title: string; target: ScreenId } = useMemo(() => {
    switch (screen) {
      case 'settings':
        return { title: 'Configurações', target: 'dashboard' };
      case 'add-transaction':
        return {
          title: editingTx ? 'Editar transação' : 'Nova transação',
          target:
            previousScreen === 'statement' || previousScreen === 'cards'
              ? previousScreen
              : 'dashboard',
        };
      case 'add-card':
        return {
          title: editingCard ? 'Editar cartão' : 'Novo cartão',
          target: previousScreen === 'settings' ? 'settings' : 'cards',
        };
      case 'add-category':
        return {
          title: editingCategory ? 'Editar categoria' : 'Nova categoria',
          target: previousScreen === 'settings' ? 'settings' : 'dashboard',
        };
      case 'add-account':
        return {
          title: editingAccount ? 'Editar conta' : 'Nova conta',
          target: previousScreen === 'settings' ? 'settings' : 'dashboard',
        };
      case 'add-plan':
        return {
          title: editingBudget
            ? 'Editar orçamento'
            : editingGoal
            ? 'Editar meta'
            : 'Novo planejamento',
          target: 'budgets',
        };
      default:
        return { title: '', target: 'dashboard' };
    }
  }, [
    screen,
    editingTx,
    editingBudget,
    editingGoal,
    editingAccount,
    editingCard,
    editingCategory,
    previousScreen,
  ]);

  return {
    screen,
    setScreen,
    previousScreen,
    navigateTo,
    returnToOrigin,
    backMeta,
    txInitialType,
    editingTx,
    setEditingTx,
    openQuickTransaction,
    openEditTransaction,
    planInitialMode,
    setPlanInitialMode,
    editingBudget,
    setEditingBudget,
    editingGoal,
    setEditingGoal,
    editingAccount,
    setEditingAccount,
    editingCard,
    setEditingCard,
    editingCategory,
    setEditingCategory,
    statementCategoryFilter,
    setStatementCategoryFilter,
    focusedCardId,
    setFocusedCardId,
  };
}
