import { useCallback, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { Toast } from './components/Modal';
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
import type { ScreenId, Transaction, TransactionType } from './types/bolso';

export default function App() {
  const store = useBolsoStore();
  const [screen, setScreen] = useState<ScreenId>('dashboard');
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('dashboard');

  // Contextual sub-screen params
  const [txInitialType, setTxInitialType] = useState<TransactionType>('despesa');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [planInitialMode, setPlanInitialMode] = useState<'budget' | 'goal'>('budget');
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
  };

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
          title: 'Novo cartão',
          target: previousScreen === 'settings' ? 'settings' : 'cards',
        };
      case 'add-category':
        return {
          title: 'Nova categoria',
          target: previousScreen === 'settings' ? 'settings' : 'dashboard',
        };
      case 'add-account':
        return {
          title: 'Nova conta',
          target: previousScreen === 'settings' ? 'settings' : 'dashboard',
        };
      case 'add-plan':
        return { title: 'Novo planejamento', target: 'budgets' };
      default:
        return { title: '', target: 'dashboard' };
    }
  }, [screen, editingTx, previousScreen]);

  const { state } = store;

  return (
    <>
      <Toast message={store.toastMessage} />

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
              setPlanInitialMode(initialMode);
              navigateTo('add-plan');
            }}
            onDeleteBudget={store.deleteBudget}
            onDepositGoal={store.depositGoal}
            onDeleteGoal={store.deleteGoal}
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
            onOpenAddCard={() => navigateTo('add-card')}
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
            onDeleteAccount={store.deleteAccount}
            onDeleteCard={store.deleteCard}
            onDeleteCategory={handleDeleteCategory}
            onNavigate={navigateTo}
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
            accounts={state.accounts}
            getAccountBalance={store.getAccountBalance}
            onSave={(payload) => {
              store.saveCard(payload);
              setScreen('cards');
            }}
          />
        )}

        {screen === 'add-category' && (
          <AddCategoryScreen
            onSave={(payload) => {
              store.saveCategory(payload);
              setScreen(previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
          />
        )}

        {screen === 'add-account' && (
          <AddAccountScreen
            onSave={(payload) => {
              store.saveAccount(payload);
              setScreen(previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
          />
        )}

        {screen === 'add-plan' && (
          <AddPlanScreen
            initialMode={planInitialMode}
            categories={state.categories}
            accounts={state.accounts}
            onSaveBudget={(payload) => {
              store.saveBudget(payload);
              setScreen('budgets');
            }}
            onSaveGoal={(payload) => {
              store.saveGoal(payload);
              setScreen('budgets');
            }}
          />
        )}
      </AppShell>
    </>
  );
}
