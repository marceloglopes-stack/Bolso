import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { Toast } from './components/Modal';
import { PinLockOverlay } from './components/PinLockOverlay';
import { OfflineIndicator } from './components/PWAInstallControl';
import { useBolsoStore } from './hooks/useBolsoStore';
import { AddAccountScreen } from './screens/AddAccountScreen';
import { AddCardScreen } from './screens/AddCardScreen';
import { AddCategoryScreen } from './screens/AddCategoryScreen';
import { AddPlanScreen } from './screens/AddPlanScreen';
import { AddTransactionScreen } from './screens/AddTransactionScreen';
import { AuthScreen } from './screens/AuthScreen';
import { BudgetsScreen } from './screens/BudgetsScreen';
import { CardsScreen } from './screens/CardsScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { StatementScreen } from './screens/StatementScreen';
import type {
  Account,
  Budget,
  Category,
  CreditCard,
  Goal,
  ScreenId,
  Transaction,
  TransactionType,
} from './types/bolso';
import { hasPinConfigured } from './utils/pin';

export default function App() {
  const store = useBolsoStore();
  const [screen, setScreen] = useState<ScreenId>('dashboard');
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('dashboard');
  const [isLocked, setIsLocked] = useState<boolean>(() => hasPinConfigured(store.state.user));

  // Contextual sub-screen params
  const [txInitialType, setTxInitialType] = useState<TransactionType>('despesa');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [planInitialMode, setPlanInitialMode] = useState<'budget' | 'goal'>('budget');
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [statementCategoryFilter, setStatementCategoryFilter] = useState<string>('todas');

  const navigateTo = useCallback(
    (next: ScreenId) => {
      if (
        next === 'add-transaction' ||
        next === 'add-card' ||
        next === 'add-category' ||
        next === 'add-account' ||
        next === 'add-plan' ||
        next === 'settings'
      ) {
        if (screen !== next) {
          setPreviousScreen(screen);
        }
      }
      setScreen(next);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [screen]
  );

  const returnToOrigin = (fallback: ScreenId = 'dashboard') => {
    setScreen(
      previousScreen === 'statement' || previousScreen === 'cards' ? previousScreen : fallback
    );
  };

  const handleQuickAction = (type: TransactionType) => {
    setEditingTx(null);
    setTxInitialType(type);
    navigateTo('add-transaction');
  };

  const handleSelectTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setTxInitialType(tx.type);
    navigateTo('add-transaction');
  };

  const handleSaveTransaction = (payload: Omit<Transaction, 'id'>, existingId?: string) => {
    store.saveTransaction(payload, existingId);
    setEditingTx(null);
    returnToOrigin('dashboard');
  };

  const handleDeleteTransaction = (txId: string) => {
    store.deleteTransaction(txId);
    setEditingTx(null);
    returnToOrigin('dashboard');
  };

  const handleDeleteCategory = (categoryId: string) => {
    store.deleteCategory(categoryId);
    if (statementCategoryFilter === categoryId) {
      setStatementCategoryFilter('todas');
    }
  };

  const handleResetAllData = () => {
    store.resetAllData();
    setStatementCategoryFilter('todas');
    setIsLocked(false);
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && hasPinConfigured(store.state.user)) {
        setIsLocked(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [store.state.user]);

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

  const { state } = store;

  if (isLocked && hasPinConfigured(state.user)) {
    return (
      <>
        <Toast message={store.toastMessage} />
        <OfflineIndicator />
        <PinLockOverlay
          user={state.user}
          pinHash={state.user.pinHash}
          pinSalt={state.user.pinSalt}
          onUnlock={() => setIsLocked(false)}
          onResetData={() => {
            handleResetAllData();
            setScreen('dashboard');
          }}
        />
      </>
    );
  }

  return (
    <>
      <Toast message={store.toastMessage} />
      <OfflineIndicator />

      <AppShell
        activeScreen={screen}
        user={state.user}
        onNavigate={navigateTo}
        onQuickAdd={() => handleQuickAction('despesa')}
        backTarget={backMeta.target}
        backTitle={backMeta.title}
      >
        {screen === 'auth' && (
          <AuthScreen
            user={state.user}
            onEnter={({ name, email }) => {
              if (name || email) {
                store.updateUser(
                  {
                    name: name || state.user.name,
                    email: email || state.user.email,
                  },
                  true
                );
              }
              setScreen('dashboard');
            }}
          />
        )}

        {screen === 'dashboard' && (
          <DashboardScreen
            user={state.user}
            selectedMonth={store.selectedMonth}
            onSelectMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onToggleHideBalances={store.toggleHideBalances}
            availableBalance={store.availableBalance}
            monthIncome={store.monthIncome}
            monthExpenses={store.monthExpenses}
            monthTransactions={store.monthTransactions}
            allTransactions={state.transactions}
            categories={state.categories}
            onNavigate={(next) => {
              if (next === 'statement') {
                setStatementCategoryFilter('todas');
              }
              navigateTo(next);
            }}
            onQuickAction={handleQuickAction}
            onSelectTransaction={handleSelectTransaction}
            onJumpToCategory={(catId) => {
              setStatementCategoryFilter(catId);
              navigateTo('statement');
            }}
          />
        )}

        {screen === 'statement' && (
          <StatementScreen
            selectedMonth={store.selectedMonth}
            onSelectMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onToggleHideBalances={store.toggleHideBalances}
            transactions={state.transactions}
            categories={state.categories}
            initialCategoryFilter={statementCategoryFilter}
            onChangeCategoryFilter={setStatementCategoryFilter}
            onSelectTransaction={handleSelectTransaction}
            onOpenSettings={() => navigateTo('settings')}
          />
        )}

        {screen === 'budgets' && (
          <BudgetsScreen
            user={state.user}
            selectedMonth={store.selectedMonth}
            onSelectMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onToggleHideBalances={store.toggleHideBalances}
            monthExpenses={store.monthExpenses}
            monthTransactions={store.monthTransactions}
            categories={state.categories}
            budgets={state.budgets}
            goals={state.goals}
            onOpenAddPlan={(initialMode) => {
              setEditingBudget(null);
              setEditingGoal(null);
              setPlanInitialMode(initialMode);
              navigateTo('add-plan');
            }}
            onEditBudget={(budget) => {
              setEditingGoal(null);
              setEditingBudget(budget);
              setPlanInitialMode('budget');
              navigateTo('add-plan');
            }}
            onDeleteBudget={store.deleteBudget}
            onEditGoal={(goal) => {
              setEditingBudget(null);
              setEditingGoal(goal);
              setPlanInitialMode('goal');
              navigateTo('add-plan');
            }}
            onDepositGoal={store.depositGoal}
            onDeleteGoal={store.deleteGoal}
            onUpdateGlobalLimit={(monthlyGlobalLimit) =>
              store.updateUser({ monthlyGlobalLimit })
            }
            onOpenSettings={() => navigateTo('settings')}
          />
        )}

        {screen === 'cards' && (
          <CardsScreen
            selectedMonth={store.selectedMonth}
            onSelectMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onToggleHideBalances={store.toggleHideBalances}
            cards={state.cards}
            accounts={state.accounts}
            categories={state.categories}
            transactions={state.transactions}
            getAccountBalance={store.getAccountBalance}
            onPayInvoice={store.payInvoice}
            onOpenAddCard={() => {
              setEditingCard(null);
              navigateTo('add-card');
            }}
            onEditCard={(card) => {
              setEditingCard(card);
              navigateTo('add-card');
            }}
            onSelectTransaction={handleSelectTransaction}
            onOpenSettings={() => navigateTo('settings')}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            user={state.user}
            accounts={state.accounts}
            cards={state.cards}
            categories={state.categories}
            getAccountBalance={store.getAccountBalance}
            onUpdateUser={store.updateUser}
            onEditAccount={(account) => {
              setEditingAccount(account);
              navigateTo('add-account');
            }}
            onDeleteAccount={store.deleteAccount}
            onEditCard={(card) => {
              setEditingCard(card);
              navigateTo('add-card');
            }}
            onDeleteCard={store.deleteCard}
            onEditCategory={(category) => {
              setEditingCategory(category);
              navigateTo('add-category');
            }}
            onDeleteCategory={handleDeleteCategory}
            onNavigate={(next) => {
              if (next === 'add-account') setEditingAccount(null);
              if (next === 'add-card') setEditingCard(null);
              if (next === 'add-category') setEditingCategory(null);
              navigateTo(next);
            }}
            onSignOut={() => setScreen('auth')}
            onResetAllData={handleResetAllData}
          />
        )}

        {screen === 'add-transaction' && (
          <AddTransactionScreen
            initialType={txInitialType}
            editingTransaction={editingTx}
            categories={state.categories}
            accounts={state.accounts}
            cards={state.cards}
            onSave={handleSaveTransaction}
            onDelete={editingTx ? handleDeleteTransaction : undefined}
          />
        )}

        {screen === 'add-card' && (
          <AddCardScreen
            selectedMonth={store.selectedMonth}
            editingCard={editingCard}
            canDelete={state.cards.length > 1}
            accounts={state.accounts}
            getAccountBalance={store.getAccountBalance}
            onSave={(payload, existingId) => {
              store.saveCard(payload, existingId);
              setEditingCard(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'cards');
            }}
            onDelete={(cardId) => {
              store.deleteCard(cardId);
              setEditingCard(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'cards');
            }}
          />
        )}

        {screen === 'add-category' && (
          <AddCategoryScreen
            editingCategory={editingCategory}
            canDelete={Boolean(editingCategory && !editingCategory.isDefault)}
            onSave={(payload, existingId) => {
              store.saveCategory(payload, existingId);
              setEditingCategory(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
            onDelete={(categoryId) => {
              handleDeleteCategory(categoryId);
              setEditingCategory(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
          />
        )}

        {screen === 'add-account' && (
          <AddAccountScreen
            editingAccount={editingAccount}
            canDelete={state.accounts.length > 1}
            onSave={(payload, existingId) => {
              store.saveAccount(payload, existingId);
              setEditingAccount(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
            onDelete={(accountId) => {
              store.deleteAccount(accountId);
              setEditingAccount(null);
              setScreen(previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
          />
        )}

        {screen === 'add-plan' && (
          <AddPlanScreen
            initialMode={planInitialMode}
            editingBudget={editingBudget}
            editingGoal={editingGoal}
            categories={state.categories}
            accounts={state.accounts}
            onSaveBudget={(payload, existingId) => {
              store.saveBudget(payload, existingId);
              setEditingBudget(null);
              setEditingGoal(null);
              setScreen('budgets');
            }}
            onSaveGoal={(payload, existingId) => {
              store.saveGoal(payload, existingId);
              setEditingBudget(null);
              setEditingGoal(null);
              setScreen('budgets');
            }}
            onDeleteBudget={(budgetId) => {
              store.deleteBudget(budgetId);
              setEditingBudget(null);
              setScreen('budgets');
            }}
            onDeleteGoal={(goalId) => {
              store.deleteGoal(goalId);
              setEditingGoal(null);
              setScreen('budgets');
            }}
          />
        )}
      </AppShell>
    </>
  );
}
