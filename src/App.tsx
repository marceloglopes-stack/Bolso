import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { DueAlertsModal } from './components/DueAlertsModal';
import { Toast } from './components/Modal';
import { PinLockOverlay } from './components/PinLockOverlay';
import { OfflineIndicator } from './components/PWAInstallControl';
import { useAppNavigation } from './hooks/useAppNavigation';
import { useBolsoStore } from './hooks/useBolsoStore';
import { useDueAlertsController } from './hooks/useDueAlertsController';
import { AddAccountScreen } from './screens/AddAccountScreen';
import { AddCardScreen } from './screens/AddCardScreen';
import { AddCategoryScreen } from './screens/AddCategoryScreen';
import { AddPlanScreen } from './screens/AddPlanScreen';
import { AddTransactionScreen } from './screens/AddTransactionScreen';
import { BudgetsScreen } from './screens/BudgetsScreen';
import { CardsScreen } from './screens/CardsScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { StatementScreen } from './screens/StatementScreen';
import type { Transaction } from './types/bolso';
import { isValidMonthKey } from './utils/format';
import { hasPinConfigured } from './utils/pin';

export default function App() {
  const store = useBolsoStore();
  const nav = useAppNavigation();
  const [isLocked, setIsLocked] = useState<boolean>(() => hasPinConfigured(store.state.user));

  const { state } = store;

  const alerts = useDueAlertsController({
    user: state.user,
    cards: state.cards,
    transactions: state.transactions,
    isLocked,
    onUpdateUser: store.updateUser,
  });

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && hasPinConfigured(store.state.user)) {
        setIsLocked(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [store.state.user]);

  const handleSaveTransaction = (payload: Omit<Transaction, 'id'>, existingId?: string) => {
    store.saveTransaction(payload, existingId);
    nav.setEditingTx(null);
    nav.returnToOrigin('dashboard');
  };

  const handleDeleteTransaction = (txId: string) => {
    store.deleteTransaction(txId);
    nav.setEditingTx(null);
    nav.returnToOrigin('dashboard');
  };

  const handleDeleteCategory = (categoryId: string) => {
    store.deleteCategory(categoryId);
    if (nav.statementCategoryFilter === categoryId) {
      nav.setStatementCategoryFilter('todas');
    }
  };

  const handleClearData = () => {
    store.clearTransactionsAndBalances();
    nav.setStatementCategoryFilter('todas');
    alerts.resetAutoPrompt();
  };

  const handleResetAllData = () => {
    store.resetAllData();
    nav.setStatementCategoryFilter('todas');
    setIsLocked(false);
    alerts.resetAutoPrompt();
  };

  if (isLocked && hasPinConfigured(state.user)) {
    return (
      <>
        <Toast message={store.toastMessage} />
        <OfflineIndicator />
        <PinLockOverlay
          user={state.user}
          pinHash={state.user.pinHash}
          pinSalt={state.user.pinSalt}
          onUnlock={(unlockedPinLength) => {
            if (unlockedPinLength && state.user.pinLength !== unlockedPinLength) {
              store.updateUser({ pinLength: unlockedPinLength }, true);
            }
            setIsLocked(false);
          }}
          onResetData={() => {
            handleResetAllData();
            nav.setScreen('dashboard');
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
        activeScreen={nav.screen}
        user={state.user}
        onNavigate={nav.navigateTo}
        onQuickAdd={() => nav.openQuickTransaction('despesa')}
        backTarget={nav.backMeta.target}
        backTitle={nav.backMeta.title}
      >
        {nav.screen === 'dashboard' && (
          <DashboardScreen
            user={state.user}
            selectedMonth={store.selectedMonth}
            availableMonths={store.availableMonths}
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
                nav.setStatementCategoryFilter('todas');
              }
              nav.navigateTo(next);
            }}
            onQuickAction={nav.openQuickTransaction}
            onSelectTransaction={nav.openEditTransaction}
            onJumpToCategory={(catId) => {
              nav.setStatementCategoryFilter(catId);
              nav.navigateTo('statement');
            }}
            alertCount={alerts.unreadDueAlerts.length}
            onOpenAlerts={() => alerts.setAlertsModalOpen(true)}
          />
        )}

        {nav.screen === 'statement' && (
          <StatementScreen
            selectedMonth={store.selectedMonth}
            availableMonths={store.availableMonths}
            onSelectMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onToggleHideBalances={store.toggleHideBalances}
            transactions={state.transactions}
            categories={state.categories}
            initialCategoryFilter={nav.statementCategoryFilter}
            onChangeCategoryFilter={nav.setStatementCategoryFilter}
            onSelectTransaction={nav.openEditTransaction}
            onOpenSettings={() => nav.navigateTo('settings')}
          />
        )}

        {nav.screen === 'budgets' && (
          <BudgetsScreen
            user={state.user}
            selectedMonth={store.selectedMonth}
            availableMonths={store.availableMonths}
            onSelectMonth={store.setSelectedMonth}
            hideBalances={store.hideBalances}
            onToggleHideBalances={store.toggleHideBalances}
            monthExpenses={store.monthExpenses}
            monthTransactions={store.monthTransactions}
            categories={state.categories}
            budgets={state.budgets}
            goals={state.goals}
            onOpenAddPlan={(initialMode) => {
              nav.setEditingBudget(null);
              nav.setEditingGoal(null);
              nav.setPlanInitialMode(initialMode);
              nav.navigateTo('add-plan');
            }}
            onEditBudget={(budget) => {
              nav.setEditingGoal(null);
              nav.setEditingBudget(budget);
              nav.setPlanInitialMode('budget');
              nav.navigateTo('add-plan');
            }}
            onDeleteBudget={store.deleteBudget}
            onEditGoal={(goal) => {
              nav.setEditingBudget(null);
              nav.setEditingGoal(goal);
              nav.setPlanInitialMode('goal');
              nav.navigateTo('add-plan');
            }}
            onDepositGoal={store.depositGoal}
            onDeleteGoal={store.deleteGoal}
            onUpdateGlobalLimit={(monthlyGlobalLimit) =>
              store.updateUser({ monthlyGlobalLimit })
            }
            onOpenSettings={() => nav.navigateTo('settings')}
          />
        )}

        {nav.screen === 'cards' && (
          <CardsScreen
            key={`cards-${nav.focusedCardId ?? 'default'}`}
            initialCardId={nav.focusedCardId}
            selectedMonth={store.selectedMonth}
            availableMonths={store.availableMonths}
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
              nav.setEditingCard(null);
              nav.navigateTo('add-card');
            }}
            onEditCard={(card) => {
              nav.setEditingCard(card);
              nav.navigateTo('add-card');
            }}
            onSelectTransaction={nav.openEditTransaction}
            onOpenSettings={() => nav.navigateTo('settings')}
          />
        )}

        {nav.screen === 'settings' && (
          <SettingsScreen
            user={state.user}
            accounts={state.accounts}
            cards={state.cards}
            categories={state.categories}
            getAccountBalance={store.getAccountBalance}
            onUpdateUser={store.updateUser}
            onEditAccount={(account) => {
              nav.setEditingAccount(account);
              nav.navigateTo('add-account');
            }}
            onDeleteAccount={store.deleteAccount}
            onEditCard={(card) => {
              nav.setEditingCard(card);
              nav.navigateTo('add-card');
            }}
            onDeleteCard={store.deleteCard}
            onEditCategory={(category) => {
              nav.setEditingCategory(category);
              nav.navigateTo('add-category');
            }}
            onDeleteCategory={handleDeleteCategory}
            onNavigate={(next) => {
              if (next === 'add-account') nav.setEditingAccount(null);
              if (next === 'add-card') nav.setEditingCard(null);
              if (next === 'add-category') nav.setEditingCategory(null);
              nav.navigateTo(next);
            }}
            transactionCount={state.transactions.length}
            hasDataToClear={
              state.transactions.length > 0 ||
              state.accounts.some((a) => a.initialBalance !== 0) ||
              state.cards.some(
                (c) => c.previousBalance !== 0 || c.paidInvoiceMonths.length > 0
              ) ||
              state.goals.some((g) => g.currentAmount !== 0)
            }
            onClearData={handleClearData}
            onResetAllData={handleResetAllData}
          />
        )}

        {nav.screen === 'add-transaction' && (
          <AddTransactionScreen
            initialType={nav.txInitialType}
            editingTransaction={nav.editingTx}
            categories={state.categories}
            accounts={state.accounts}
            cards={state.cards}
            onSave={handleSaveTransaction}
            onDelete={nav.editingTx ? handleDeleteTransaction : undefined}
          />
        )}

        {nav.screen === 'add-card' && (
          <AddCardScreen
            selectedMonth={store.selectedMonth}
            editingCard={nav.editingCard}
            canDelete={state.cards.length > 1}
            accounts={state.accounts}
            getAccountBalance={store.getAccountBalance}
            onSave={(payload, existingId) => {
              store.saveCard(payload, existingId);
              nav.setEditingCard(null);
              nav.setScreen(nav.previousScreen === 'settings' ? 'settings' : 'cards');
            }}
            onDelete={(cardId) => {
              store.deleteCard(cardId);
              nav.setEditingCard(null);
              nav.setScreen(nav.previousScreen === 'settings' ? 'settings' : 'cards');
            }}
          />
        )}

        {nav.screen === 'add-category' && (
          <AddCategoryScreen
            editingCategory={nav.editingCategory}
            canDelete={Boolean(nav.editingCategory && !nav.editingCategory.isDefault)}
            onSave={(payload, existingId) => {
              store.saveCategory(payload, existingId);
              nav.setEditingCategory(null);
              nav.setScreen(nav.previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
            onDelete={(categoryId) => {
              handleDeleteCategory(categoryId);
              nav.setEditingCategory(null);
              nav.setScreen(nav.previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
          />
        )}

        {nav.screen === 'add-account' && (
          <AddAccountScreen
            editingAccount={nav.editingAccount}
            canDelete={state.accounts.length > 1}
            onSave={(payload, existingId) => {
              store.saveAccount(payload, existingId);
              nav.setEditingAccount(null);
              nav.setScreen(nav.previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
            onDelete={(accountId) => {
              store.deleteAccount(accountId);
              nav.setEditingAccount(null);
              nav.setScreen(nav.previousScreen === 'settings' ? 'settings' : 'dashboard');
            }}
          />
        )}

        {nav.screen === 'add-plan' && (
          <AddPlanScreen
            initialMode={nav.planInitialMode}
            editingBudget={nav.editingBudget}
            editingGoal={nav.editingGoal}
            categories={state.categories}
            accounts={state.accounts}
            onSaveBudget={(payload, existingId) => {
              store.saveBudget(payload, existingId);
              nav.setEditingBudget(null);
              nav.setEditingGoal(null);
              nav.setScreen('budgets');
            }}
            onSaveGoal={(payload, existingId) => {
              store.saveGoal(payload, existingId);
              nav.setEditingBudget(null);
              nav.setEditingGoal(null);
              nav.setScreen('budgets');
            }}
            onDeleteBudget={(budgetId) => {
              store.deleteBudget(budgetId);
              nav.setEditingBudget(null);
              nav.setScreen('budgets');
            }}
            onDeleteGoal={(goalId) => {
              store.deleteGoal(goalId);
              nav.setEditingGoal(null);
              nav.setScreen('budgets');
            }}
          />
        )}
      </AppShell>

      <DueAlertsModal
        open={alerts.alertsModalOpen}
        alerts={alerts.dueAlerts}
        readAlertKeys={state.user.readAlertKeys}
        hideBalances={store.hideBalances}
        canOfferPush={alerts.canOfferPushInModal}
        onClose={() => alerts.setAlertsModalOpen(false)}
        onMarkBillPaid={store.markTransactionPaid}
        onOpenInvoice={(cardId, monthKey) => {
          nav.setFocusedCardId(cardId);
          if (isValidMonthKey(monthKey)) {
            store.setSelectedMonth(monthKey);
          }
          alerts.setAlertsModalOpen(false);
          nav.navigateTo('cards');
        }}
        onMarkAlertRead={alerts.markAlertRead}
        onMarkAlertUnread={alerts.markAlertUnread}
        onMarkAllRead={alerts.markAllAlertsRead}
        onEnablePush={() => void alerts.enablePushFromModal()}
      />
    </>
  );
}
